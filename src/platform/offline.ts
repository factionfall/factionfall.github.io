// Page side of the service worker (ARCHITECTURE §8): what is there for offline play, and changing to a new version.
// Without a service worker (old browser, plain http in a local network) the game runs online only.

export type NextVersion = {
  /** there: nothing of it is loaded yet, unless an older page has done so. */
  readonly state: "there" | "loading" | "failed";
  /** Null until it is known. */
  readonly release: string | null;
};

export type Offline = {
  /** True once the program and everything of this story are stored. `path` as in the story index. */
  readonly hasStory: (path: string) => Promise<boolean>;
  /** Null: this is the newest one, as far as anybody knows. */
  readonly next: () => NextVersion | null;
  /** Only now loads the new version, changes to it and reloads the page. */
  readonly update: () => void;
  /** Another tab changed the version: this page is older than the stored files. */
  readonly outdated: () => boolean;
  /** Only asks for the number. */
  readonly lookForUpdate: () => void;
};

// The worker looks for the same names (sw.js)
const UPDATE_CACHE = "herotactics-update";
const ASKED = "asked";

/** `release`: the number of this page. */
export function startOffline(release: string, onChange: () => void): Offline {
  const worker = "serviceWorker" in navigator ? navigator.serviceWorker : null;
  let registration: ServiceWorkerRegistration | null = null;
  let controlled = Boolean(worker?.controller);
  let outdated = false;
  let latest: string | null = null;
  let state: NextVersion["state"] = "there";

  worker?.addEventListener("controllerchange", () => {
    if (state === "loading") return location.reload();
    // The first worker takes over a page of its own version
    outdated = controlled;
    controlled = true;
    onChange();
  });

  const turn = (next: typeof state) => {
    state = next;
    onChange();
  };
  /** Otherwise the browser would load the next version unasked. */
  const failed = async () => {
    await caches.open(UPDATE_CACHE).then((cache) => cache.delete(ASKED));
    turn("failed");
  };
  /** Until it is complete, then it takes over. */
  const follow = (next: ServiceWorker) => {
    const look = () => {
      if (state !== "loading") return;
      if (next.state === "installed") next.postMessage("take-over");
      if (next.state === "redundant") void failed();
    };
    next.addEventListener("statechange", look);
    look();
  };
  const load = async (found: ServiceWorkerRegistration) => {
    if (found.waiting) return follow(found.waiting);
    await caches.open(UPDATE_CACHE).then((cache) => cache.put(ASKED, new Response()));
    await found.update();
    const next = found.installing ?? found.waiting;
    // The number was there before the files
    if (!next) throw new Error("Nothing new yet");
    follow(next);
  };

  worker?.register("./sw.js").then(
    (found) => {
      registration = found;
      // The first one ever stores this version: then every story can say that it is there
      found.installing?.addEventListener("statechange", onChange);
      found.addEventListener("updatefound", () =>
        found.installing?.addEventListener("statechange", onChange),
      );
      onChange();
    },
    // Offline, or storage is forbidden: the page itself works
    () => {},
  );

  return {
    async hasStory(path) {
      if (!registration?.active) return false;
      try {
        const cacheName = `herotactics-story-${path}`;
        const url = new URL(`stories/${path}/story.json`, registration.scope).href;
        return Boolean(await caches.match(url, { cacheName, ignoreVary: true }));
      } catch {
        return false;
      }
    },
    next() {
      if (!registration?.active) return null;
      const known = latest !== null && latest !== release;
      return known || registration.waiting ? { state, release: known ? latest : null } : null;
    },
    update() {
      if (!registration || state === "loading") return;
      turn("loading");
      load(registration).catch(failed);
    },
    outdated: () => outdated,
    lookForUpdate() {
      fetch("./version.json", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then((stored: unknown) => {
          const { version } = (stored ?? {}) as { version?: unknown };
          if (typeof version !== "string" || version === latest) return;
          latest = version;
          onChange();
        })
        // Offline: then there is nothing to load either
        .catch(() => {});
    },
  };
}
