package main

import (
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"
)

const (
	mostTries = 10
	triesRest = 10 * time.Minute
)

// Tries counts wrong passwords by where they come from. After too many the server does not even look at the next one: only
// then does it not help to send thousands at the same time.
type Tries struct {
	mutex sync.Mutex
	now   func() time.Time
	wrong map[string]tried
}

type tried struct {
	count int
	last  time.Time
}

func newTries() *Tries { return &Tries{now: time.Now, wrong: map[string]tried{}} }

// check answers whether the password is right, and whether it was looked at. One at a time: nobody gets more tries by being quick.
func (tries *Tries) check(from string, right func() bool) (ok, looked bool) {
	tries.mutex.Lock()
	defer tries.mutex.Unlock()
	now := tries.now()
	before := tries.wrong[from]
	if now.Sub(before.last) > triesRest {
		before = tried{}
	}
	if before.count >= mostTries {
		return false, false
	}
	if right() {
		delete(tries.wrong, from)
		return true, true
	}
	if len(tries.wrong) > 10_000 {
		for one, state := range tries.wrong {
			if now.Sub(state.last) > triesRest {
				delete(tries.wrong, one)
			}
		}
	}
	tries.wrong[from] = tried{before.count + 1, now}
	return false, true
}

// originOf tells strangers apart. Behind a proxy on this computer everybody has its address, so what it says counts, and of
// that the last part, because the others could be made up.
func originOf(request *http.Request) string {
	from := peerOf(request)
	if from.IsLoopback() {
		list := strings.Split(request.Header.Get("X-Forwarded-For"), ",")
		if said, err := netip.ParseAddr(strings.TrimSpace(list[len(list)-1])); err == nil {
			from = said.Unmap()
		}
	}
	if from.Is6() {
		// One household has billions of them
		if network, err := from.Prefix(64); err == nil {
			return network.String()
		}
	}
	return from.String()
}
