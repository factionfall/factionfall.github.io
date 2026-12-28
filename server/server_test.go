package main

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"testing/fstest"
	"time"
)

const (
	anna = "0123456789abcdef0123456789abcdef"
	ben  = "1123456789abcdef0123456789abcdef"
	eve  = "2123456789abcdef0123456789abcdef"
)

var plenty = Limits{Games: 100, PerPlayer: 100, Entries: 100}

type table struct {
	*testing.T
	server *httptest.Server
	api    *API
}

func open(t *testing.T, dir string, limits Limits, password string) *table {
	t.Helper()
	store, broken := openStore(dir, limits)
	if store == nil {
		t.Fatal(broken)
	}
	desk, err := openDesk(dir, "http", 4180)
	if err != nil {
		t.Fatal(err)
	}
	desk.store = store
	start := Settings{reachInternet, password, "games.example.org", limits.Games, limits.PerPlayer}
	if password == "" {
		start.Reach = reachHome
	}
	if err := desk.change(start, false); err != nil {
		t.Fatal(err)
	}
	api := &API{
		store: store, desk: desk, release: "1.2.3", patience: 300 * time.Millisecond, tries: newTries(),
		waiting: make(chan struct{}, 10), addresses: func() []string { return []string{"http://192.168.0.2:4180/"} },
	}
	server := httptest.NewServer(newGuard(desk, api.handler()))
	t.Cleanup(server.Close)
	return &table{t, server, api}
}

type answer struct {
	Status  int
	Error   string     `json:"error"`
	Game    gameInfo   `json:"game"`
	Games   []gameInfo `json:"games"`
	Rev     int64      `json:"rev"`
	Seed    uint32     `json:"seed"`
	Entries []Entry    `json:"entries"`
	State   any        `json:"state"`
	StateAt int        `json:"stateAt"`
}

func (t *table) ask(key, method, path string, body any, headers ...string) answer {
	t.Helper()
	content, _ := json.Marshal(body)
	request, _ := http.NewRequest(method, t.server.URL+path, bytes.NewReader(content))
	request.Header.Set("Authorization", "Bearer "+key)
	for index := 0; index < len(headers); index += 2 {
		request.Header.Set(headers[index], headers[index+1])
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	result := answer{Status: response.StatusCode}
	json.NewDecoder(response.Body).Decode(&result)
	return result
}

type fields = map[string]any

func (t *table) begin() string {
	t.Helper()
	made := t.ask(anna, "POST", "/api/games", fields{"name": "Anna", "setup": fields{"place": "bridge"}})
	if made.Status != 200 || len(made.Game.ID) != 8 {
		t.Fatalf("not begun: %+v", made)
	}
	return made.Game.ID
}

func (t *table) beginWithBen() string {
	t.Helper()
	id := t.begin()
	if joined := t.ask(ben, "POST", "/api/games/"+strings.ToUpper(id)+"/join", fields{"name": "Ben", "data": 1}); joined.Status != 200 || joined.Game.Me != 1 {
		t.Fatalf("not joined: %+v", joined)
	}
	return id
}

func (t *table) add(key, id string, at int, data any) answer {
	t.Helper()
	return t.ask(key, "POST", "/api/games/"+id+"/entries", fields{"at": at, "data": data, "next": 0})
}

func TestTwoPeoplePlayAndTheServerStampsWhoItWas(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	if sent := table.add(anna, id, 1, "from anna"); sent.Status != 200 || sent.Game.Length != 2 {
		t.Fatalf("%+v", sent)
	}
	table.add(ben, id, 2, "from ben")
	read := table.ask(ben, "GET", "/api/games/"+id+"?from=1", nil)
	if len(read.Entries) != 2 || read.Entries[0].Seat != 0 || read.Entries[1].Seat != 1 {
		t.Fatalf("%+v", read.Entries)
	}
	if again := table.ask(anna, "GET", "/api/games/"+id, nil); again.Seed != read.Seed || len(again.Entries) != 3 {
		t.Fatal("both must see the same game")
	}
}

func TestStrangersNeitherReadNorWrite(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	for _, refused := range []answer{
		table.ask(eve, "GET", "/api/games/"+id, nil),
		table.add(eve, id, 1, "hello"),
		table.ask(eve, "DELETE", "/api/games/"+id, nil),
	} {
		if refused.Status != 404 {
			t.Errorf("%+v", refused)
		}
	}
	if full := table.ask(eve, "POST", "/api/games/"+id+"/join", fields{"data": 1}); full.Status != 409 || full.Error != "full" {
		t.Errorf("%+v", full)
	}
	if nobody := table.ask("short", "GET", "/api/games", nil); nobody.Status != 401 {
		t.Errorf("%+v", nobody)
	}
}

func TestTheLastStateIsKept(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	path := "/api/games/" + id
	table.ask(anna, "POST", path+"/entries", fields{"at": 1, "data": 1, "state": "now", "next": 1})
	table.add(ben, id, 2, "without")
	if read := table.ask(ben, "GET", path, nil); read.State != "now" || read.StateAt != 2 || read.Game.Length != 3 {
		t.Fatalf("%+v", read)
	}
	if later := table.ask(ben, "GET", path+"?from=2", nil); later.State != nil {
		t.Fatal("only whoever begins from the start needs it")
	}
}

func TestOnlyWhoKnowsTheLastEntryMayAdd(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	table.add(anna, id, 1, "first")
	if late := table.add(ben, id, 1, "late"); late.Status != 409 || late.Error != "stale" {
		t.Fatalf("%+v", late)
	}
	// Of many at the same time exactly one gets through
	var group sync.WaitGroup
	through := make(chan bool, 20)
	for range 20 {
		group.Go(func() { through <- table.add(ben, id, 2, "now").Status == 200 })
	}
	group.Wait()
	close(through)
	count := 0
	for ok := range through {
		if ok {
			count++
		}
	}
	if count != 1 {
		t.Fatalf("%d got through", count)
	}
}

func TestGamesOutliveTheServer(t *testing.T) {
	dir := t.TempDir()
	first := open(t, dir, plenty, "")
	id := first.beginWithBen()
	first.add(anna, id, 1, "before")
	os.WriteFile(filepath.Join(dir, "broken.json"), []byte("{"), 0o600)

	second := open(t, dir, plenty, "")
	list := second.ask(ben, "GET", "/api/games", nil)
	if len(list.Games) != 1 || list.Games[0].Seats[0].Name != "Anna" || list.Games[0].Length != 2 {
		t.Fatalf("%+v", list)
	}
	if on := second.add(ben, id, 2, "after"); on.Status != 200 {
		t.Fatalf("%+v", on)
	}
	content, _ := os.ReadFile(filepath.Join(dir, id+".json"))
	if bytes.Contains(content, []byte(anna)) {
		t.Fatal("the secret key is in the file")
	}
	if _, err := os.Stat(filepath.Join(dir, "broken.json")); err != nil {
		t.Fatal("a file it cannot read must stay")
	}
	if rest, _ := filepath.Glob(filepath.Join(dir, "*.tmp")); len(rest) > 0 {
		t.Fatal(rest)
	}
}

func TestNewsComeAtOnceAndOnlyToThosePlaying(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	known := table.ask(ben, "GET", "/api/games", nil).Rev
	path := "/api/games?rev=" + jsonText(known)
	news := make(chan answer)
	begun := time.Now()
	go func() { news <- table.ask(ben, "GET", path, nil) }()
	time.Sleep(50 * time.Millisecond)
	table.add(anna, id, 1, "x")
	if got := <-news; got.Rev <= known || got.Games[0].Length != 2 || time.Since(begun) > 250*time.Millisecond {
		t.Fatalf("%+v after %v", got, time.Since(begun))
	}
	// Somebody else hears nothing until the patience is over
	known = table.ask(eve, "GET", "/api/games", nil).Rev
	begun = time.Now()
	go table.add(ben, id, 2, "y")
	table.ask(eve, "GET", "/api/games?rev="+jsonText(known), nil)
	if time.Since(begun) < 250*time.Millisecond {
		t.Fatal("news about a game of others")
	}
}

func jsonText(value any) string {
	text, _ := json.Marshal(value)
	return string(text)
}

func TestAGameGoesWhenNobodyWantsItAnyMore(t *testing.T) {
	dir := t.TempDir()
	table := open(t, dir, plenty, "")
	id := table.beginWithBen()
	table.ask(anna, "DELETE", "/api/games/"+id, nil)
	if list := table.ask(anna, "GET", "/api/games", nil); len(list.Games) != 0 {
		t.Fatalf("%+v", list)
	}
	if list := table.ask(ben, "GET", "/api/games", nil); !list.Games[0].Seats[0].Left {
		t.Fatalf("%+v", list)
	}
	// Thought better of it: the link still works
	table.ask(anna, "POST", "/api/games/"+id+"/join", fields{"data": 1})
	if list := table.ask(anna, "GET", "/api/games", nil); len(list.Games) != 1 || list.Games[0].Length != 1 {
		t.Fatalf("%+v", list)
	}
	table.ask(anna, "DELETE", "/api/games/"+id, nil)
	table.ask(ben, "DELETE", "/api/games/"+id, nil)
	if files, _ := os.ReadDir(dir); len(files) != 0 {
		t.Fatal(files)
	}
}

func TestARematchIsOneGameHoweverManyAsk(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	again := func(key string) answer { return table.ask(key, "POST", "/api/games/"+id+"/rematch", nil) }
	if early := again(anna); early.Status != 409 {
		t.Fatalf("%+v", early)
	}
	table.ask(anna, "POST", "/api/games/"+id+"/entries", fields{"at": 1, "data": "end", "next": 0, "over": true})
	if stranger := again(eve); stranger.Status != 404 {
		t.Errorf("%+v", stranger)
	}
	first, second := again(ben), again(anna)
	if first.Status != 200 || first.Game.ID == id || first.Game.ID != second.Game.ID || first.Game.Me != 1 || second.Game.Me != 0 {
		t.Fatalf("%+v and %+v", first, second)
	}
	read := table.ask(anna, "GET", "/api/games/"+first.Game.ID, nil)
	old := table.ask(anna, "GET", "/api/games/"+id, nil)
	if len(read.Entries) != 1 || string(read.Entries[0].Data) != "1" || read.Seed == old.Seed || read.Game.Over || read.State != nil {
		t.Errorf("%+v", read)
	}
	if list := table.ask(ben, "GET", "/api/games", nil); len(list.Games) != 2 {
		t.Errorf("%+v", list)
	}
}

func TestNoRematchWithSomebodyWhoHasGone(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "")
	id := table.beginWithBen()
	table.ask(anna, "POST", "/api/games/"+id+"/entries", fields{"at": 1, "data": "end", "next": 0, "over": true})
	table.ask(ben, "DELETE", "/api/games/"+id, nil)
	if got := table.ask(anna, "POST", "/api/games/"+id+"/rematch", nil); got.Status != 404 {
		t.Errorf("%+v", got)
	}
}

func TestOpenGamesAndThePassword(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "sésame")
	setup := fields{"name": "Anna", "setup": 1}
	if refused := table.ask(anna, "POST", "/api/games", setup); refused.Status != 403 {
		t.Fatalf("%+v", refused)
	}
	made := table.ask(anna, "POST", "/api/games", setup, "X-Password", "s%C3%A9same")
	if made.Status != 200 {
		t.Fatalf("%+v", made)
	}
	if list := table.ask(ben, "GET", "/api/open", nil, "X-Password", "s%C3%A9same"); len(list.Games) != 1 {
		t.Fatalf("%+v", list)
	}
	// Whoever was invited needs no password
	if joined := table.ask(ben, "POST", "/api/games/"+made.Game.ID+"/join", fields{"data": 1}); joined.Status != 200 {
		t.Fatalf("%+v", joined)
	}
	if list := table.ask(eve, "GET", "/api/open", nil, "X-Password", "s%C3%A9same"); len(list.Games) != 0 {
		t.Fatalf("%+v", list)
	}
}

func TestLimits(t *testing.T) {
	table := open(t, t.TempDir(), Limits{Games: 2, PerPlayer: 1, Entries: 2}, "")
	id := table.beginWithBen()
	if more := table.ask(anna, "POST", "/api/games", fields{"setup": 1}); more.Status != 429 {
		t.Errorf("%+v", more)
	}
	table.add(anna, id, 1, 1)
	if more := table.add(anna, id, 2, 1); more.Status != 429 {
		t.Errorf("%+v", more)
	}
	if huge := table.ask(eve, "POST", "/api/games", fields{"setup": strings.Repeat("x", mostBody)}); huge.Status != 400 {
		t.Errorf("%+v", huge)
	}
	if name := cleanName("  A\x00nna\n" + strings.Repeat("ä", 50)); name != "Anna"+strings.Repeat("ä", 20) {
		t.Errorf("%q", name)
	}
}

func TestTheGuardKnowsItsNames(t *testing.T) {
	table := open(t, t.TempDir(), plenty, "secret")
	for name, status := range map[string]int{
		"192.168.0.2:4180": 200, "[::1]:4180": 200, "localhost:4180": 200, "macbook.local": 200, "games.example.org": 200,
		"evil.example.org": 421, "192.168.0.2.evil.org": 421,
	} {
		request, _ := http.NewRequest("GET", table.server.URL+"/api/server", nil)
		request.Host = name
		response, err := http.DefaultClient.Do(request)
		if err != nil || response.StatusCode != status {
			t.Errorf("%s: %v %v", name, response.StatusCode, err)
		}
	}
	if foreign := table.ask(anna, "GET", "/api/games", nil, "Origin", "https://evil.example.org"); foreign.Status != 403 {
		t.Errorf("%+v", foreign)
	}
	if own := table.ask(anna, "GET", "/api/games", nil, "Origin", table.server.URL); own.Status != 200 {
		t.Errorf("%+v", own)
	}
}

func TestTheSite(t *testing.T) {
	site, err := openSite(fstest.MapFS{
		"index.html": {Data: []byte("<html><head></head></html>")}, "version.json": {Data: []byte(`{"version":"1.2.3"}`)},
		"assets/a-1.js": {Data: []byte("run()")}, "sw.js": {Data: []byte("x")}, ".gitkeep": {Data: []byte("x")},
	})
	if err != nil || site.Release != "1.2.3" {
		t.Fatal(err, site)
	}
	server := httptest.NewServer(site)
	defer server.Close()
	for path, want := range map[string]string{
		"/": `<html><head><meta name="factionfall-server" content="1" /></head></html>`, "/assets/a-1.js": "run()",
		"/sw.js": "404 page not found\n", "/.gitkeep": "404 page not found\n", "/robots.txt": "User-agent: *\nDisallow: /\n",
	} {
		// The client unpacks by itself
		response, err := http.Get(server.URL + path)
		if err != nil {
			t.Fatal(err)
		}
		content, _ := io.ReadAll(response.Body)
		response.Body.Close()
		if string(content) != want {
			t.Errorf("%s: %q", path, content)
		}
	}
	if _, err := openSite(fstest.MapFS{".gitkeep": {}}); err != errNoGame {
		t.Error(err)
	}
}

func TestNamesFromTheInternet(t *testing.T) {
	names, public := splitNames(" games.example.org, https://b.example.org/ ,", "http", 4180)
	if strings.Join(names, " ") != "games.example.org b.example.org" ||
		strings.Join(public, " ") != "http://games.example.org:4180/ https://b.example.org/" {
		t.Fatal(names, public)
	}
}

func TestAServerFromBeforeTheNewNameKeepsItsGames(t *testing.T) {
	dir := t.TempDir()
	now, before := filepath.Join(dir, "factionfall-server"), filepath.Join(dir, "herotactics-server")
	if got := dataIn(dir); got != now {
		t.Errorf("new server: %s", got)
	}
	for _, folder := range []string{before, now} {
		if err := os.Mkdir(folder, 0o700); err != nil {
			t.Fatal(err)
		}
		if got := dataIn(dir); got != folder {
			t.Errorf("with %s: %s", folder, got)
		}
	}
}
