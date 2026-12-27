package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"unicode/utf8"
)

const (
	reachHome     = "home"
	reachInternet = "internet"
	// More than anybody plays, and still nothing that a computer would notice
	mostGames = 100_000
	// Beside the games in the same folder, so that one copy saves everything
	settingsFile = "settings.json"
)

// Settings are what whoever runs the server decides about it: at the start with options, and at any time on a page that only
// their own computer can open.
type Settings struct {
	// Who gets an answer at all: only the home network, or everybody
	Reach string `json:"reach"`
	// Needed to begin games and to see open ones. Empty: everybody may
	Password string `json:"password"`
	// Names or whole addresses under which the server is reached from the internet, several with commas
	Address string `json:"address"`
	// How many games it keeps, and how many of them one person can have
	Games     int `json:"games"`
	PerPlayer int `json:"perPlayer"`
}

var usual = Settings{Reach: reachHome, Games: 1000, PerPlayer: 100}

var (
	errReach    = errors.New("reach")
	errPassword = errors.New("needsPassword")
	errAddress  = errors.New("address")
	errGames    = errors.New("games")
)

func (settings Settings) check() error {
	switch {
	case settings.Reach != reachHome && settings.Reach != reachInternet:
		return errReach
	// Otherwise anybody in the world could fill the disk
	case settings.Reach == reachInternet && settings.Password == "":
		return errPassword
	case utf8.RuneCountInString(settings.Password) > 100 || strings.ContainsFunc(settings.Password, isControl):
		return errPassword
	case settings.Games < 1 || settings.Games > mostGames || settings.PerPlayer < 1 || settings.PerPlayer > mostGames:
		return errGames
	}
	for _, one := range splitList(settings.Address) {
		if !strings.Contains(one, "://") {
			one = "http://" + one
		}
		address, err := url.Parse(one)
		if err != nil || address.Hostname() == "" || (address.Scheme != "http" && address.Scheme != "https") {
			return errAddress
		}
	}
	return nil
}

func isControl(letter rune) bool { return letter < ' ' || letter == 0x7f }

func splitList(list string) []string {
	found := []string{}
	for _, one := range strings.Split(list, ",") {
		if one = strings.TrimSuffix(strings.TrimSpace(one), "/"); one != "" {
			found = append(found, one)
		}
	}
	return found
}

// Desk keeps the settings while the server runs, and on the disk for the next start.
type Desk struct {
	path   string
	scheme string
	port   int
	// Whoever knows it may change the settings. New with every start, and only the window of the program shows it
	key string

	mutex sync.RWMutex
	now   Settings
	// Out of the address: names for the guard, and whole addresses for invitations
	names, public []string
	store         *Store
}

// openDesk reads what was kept. A broken file is no reason to open the server further than wanted, so it is an error.
func openDesk(dir, scheme string, port int) (*Desk, error) {
	desk := &Desk{path: filepath.Join(dir, settingsFile), scheme: scheme, port: port, key: newKey(), now: usual}
	content, err := os.ReadFile(desk.path)
	if errors.Is(err, os.ErrNotExist) {
		return desk, nil
	}
	if err == nil {
		err = json.Unmarshal(content, &desk.now)
	}
	if err == nil {
		err = desk.now.check()
	}
	if err != nil {
		return nil, fmt.Errorf("cannot read the settings in %s (delete the file to begin anew): %w", desk.path, err)
	}
	desk.names, desk.public = splitNames(desk.now.Address, scheme, port)
	return desk, nil
}

func (desk *Desk) settings() Settings {
	desk.mutex.RLock()
	defer desk.mutex.RUnlock()
	return desk.now
}

// publicNames are only of use on the internet.
func (desk *Desk) publicNames() (names, public []string) {
	desk.mutex.RLock()
	defer desk.mutex.RUnlock()
	if desk.now.Reach == reachHome {
		return nil, nil
	}
	return desk.names, desk.public
}

// change applies at once, for everybody who asks from now on. With `keep` also for the next start, and then nothing
// changes if that fails.
func (desk *Desk) change(next Settings, keep bool) error {
	next.Address = strings.Join(splitList(next.Address), ", ")
	if err := next.check(); err != nil {
		return err
	}
	desk.mutex.Lock()
	defer desk.mutex.Unlock()
	if keep {
		content, err := json.MarshalIndent(next, "", "  ")
		if err != nil {
			return err
		}
		// Holds the password, and like all files made this way only the owner can read it
		if err := replaceFile(desk.path, content); err != nil {
			return err
		}
	}
	desk.now = next
	desk.names, desk.public = splitNames(next.Address, desk.scheme, desk.port)
	if desk.store != nil {
		desk.store.limit(next.Games, next.PerPlayer)
	}
	return nil
}

func newKey() string { return newID() + newID() + newID() }

// newPassword is short enough to be typed on a phone.
func newPassword() string { return newID() }

// handle answers the page with the settings. It needs the key and has to come from this very computer: a proxy or a tunnel
// that runs here as well would make everybody look like that, so the key alone or the address alone is not enough.
func (desk *Desk) handle(api *API) http.HandlerFunc {
	return func(answer http.ResponseWriter, request *http.Request) {
		if !fromHere(request) || !same(request.Header.Get("X-Server-Key"), desk.key) {
			refuse(answer, http.StatusForbidden, "notHere")
			return
		}
		if request.Method == http.MethodPut {
			next := desk.settings()
			request.Body = http.MaxBytesReader(answer, request.Body, 8<<10)
			if !read(answer, request, &next) {
				return
			}
			switch err := desk.change(next, true); {
			case errors.Is(err, errReach), errors.Is(err, errPassword), errors.Is(err, errAddress), errors.Is(err, errGames):
				refuse(answer, http.StatusBadRequest, err.Error())
				return
			case err != nil:
				refuse(answer, http.StatusInternalServerError, "notSaved")
				return
			}
		}
		games, over := api.store.count()
		reply(answer, map[string]any{
			"settings": desk.settings(), "addresses": api.addresses(), "count": games, "over": over,
			"suggestion": newPassword(),
		})
	}
}

// replaceFile leaves either the old or the new content, whatever happens in between.
func replaceFile(path string, content []byte) error {
	file, err := os.CreateTemp(filepath.Dir(path), "*.tmp")
	if err != nil {
		return err
	}
	_, err = file.Write(content)
	if err == nil {
		err = file.Sync()
	}
	if closed := file.Close(); err == nil {
		err = closed
	}
	if err == nil {
		err = os.Rename(file.Name(), path)
	}
	if err != nil {
		os.Remove(file.Name())
	}
	return err
}
