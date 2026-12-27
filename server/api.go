package main

import (
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode"
)

const (
	mostBody = 128 << 10
	mostData = 16 << 10
	mostName = 24
)

// API answers the game in the browser. It treats every request as coming from a stranger.
type API struct {
	store   *Store
	desk    *Desk
	release string
	// Where others can reach this server, for invitations sent from the computer it runs on
	addresses func() []string
	// How long a question for news may stay open. Shorter than what proxies allow
	patience time.Duration
	// Questions that wait at the same time
	waiting chan struct{}
	tries   *Tries
}

type seatInfo struct {
	Name string `json:"name"`
	Left bool   `json:"left"`
}

type gameInfo struct {
	ID      string          `json:"id"`
	Setup   json.RawMessage `json:"setup"`
	Seats   []seatInfo      `json:"seats"`
	Me      int             `json:"me"`
	Length  int             `json:"length"`
	Next    int             `json:"next"`
	Over    bool            `json:"over"`
	Updated int64           `json:"updated"`
}

func infoOf(game *Game, player string) gameInfo {
	seats := make([]seatInfo, len(game.Seats))
	for index, seat := range game.Seats {
		seats[index] = seatInfo{seat.Name, seat.Left}
	}
	return gameInfo{
		game.ID, game.Setup, seats, game.seatOf(player), len(game.Entries), game.Next, game.Over, game.Updated,
	}
}

func infosOf(games []*Game, player string) []gameInfo {
	infos := make([]gameInfo, len(games))
	for index, game := range games {
		infos[index] = infoOf(game, player)
	}
	return infos
}

func (api *API) handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/server", api.about)
	mux.HandleFunc("GET /api/settings", api.desk.handle(api))
	mux.HandleFunc("PUT /api/settings", api.desk.handle(api))
	mux.HandleFunc("GET /api/games", api.asPlayer(api.list))
	mux.HandleFunc("GET /api/open", api.asPlayer(api.guarded(api.listOpen)))
	mux.HandleFunc("POST /api/games", api.asPlayer(api.guarded(api.create)))
	mux.HandleFunc("GET /api/games/{id}", api.asPlayer(api.read))
	mux.HandleFunc("POST /api/games/{id}/join", api.asPlayer(api.join))
	mux.HandleFunc("POST /api/games/{id}/entries", api.asPlayer(api.add))
	mux.HandleFunc("POST /api/games/{id}/rematch", api.asPlayer(api.rematch))
	mux.HandleFunc("DELETE /api/games/{id}", api.asPlayer(api.leave))
	return mux
}

type playerHandler func(http.ResponseWriter, *http.Request, string)

var keyForm = regexp.MustCompile(`^[0-9a-f]{32}$`)

// Only the hash is kept: whoever reads the files of the server cannot play for anybody.
func (api *API) asPlayer(next playerHandler) http.HandlerFunc {
	return func(answer http.ResponseWriter, request *http.Request) {
		key, found := strings.CutPrefix(request.Header.Get("Authorization"), "Bearer ")
		if !found || !keyForm.MatchString(key) {
			refuse(answer, http.StatusUnauthorized, "noKey")
			return
		}
		request.Body = http.MaxBytesReader(answer, request.Body, mostBody)
		hash := sha256.Sum256([]byte(key))
		next(answer, request, hex.EncodeToString(hash[:]))
	}
}

// guarded asks for the password of the server, if it has one. Whoever has the code of a game does not need it.
func (api *API) guarded(next playerHandler) playerHandler {
	return func(answer http.ResponseWriter, request *http.Request, player string) {
		given, _ := url.PathUnescape(request.Header.Get("X-Password"))
		password := api.desk.settings().Password
		if password != "" {
			if given == "" {
				refuse(answer, http.StatusForbidden, "password")
				return
			}
			ok, looked := api.tries.check(originOf(request), func() bool { return same(given, password) })
			if !looked {
				refuse(answer, http.StatusTooManyRequests, "tries")
				return
			}
			if !ok {
				refuse(answer, http.StatusForbidden, "password")
				return
			}
		}
		next(answer, request, player)
	}
}

// same takes equally long wherever the difference is.
func same(one, other string) bool {
	a, b := sha256.Sum256([]byte(one)), sha256.Sum256([]byte(other))
	return subtle.ConstantTimeCompare(a[:], b[:]) == 1
}

func (api *API) about(answer http.ResponseWriter, _ *http.Request) {
	reply(answer, map[string]any{
		"release": api.release, "addresses": api.addresses(), "password": api.desk.settings().Password != "",
	})
}

// list answers at once with `rev` missing or old, and otherwise as soon as something changes for this player.
func (api *API) list(answer http.ResponseWriter, request *http.Request, player string) {
	known, _ := strconv.ParseInt(request.URL.Query().Get("rev"), 10, 64)
	games, revision, fresh, changed := api.store.news(player, known)
	if !fresh {
		select {
		case api.waiting <- struct{}{}:
			defer func() { <-api.waiting }()
		default:
			refuse(answer, http.StatusServiceUnavailable, "busy")
			return
		}
	}
	patience := time.NewTimer(api.patience)
	defer patience.Stop()
	for over := false; !fresh && !over; {
		select {
		case <-changed:
		case <-patience.C:
			over = true
		case <-request.Context().Done():
			return
		}
		games, revision, fresh, changed = api.store.news(player, known)
	}
	reply(answer, map[string]any{"rev": revision, "games": infosOf(games, player)})
}

func (api *API) listOpen(answer http.ResponseWriter, _ *http.Request, player string) {
	games := api.store.waiting(player)
	reply(answer, map[string]any{"games": infosOf(games[:min(len(games), 50)], player)})
}

func (api *API) create(answer http.ResponseWriter, request *http.Request, player string) {
	var body struct {
		Name  string          `json:"name"`
		Setup json.RawMessage `json:"setup"`
	}
	if !read(answer, request, &body) {
		return
	}
	if len(body.Setup) == 0 || len(body.Setup) > 4<<10 {
		refuse(answer, http.StatusBadRequest, "broken")
		return
	}
	game, err := api.store.create(player, cleanName(body.Name), body.Setup)
	api.finish(answer, game, err, player)
}

func (api *API) read(answer http.ResponseWriter, request *http.Request, player string) {
	game := api.store.get(gameID(request))
	// To those who have no business there it does not even say that it exists
	if game == nil || (game.seatOf(player) < 0 && !game.open()) {
		refuse(answer, http.StatusNotFound, "unknown")
		return
	}
	from, _ := strconv.Atoi(request.URL.Query().Get("from"))
	from = min(max(from, 0), len(game.Entries))
	seed := game.Seed
	if game.open() {
		// Nobody picks an army by the luck it would have
		seed = 0
	}
	full := map[string]any{
		"game": infoOf(game, player), "seed": seed, "from": from, "entries": game.Entries[from:],
	}
	if from == 0 && len(game.State) > 0 {
		full["state"], full["stateAt"] = game.State, game.StateAt
	}
	reply(answer, full)
}

func (api *API) join(answer http.ResponseWriter, request *http.Request, player string) {
	var body struct {
		Name string          `json:"name"`
		Data json.RawMessage `json:"data"`
	}
	if !read(answer, request, &body) {
		return
	}
	if len(body.Data) == 0 || len(body.Data) > mostData {
		refuse(answer, http.StatusBadRequest, "broken")
		return
	}
	game, err := api.store.join(gameID(request), player, cleanName(body.Name), body.Data)
	api.finish(answer, game, err, player)
}

func (api *API) add(answer http.ResponseWriter, request *http.Request, player string) {
	var body struct {
		At int `json:"at"`
		Sent
	}
	if !read(answer, request, &body) {
		return
	}
	if len(body.Data) == 0 || len(body.Data) > mostData || body.Next < -1 || body.Next >= seatsPerGame {
		refuse(answer, http.StatusBadRequest, "broken")
		return
	}
	game, err := api.store.add(gameID(request), player, body.At, body.Sent)
	api.finish(answer, game, err, player)
}

func (api *API) rematch(answer http.ResponseWriter, request *http.Request, player string) {
	game, err := api.store.rematch(gameID(request), player)
	api.finish(answer, game, err, player)
}

func (api *API) leave(answer http.ResponseWriter, request *http.Request, player string) {
	if err := api.store.leave(gameID(request), player); err != nil {
		api.finish(answer, nil, err, player)
		return
	}
	reply(answer, map[string]any{})
}

// People type it by hand.
func gameID(request *http.Request) string { return strings.ToLower(request.PathValue("id")) }

func (api *API) finish(answer http.ResponseWriter, game *Game, err error, player string) {
	switch {
	case err == nil:
		reply(answer, map[string]any{"game": infoOf(game, player)})
	case errors.Is(err, errUnknown), errors.Is(err, errNotYours):
		refuse(answer, http.StatusNotFound, "unknown")
	case errors.Is(err, errFull), errors.Is(err, errStale):
		refuse(answer, http.StatusConflict, err.Error())
	case errors.Is(err, errTooMany):
		refuse(answer, http.StatusTooManyRequests, err.Error())
	default:
		log.Printf("cannot save: %v", err)
		refuse(answer, http.StatusInternalServerError, "notSaved")
	}
}

func cleanName(name string) string {
	clean := strings.Map(func(letter rune) rune {
		if unicode.IsPrint(letter) {
			return letter
		}
		return -1
	}, name)
	short := []rune(strings.TrimSpace(clean))
	return strings.TrimSpace(string(short[:min(len(short), mostName)]))
}

func read(answer http.ResponseWriter, request *http.Request, body any) bool {
	if err := json.NewDecoder(request.Body).Decode(body); err != nil {
		refuse(answer, http.StatusBadRequest, "broken")
		return false
	}
	return true
}

func reply(answer http.ResponseWriter, body any) { send(answer, http.StatusOK, body) }

func refuse(answer http.ResponseWriter, status int, reason string) {
	send(answer, status, map[string]string{"error": reason})
}

func send(answer http.ResponseWriter, status int, body any) {
	answer.Header().Set("Content-Type", "application/json; charset=utf-8")
	answer.Header().Set("Cache-Control", "no-store")
	answer.WriteHeader(status)
	json.NewEncoder(answer).Encode(body)
}
