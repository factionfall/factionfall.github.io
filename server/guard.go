package main

import (
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"os"
	"slices"
	"strings"
	"time"
)

var noTime time.Time

// Guard refuses names this server does not go by: a foreign website could otherwise point its own name at an address in
// the home network and talk to the server from there. It also refuses requests that come from another website, and those
// from outside of the home network unless the settings let them in.
type Guard struct {
	own  string
	desk *Desk
	next http.Handler
}

func newGuard(desk *Desk, next http.Handler) *Guard {
	own, _ := os.Hostname()
	return &Guard{own, desk, next}
}

// Set by proxies and tunnels: whoever asks is somewhere else, even if the request comes from this computer.
var forwarded = []string{"Forwarded", "X-Forwarded-For", "X-Real-Ip", "Cf-Connecting-Ip", "Via"}

func passedOn(request *http.Request) bool {
	return slices.ContainsFunc(forwarded, func(name string) bool { return request.Header.Get(name) != "" })
}

func peerOf(request *http.Request) netip.Addr {
	peer, err := netip.ParseAddrPort(request.RemoteAddr)
	if err != nil {
		return netip.Addr{}
	}
	return peer.Addr().Unmap().WithZone("")
}

// fromHere: from a browser on this very computer that has asked for it by one of its own names.
func fromHere(request *http.Request) bool {
	name := nameOf(request)
	local := strings.EqualFold(name, "localhost")
	if address, err := netip.ParseAddr(strings.Trim(name, "[]")); err == nil {
		local = address.IsLoopback()
	}
	return local && peerOf(request).IsLoopback() && !passedOn(request)
}

// Addresses that providers share out behind one of their own, and private networks such as Tailscale.
var shared = netip.MustParsePrefix("100.64.0.0/10")

func fromHome(request *http.Request) bool {
	peer := peerOf(request)
	if !peer.IsValid() || passedOn(request) {
		return false
	}
	if peer.IsLoopback() || peer.IsPrivate() || peer.IsLinkLocalUnicast() || shared.Contains(peer) {
		return true
	}
	// With IPv6 everybody at home has an address that is valid in the whole world. What they share is its beginning
	networks, _ := net.InterfaceAddrs()
	return slices.ContainsFunc(networks, func(one net.Addr) bool {
		network, ok := one.(*net.IPNet)
		return ok && network.Contains(peer.AsSlice())
	})
}

func nameOf(request *http.Request) string {
	if host, _, err := net.SplitHostPort(request.Host); err == nil {
		return host
	}
	return request.Host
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
	names, _ := guard.desk.publicNames()
	return slices.ContainsFunc(append([]string{guard.own}, names...), func(known string) bool { return strings.EqualFold(known, name) })
}

func (guard *Guard) ServeHTTP(answer http.ResponseWriter, request *http.Request) {
	header := answer.Header()
	header.Set("X-Content-Type-Options", "nosniff")
	header.Set("X-Frame-Options", "DENY")
	header.Set("Referrer-Policy", "no-referrer")
	if guard.desk.settings().Reach == reachHome && !fromHome(request) {
		http.Error(answer, "This server is only for the home network. Its owner can change that in the settings.", http.StatusForbidden)
		return
	}
	if !guard.knows(nameOf(request)) {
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
