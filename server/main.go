// The Herotactics server: delivers the game and keeps the games that people play together over the network
// (docs/SERVER.md, ARCHITECTURE §5.1). It knows no rules: what the players send is a log that it stores and passes on.
package main

import (
	"embed"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

//go:embed all:site
var built embed.FS

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "\n"+err.Error())
		// Started by a double click, the window would close before anybody can read this
		if runtime.GOOS == "windows" {
			fmt.Fprint(os.Stderr, "\nPress Enter to close.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}

func run() error {
	port := flag.Int("port", 4180, "port to listen on. Keep it: browsers remember players by address and port")
	data := flag.String("data", "", "folder for the games (default: "+defaultData()+")")
	hosts := flag.String("host", "", "name or address under which the server is reached from the internet, such as https://games.example.org; several with commas")
	password := flag.String("password", os.Getenv("HEROTACTICS_PASSWORD"), "needed to begin games and to see open ones; also as HEROTACTICS_PASSWORD")
	cert := flag.String("cert", "", "certificate file for https")
	key := flag.String("key", "", "key file for https")
	games := flag.Int("games", 1000, "how many games the server keeps at most")
	site := flag.String("site", "", "folder with a built game, instead of the one inside")
	browser := flag.Bool("open", true, "open the game in the browser")
	flag.Parse()
	if (*cert == "") != (*key == "") {
		return errors.New("https needs both -cert and -key")
	}

	files, err := fs.Sub(built, "site")
	if err != nil {
		return err
	}
	if *site != "" {
		files = os.DirFS(*site)
	}
	pages, err := openSite(files)
	if err != nil {
		return err
	}
	if *data == "" {
		*data = defaultData()
	}
	store, broken := openStore(*data, Limits{Games: *games, PerPlayer: 100, Entries: 5000})
	if store == nil {
		return fmt.Errorf("cannot use the folder for the games: %w", broken[0])
	}
	for _, err := range broken {
		log.Printf("left out: %v", err)
	}

	listener, err := net.Listen("tcp", fmt.Sprintf(":%d", *port))
	if err != nil {
		return fmt.Errorf("port %d is taken. Is the server running already? Otherwise choose another one with -port\n(%w)", *port, err)
	}
	scheme := "http"
	if *cert != "" {
		scheme = "https"
	}
	names, public := splitNames(*hosts, scheme, *port)
	api := &API{
		store: store, password: *password, release: pages.Release, patience: 25 * time.Second,
		waiting:   make(chan struct{}, 2000),
		addresses: func() []string { return append(public[:len(public):len(public)], addresses(scheme, *port)...) },
	}
	mux := http.NewServeMux()
	mux.Handle("/api/", api.handler())
	mux.Handle("/", pages)
	server := &http.Server{
		Handler: newGuard(names, mux), ReadHeaderTimeout: 10 * time.Second, ReadTimeout: 20 * time.Second,
		// Long enough for the models of a story over a slow line
		WriteTimeout: 5 * time.Minute, IdleTimeout: 2 * time.Minute, MaxHeaderBytes: 16 << 10,
		ErrorLog: log.New(quiet{}, "", 0),
	}

	home := fmt.Sprintf("%s://localhost:%d/", scheme, *port)
	fmt.Printf("Herotactics server %s\n\n", pages.Release)
	fmt.Printf("  On this computer:  %s\n", home)
	for _, address := range api.addresses() {
		fmt.Printf("  For the others:    %s\n", address)
	}
	fmt.Printf("\n%d games in %s\n", len(store.games), *data)
	fmt.Println("They stay there when the server stops. To stop it: Ctrl+C, or close this window.")
	if *browser {
		openBrowser(home)
	}
	if *cert != "" {
		return server.ServeTLS(listener, *cert, *key)
	}
	return server.Serve(listener)
}

// Strangers with broken requests are nothing the person at the window can do something about.
type quiet struct{}

func (quiet) Write(text []byte) (int, error) { return len(text), nil }

func defaultData() string {
	dir, err := os.UserConfigDir()
	if err != nil {
		dir = "."
	}
	return filepath.Join(dir, "herotactics-server")
}

// splitNames reads -host: the bare names for the guard, and whole addresses for invitations. A name alone is reached
// like this computer itself; behind a proxy it has another scheme or port, so then the whole address is given.
func splitNames(list, scheme string, port int) (names, public []string) {
	for _, one := range strings.Split(list, ",") {
		one = strings.TrimSuffix(strings.TrimSpace(one), "/")
		if one == "" {
			continue
		}
		if !strings.Contains(one, "://") {
			one = fmt.Sprintf("%s://%s:%d", scheme, one, port)
		}
		if address, err := url.Parse(one); err == nil {
			names, public = append(names, address.Hostname()), append(public, one+"/")
		}
	}
	return names, public
}

// addresses of this computer in the home network.
func addresses(scheme string, port int) []string {
	found := []string{}
	interfaces, _ := net.InterfaceAddrs()
	for _, one := range interfaces {
		network, ok := one.(*net.IPNet)
		if !ok || network.IP.To4() == nil || network.IP.IsLoopback() || network.IP.IsLinkLocalUnicast() {
			continue
		}
		found = append(found, fmt.Sprintf("%s://%s:%d/", scheme, network.IP, port))
	}
	return found
}

func openBrowser(address string) {
	command := map[string][]string{
		"darwin": {"open"}, "windows": {"rundll32", "url.dll,FileProtocolHandler"},
	}[runtime.GOOS]
	if command == nil {
		command = []string{"xdg-open"}
	}
	// Without a screen there is no browser, and that is fine
	exec.Command(command[0], append(command[1:], address)...).Start()
}
