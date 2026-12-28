package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io/fs"
	"net/http"
	"path"
	"regexp"
	"strings"
	"sync"
)

// The system may have other ideas about these, Windows above all.
var types = map[string]string{
	".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
	".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
	".txt": "text/plain; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
	".mp3": "audio/mpeg", ".bin": "application/octet-stream", ".woff2": "font/woff2", ".wasm": "application/wasm",
}

var (
	small = regexp.MustCompile(`\.(?:html|js|css|json|webmanifest|svg|txt|bin)$`)
	// Their address changes with their content
	forever = regexp.MustCompile(`^(?:assets/|stories/[^/]+/[^/]+/)`)
	// A server is no website: nothing for search engines. And no service worker, because the game on a server needs the
	// server anyway, and an update of the program must reach everybody at once
	left = regexp.MustCompile(`^(?:sw\.js|sitemap\.xml|robots\.txt|google\w+\.html|\..*)$`)
)

// Tells the page that there is a server to ask (src/platform/server.ts).
const mark = `<meta name="factionfall-server" content="1" />`

type file struct {
	content []byte
	tag     string
	packed  func() []byte
}

// Site delivers the built game from memory: only what is in the build has an address.
type Site struct {
	files   map[string]file
	Release string
}

var errNoGame = errors.New("the game is missing: npm run server, or -site dist")

func openSite(build fs.FS) (*Site, error) {
	site := &Site{files: map[string]file{}}
	err := fs.WalkDir(build, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() || left.MatchString(name) {
			return err
		}
		content, err := fs.ReadFile(build, name)
		if err != nil {
			return err
		}
		if name == "index.html" {
			content = bytes.Replace(content, []byte("<head>"), []byte("<head>"+mark), 1)
		}
		if name == "version.json" {
			var version struct{ Version string }
			if json.Unmarshal(content, &version) == nil {
				site.Release = version.Version
			}
		}
		site.add(name, content)
		return nil
	})
	if err != nil {
		return nil, err
	}
	if _, found := site.files["index.html"]; !found {
		return nil, errNoGame
	}
	site.add("robots.txt", []byte("User-agent: *\nDisallow: /\n"))
	return site, nil
}

func (site *Site) add(name string, content []byte) {
	hash := sha256.Sum256(content)
	site.files[name] = file{content, `"` + hex.EncodeToString(hash[:8]) + `"`, sync.OnceValue(func() []byte {
		var packed bytes.Buffer
		writer := gzip.NewWriter(&packed)
		writer.Write(content)
		writer.Close()
		return packed.Bytes()
	})}
}

func (site *Site) ServeHTTP(answer http.ResponseWriter, request *http.Request) {
	if request.Method != http.MethodGet && request.Method != http.MethodHead {
		http.Error(answer, "only for reading", http.StatusMethodNotAllowed)
		return
	}
	name := strings.TrimPrefix(request.URL.Path, "/")
	if name == "" {
		name = "index.html"
	}
	found, ok := site.files[name]
	if !ok {
		http.NotFound(answer, request)
		return
	}
	header := answer.Header()
	header.Set("Content-Type", typeOf(name))
	header.Set("Cache-Control", "no-cache")
	if forever.MatchString(name) {
		header.Set("Cache-Control", "public, max-age=31536000, immutable")
	}
	content, tag := found.content, found.tag
	if small.MatchString(name) {
		header.Set("Vary", "Accept-Encoding")
		// Parts of a file are for sound, which is not packed
		if strings.Contains(request.Header.Get("Accept-Encoding"), "gzip") && request.Header.Get("Range") == "" {
			content, tag = found.packed(), strings.TrimSuffix(tag, `"`)+`-gz"`
			header.Set("Content-Encoding", "gzip")
		}
	}
	header.Set("ETag", tag)
	http.ServeContent(answer, request, "", noTime, bytes.NewReader(content))
}

func typeOf(name string) string {
	if known, ok := types[path.Ext(name)]; ok {
		return known
	}
	return "application/octet-stream"
}
