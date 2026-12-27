package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"time"
)

func testDesk(t *testing.T, dir string, settings Settings) *Desk {
	t.Helper()
	desk, err := openDesk(dir, "http", 4180)
	if err == nil {
		err = desk.change(settings, true)
	}
	if err != nil {
		t.Fatal(err)
	}
	return desk
}

func TestOnlyTheHomeNetworkUntilTheOwnerSaysOtherwise(t *testing.T) {
	dir := t.TempDir()
	desk := testDesk(t, dir, usual)
	guard := newGuard(desk, http.HandlerFunc(func(answer http.ResponseWriter, _ *http.Request) {}))
	status := func(peer string, headers ...string) int {
		request := httptest.NewRequest("GET", "/", nil)
		request.Host, request.RemoteAddr = "192.168.0.2:4180", peer
		for index := 0; index < len(headers); index += 2 {
			request.Header.Set(headers[index], headers[index+1])
		}
		answer := httptest.NewRecorder()
		guard.ServeHTTP(answer, request)
		return answer.Code
	}
	for _, home := range []string{"192.168.0.7:5", "10.1.2.3:5", "127.0.0.1:5", "[::1]:5", "[fe80::1%en0]:5", "[fd00::1]:5", "[::ffff:172.16.0.9]:5", "100.101.1.2:5"} {
		if got := status(home); got != 200 {
			t.Errorf("%s: %d", home, got)
		}
	}
	for _, away := range []string{"203.0.113.5:5", "[2001:db8::1]:5", "172.32.0.1:5", "nonsense"} {
		if got := status(away); got != 403 {
			t.Errorf("%s: %d", away, got)
		}
	}
	// A tunnel on this computer
	if got := status("127.0.0.1:5", "X-Forwarded-For", "203.0.113.5"); got != 403 {
		t.Error(got)
	}
	open := usual
	open.Reach, open.Password = reachInternet, "secret"
	if err := desk.change(open, true); err != nil {
		t.Fatal(err)
	}
	if got := status("203.0.113.5:5"); got != 200 {
		t.Error(got)
	}
}

func TestSettingsOnlyWithTheKeyAndFromThisComputer(t *testing.T) {
	dir := t.TempDir()
	table := open(t, dir, plenty, "")
	desk := table.api.desk
	put := fields{"reach": "internet", "password": "secret", "games": 1, "perPlayer": 1}
	for name, headers := range map[string][]string{
		"no key":       {},
		"wrong key":    {"X-Server-Key", "x"},
		"other origin": {"X-Server-Key", desk.key, "Origin", "http://evil.example.org"},
		"tunnel":       {"X-Server-Key", desk.key, "X-Forwarded-For", "192.168.0.9"},
	} {
		if got := table.ask(anna, "PUT", "/api/settings", put, headers...); got.Status != 403 {
			t.Errorf("%s: %+v", name, got)
		}
	}
	// The name decides as well: a tunnel without any headers still asks for its own
	request := httptest.NewRequest("GET", "/api/settings", nil)
	request.Host, request.RemoteAddr = "192.168.0.2:4180", "127.0.0.1:5"
	if fromHere(request) {
		t.Error("another name")
	}
	if desk.settings().Reach != reachHome {
		t.Fatal("changed")
	}

	key := []string{"X-Server-Key", desk.key}
	for reason, wrong := range map[string]fields{
		"reach": {"reach": "moon"}, "needsPassword": {"reach": "internet"}, "games": {"games": 0}, "address": {"address": "ftp://x"},
	} {
		if got := table.ask(anna, "PUT", "/api/settings", wrong, key...); got.Status != 400 || got.Error != reason {
			t.Errorf("%s: %+v", reason, got)
		}
	}
	if got := table.ask(anna, "PUT", "/api/settings", put, key...); got.Status != 200 {
		t.Fatalf("%+v", got)
	}
	// At once, and after a new start
	secret := []string{"X-Password", "secret"}
	if refused := table.ask(anna, "POST", "/api/games", fields{"setup": 1}); refused.Status != 403 {
		t.Errorf("%+v", refused)
	}
	table.ask(anna, "POST", "/api/games", fields{"setup": 1}, secret...)
	if more := table.ask(ben, "POST", "/api/games", fields{"setup": 1}, secret...); more.Status != 429 || more.Error != "tooMany" {
		t.Errorf("%+v", more)
	}
	again, err := openDesk(dir, "http", 4180)
	if err != nil || again.settings() != desk.settings() || again.key == desk.key {
		t.Error(err, again)
	}
	if store, broken := openStore(dir, plenty); len(broken) > 0 || len(store.games) != 1 {
		t.Error(broken)
	}
	if info, err := os.Stat(filepath.Join(dir, settingsFile)); err != nil || info.Mode().Perm()&0o077 != 0 {
		t.Error("others can read the password", err)
	}
	os.WriteFile(filepath.Join(dir, settingsFile), []byte("{"), 0o600)
	if _, err := openDesk(dir, "http", 4180); err == nil {
		t.Error("broken settings must not open the server")
	}
}

func TestGuessingEnds(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "secret")
	now := time.Now()
	table.api.tries.now = func() time.Time { return now }
	guess := func(password, from string) answer {
		return table.ask(eve, "GET", "/api/open", nil, "X-Password", password, "X-Forwarded-For", from)
	}
	for range mostTries {
		if got := guess("wrong", "203.0.113.5"); got.Status != 403 {
			t.Fatalf("%+v", got)
		}
	}
	// Not even the right one, or thousands at the same time would find it
	if got := guess("secret", "1.1.1.1, 203.0.113.5"); got.Status != 429 || got.Error != "tries" {
		t.Errorf("%+v", got)
	}
	if got := guess("secret", "203.0.113.6"); got.Status != 200 {
		t.Errorf("somebody else: %+v", got)
	}
	now = now.Add(triesRest + time.Second)
	if got := guess("secret", "203.0.113.5"); got.Status != 200 {
		t.Errorf("after a rest: %+v", got)
	}
}
