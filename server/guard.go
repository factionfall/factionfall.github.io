package main

import (
	"net"
	"net/http"
	"net/url"
	"os"
	"slices"
	"strings"
	"time"
)

var noTime time.Time

// Guard refuses names this server does not go by: a foreign website could otherwise point its own name at an address in
// the home network and talk to the server from there. It also refuses requests that come from another website.
type Guard struct {
	names []string
	next  http.Handler
}

func newGuard(names []string, next http.Handler) *Guard {
	own, _ := os.Hostname()
	return &Guard{append(names, own), next}
}

func (guard *Guard) knows(name string) bool {
	name = strings.ToLower(strings.TrimSuffix(name, "."))
	if net.ParseIP(strings.Trim(name, "[]")) != nil {
		return true
	}
	// Names without a dot and these endings exist only at home
	if !strings.Contains(name, ".") || strings.HasSuffix(name, ".local") || strings.HasSuffix(name, ".home.arpa") {
		return true
	}
	return slices.ContainsFunc(guard.names, func(known string) bool { return strings.EqualFold(known, name) })
}

func (guard *Guard) ServeHTTP(answer http.ResponseWriter, request *http.Request) {
	header := answer.Header()
	header.Set("X-Content-Type-Options", "nosniff")
	header.Set("X-Frame-Options", "DENY")
	header.Set("Referrer-Policy", "no-referrer")
	name := request.Host
	if host, _, err := net.SplitHostPort(name); err == nil {
		name = host
	}
	if !guard.knows(name) {
		http.Error(answer, "This server does not know the name it was called by. Start it with -host and that name.", http.StatusMisdirectedRequest)
		return
	}
	if origin := request.Header.Get("Origin"); origin != "" {
		from, err := url.Parse(origin)
		if err != nil || !strings.EqualFold(from.Host, request.Host) {
			http.Error(answer, "Not from another website.", http.StatusForbidden)
			return
		}
	}
	guard.next.ServeHTTP(answer, request)
}
