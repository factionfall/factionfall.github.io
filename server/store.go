package main

import (
	"crypto/rand"
	"encoding/binary"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"time"
)

// Seat is a place in a game. Player is the hash of a secret key that only the browser of that person knows.
type Seat struct {
	Player string `json:"player"`
	Name   string `json:"name"`
	// Left: has taken the game off their list
	Left bool `json:"left,omitempty"`
}

// Entry is something a player has sent. The server stamps the seat and never looks into the data.
type Entry struct {
	Seat int             `json:"seat"`
	Data json.RawMessage `json:"data"`
}

// Game is a log: whoever plays it from the start arrives at the same state. A Game in the store is never changed, only
// replaced by a changed copy, so it can be read without the lock.
type Game struct {
	ID      string          `json:"id"`
	Setup   json.RawMessage `json:"setup"`
	Seed    uint32          `json:"seed"`
	Seats   []Seat          `json:"seats"`
	Entries []Entry         `json:"entries"`
	// State is how the game stood right after the entry before StateAt. A later version of the game may no longer arrive
	// at the same state from the start, and then goes on from here
	State   json.RawMessage `json:"state,omitempty"`
	StateAt int             `json:"stateAt,omitempty"`
	// Next is the seat the game waits for, as the players say. Only for the list.
	Next int  `json:"next"`
	Over bool `json:"over"`
	// Rematch is the game that these two have begun after this one
	Rematch string `json:"rematch,omitempty"`
	Created int64  `json:"created"`
	Updated int64  `json:"updated"`
}

const seatsPerGame = 2

func (game *Game) seatOf(player string) int {
	return slices.IndexFunc(game.Seats, func(seat Seat) bool { return seat.Player == player })
}

func (game *Game) open() bool { return len(game.Seats) < seatsPerGame }

var (
	errUnknown  = errors.New("unknown")
	errFull     = errors.New("full")
	errNotYours = errors.New("notYours")
	errStale    = errors.New("stale")
	errTooMany  = errors.New("tooMany")
)

// Limits keep a stranger from filling the disk.
type Limits struct{ Games, PerPlayer, Entries int }

// Store keeps every game in memory and in a file of its own. A change counts only once it is on the disk.
type Store struct {
	dir    string
	limits Limits
	now    func() time.Time

	mutex sync.Mutex
	games map[string]*Game
	// Goes up with every change. Begins with the clock, so that it is higher after a restart
	revision int64
	began    int64
	// The revision of the last change that a player should hear of
	heard map[string]int64
	// Closed with the next change
	changed chan struct{}
}

func openStore(dir string, limits Limits) (*Store, []error) {
	begin := time.Now().UnixMilli()
	store := &Store{
		dir: dir, limits: limits, now: time.Now, games: map[string]*Game{},
		revision: begin, began: begin, heard: map[string]int64{}, changed: make(chan struct{}),
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, []error{err}
	}
	paths, _ := filepath.Glob(filepath.Join(dir, "*.json"))
	var broken []error
	for _, path := range paths {
		if filepath.Base(path) == settingsFile {
			continue
		}
		content, err := os.ReadFile(path)
		game := &Game{}
		if err == nil {
			err = json.Unmarshal(content, game)
		}
		if err == nil && (game.ID+".json" != filepath.Base(path) || len(game.Seats) == 0 || len(game.Seats) > seatsPerGame) {
			err = errors.New("not a game")
		}
		if err != nil {
			// Left alone: somebody may still want to save it
			broken = append(broken, fmt.Errorf("%s: %w", path, err))
			continue
		}
		store.games[game.ID] = game
	}
	return store, broken
}

func (store *Store) path(id string) string { return filepath.Join(store.dir, id+".json") }

// Whole or not at all, also if the power fails.
func (store *Store) write(game *Game) error {
	content, err := json.Marshal(game)
	if err != nil {
		return err
	}
	return replaceFile(store.path(game.ID), content)
}

// limit changes how many new games there can be. Those that are there already stay.
func (store *Store) limit(games, perPlayer int) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	store.limits.Games, store.limits.PerPlayer = games, perPlayer
}

// count tells how many games there are, and how many of them are over.
func (store *Store) count() (games, over int) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	return len(store.games), len(store.filter(func(game *Game) bool { return game.Over }))
}

// With the lock held.
func (store *Store) keep(game *Game) error {
	game.Updated = store.now().UnixMilli()
	if err := store.write(game); err != nil {
		return err
	}
	store.games[game.ID] = game
	store.tell(game)
	return nil
}

func (store *Store) tell(game *Game) {
	store.revision++
	for _, seat := range game.Seats {
		store.heard[seat.Player] = store.revision
	}
	close(store.changed)
	store.changed = make(chan struct{})
}

func (store *Store) create(player, name string, setup json.RawMessage) (*Game, error) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	if len(store.games) >= store.limits.Games || len(store.listOf(player)) >= store.limits.PerPlayer {
		return nil, errTooMany
	}
	game := &Game{
		ID: store.freeID(), Setup: setup, Seed: randomNumber(), Seats: []Seat{{Player: player, Name: name}},
		Entries: []Entry{}, Next: -1, Created: store.now().UnixMilli(),
	}
	return game, store.keep(game)
}

// With the lock held.
func (store *Store) freeID() string {
	id := newID()
	for store.games[id] != nil {
		id = newID()
	}
	return id
}

func (store *Store) join(id, player, name string, data json.RawMessage) (*Game, error) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	game := store.games[id]
	switch {
	case game == nil:
		return nil, errUnknown
	case game.seatOf(player) >= 0:
		return store.comeBack(game, game.seatOf(player))
	case !game.open():
		return nil, errFull
	case len(store.listOf(player)) >= store.limits.PerPlayer:
		return nil, errTooMany
	}
	next := *game
	next.Seats = append(slices.Clone(game.Seats), Seat{Player: player, Name: name})
	next.Entries = append(slices.Clone(game.Entries), Entry{Seat: len(game.Seats), Data: data})
	return &next, store.keep(&next)
}

// rematch begins another game of the same two with the same armies, on another seed. Whoever of them asks second gets the
// one that is there already.
func (store *Store) rematch(id, player string) (*Game, error) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	game := store.games[id]
	if game == nil {
		return nil, errUnknown
	}
	seat := game.seatOf(player)
	if seat < 0 {
		return nil, errNotYours
	}
	if again := store.games[game.Rematch]; again != nil {
		return store.comeBack(again, seat)
	}
	if !game.Over || game.open() || len(game.Entries) == 0 {
		return nil, errStale
	}
	seats := make([]Seat, len(game.Seats))
	for index, one := range game.Seats {
		// Whoever has taken the old game off their list does not want another one
		if one.Left {
			return nil, errUnknown
		}
		if len(store.listOf(one.Player)) >= store.limits.PerPlayer {
			return nil, errTooMany
		}
		seats[index] = Seat{Player: one.Player, Name: one.Name}
	}
	if len(store.games) >= store.limits.Games {
		return nil, errTooMany
	}
	again := &Game{
		ID: store.freeID(), Setup: game.Setup, Seed: randomNumber(), Seats: seats,
		// The first entry is the army of whoever had joined
		Entries: slices.Clone(game.Entries[:1]), Next: -1, Created: store.now().UnixMilli(),
	}
	if err := store.keep(again); err != nil {
		return nil, err
	}
	next := *game
	next.Rematch = again.ID
	return again, store.keep(&next)
}

// comeBack puts a game back on the list of somebody who had taken it off. With the lock held.
func (store *Store) comeBack(game *Game, seat int) (*Game, error) {
	if !game.Seats[seat].Left {
		return game, nil
	}
	next := *game
	next.Seats = slices.Clone(game.Seats)
	next.Seats[seat].Left = false
	return &next, store.keep(&next)
}

// Sent is what comes with an entry: what it is, and what it makes of the game.
type Sent struct {
	Data  json.RawMessage `json:"data"`
	State json.RawMessage `json:"state"`
	Next  int             `json:"next"`
	Over  bool            `json:"over"`
}

// add writes on at the end. `at` is how many entries the sender knows: if there are more, they have to look first.
func (store *Store) add(id, player string, at int, sent Sent) (*Game, error) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	game := store.games[id]
	if game == nil {
		return nil, errUnknown
	}
	seat := game.seatOf(player)
	switch {
	case seat < 0:
		return nil, errNotYours
	case game.open() || at != len(game.Entries):
		return nil, errStale
	case len(game.Entries) >= store.limits.Entries:
		return nil, errTooMany
	}
	next := *game
	next.Entries = append(slices.Clone(game.Entries), Entry{Seat: seat, Data: sent.Data})
	next.Next, next.Over = sent.Next, sent.Over
	if len(sent.State) > 0 {
		next.State, next.StateAt = sent.State, len(next.Entries)
	}
	return &next, store.keep(&next)
}

// leave takes a game off the list of a player. It goes for good once nobody has it any more.
func (store *Store) leave(id, player string) error {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	game := store.games[id]
	if game == nil {
		return errUnknown
	}
	seat := game.seatOf(player)
	if seat < 0 {
		return errNotYours
	}
	next := *game
	next.Seats = slices.Clone(game.Seats)
	next.Seats[seat].Left = true
	if slices.ContainsFunc(next.Seats, func(seat Seat) bool { return !seat.Left }) {
		return store.keep(&next)
	}
	if err := os.Remove(store.path(id)); err != nil && !errors.Is(err, os.ErrNotExist) {
		return err
	}
	delete(store.games, id)
	store.tell(&next)
	return nil
}

func (store *Store) get(id string) *Game {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	return store.games[id]
}

// With the lock held.
func (store *Store) listOf(player string) []*Game {
	return store.filter(func(game *Game) bool {
		seat := game.seatOf(player)
		return seat >= 0 && !game.Seats[seat].Left
	})
}

// With the lock held. The latest first.
func (store *Store) filter(wanted func(*Game) bool) []*Game {
	found := []*Game{}
	for _, game := range store.games {
		if wanted(game) {
			found = append(found, game)
		}
	}
	slices.SortFunc(found, func(a, b *Game) int {
		if a.Updated != b.Updated {
			return int(b.Updated - a.Updated)
		}
		return strings.Compare(a.ID, b.ID)
	})
	return found
}

// waiting: games without a second player, for anybody but those who are in them.
func (store *Store) waiting(player string) []*Game {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	return store.filter(func(game *Game) bool { return game.open() && game.seatOf(player) < 0 })
}

// news answers with the games of a player and the revision they belong to, and with a channel that closes with the next
// change of anything. `known` is the revision the player has; fresh is false if nothing of theirs has changed since.
func (store *Store) news(player string, known int64) (games []*Game, revision int64, fresh bool, changed <-chan struct{}) {
	store.mutex.Lock()
	defer store.mutex.Unlock()
	last := max(store.heard[player], store.began)
	return store.listOf(player), store.revision, known < last || known > store.revision, store.changed
}

// Neither 0 and o nor 1, i and l: people read it out to each other.
const letters = "23456789abcdefghjkmnpqrstuvwxyz"

func newID() string {
	id := make([]byte, 0, 8)
	for len(id) < cap(id) {
		one := make([]byte, 1)
		rand.Read(one)
		// The rest of the range would make some letters likelier
		if int(one[0]) < 256-256%len(letters) {
			id = append(id, letters[int(one[0])%len(letters)])
		}
	}
	return string(id)
}

func randomNumber() uint32 {
	bytes := make([]byte, 4)
	rand.Read(bytes)
	return binary.LittleEndian.Uint32(bytes)
}
