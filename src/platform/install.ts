// Whether the game runs as an app of its own or in a tab, and how to change that. In a tab it is easily lost, and Safari
// on a phone deletes what is stored there after some weeks without a visit.
import { asksAgain } from "./asksAgain.ts";

/** `button`: the browser asks as soon as it may. `share`: iPhone and iPad, where only the player can do it, in a menu. */
export type InstallWay = "button" | "share";

export type Surroundings = {
  /** Runs in a window of its own. */
  readonly app: boolean;
  /** Inside a page of somebody else, as on itch.io: whoever installed now would get that page. */
  readonly framed: boolean;
  /** The browser has said that it can install the game. It says nothing if that is done already. */
  readonly offered: boolean;
  readonly apple: boolean;
  /** When the player did not want to, as a day. */
  readonly refused: string | null;
  readonly today: number;
};

/** Null: it is installed, there is no way, or the player has said no. */
export function installWay({ app, framed, offered, apple, refused, today }: Surroundings): InstallWay | null {
  if (app || framed || !asksAgain(refused, today)) return null;
  return offered ? "button" : apple ? "share" : null;
}

/** Everything but a tab: the manifest asks for `fullscreen`, and browsers that cannot do that choose another one. */
const OWN_WINDOW = ["fullscreen", "standalone", "minimal-ui", "window-controls-overlay"];

export function runsAsApp(): boolean {
  // Safari on iPhone and iPad had this one long before the other
  if ((navigator as { standalone?: boolean }).standalone === true) return true;
  // A tab that fills the screen is still a tab
  if (document.fullscreenElement) return false;
  return OWN_WINDOW.some((mode) => matchMedia(`(display-mode: ${mode})`).matches);
}

export const runsInFrame = (): boolean => window.self !== window.top;

/** iPads say that they are a Mac, but no Mac can be touched. */
export const isApplePhone = (): boolean =>
  /iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));

/** Not in every browser, so TypeScript does not know it. */
type InstallEvent = Event & { prompt(): Promise<{ readonly outcome: "accepted" | "dismissed" }> };

export type Installer = {
  readonly offered: () => boolean;
  /** Only right after a click. */
  readonly install: () => void;
};

/** Has to be there from the beginning: the browser says it only once. */
export function startInstaller(onChange: () => void): Installer {
  let offer: InstallEvent | null = null;
  const turn = (next: InstallEvent | null) => {
    offer = next;
    onChange();
  };
  addEventListener("beforeinstallprompt", (event) => {
    // Or some browsers lay a bar of their own over the game
    event.preventDefault();
    turn(event as InstallEvent);
  });
  addEventListener("appinstalled", () => turn(null));
  return {
    offered: () => offer !== null,
    install() {
      const asked = offer;
      // Works only once. If the player changes their mind, the browser offers it again
      turn(null);
      asked?.prompt().catch(() => {});
    },
  };
}
