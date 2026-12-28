// Somebody brings an army along: from the old address of the game, or from another browser (platform/moved.ts).
import { type Brought, clashes, take } from "./platform/moved.ts";
import { moveInScreen } from "./ui/messageScreen.ts";

/** Null: all is done, and the page loads again. Otherwise there is something to choose. */
export function moveIn(brought: Brought): HTMLElement | null {
  const goOn = () => {
    // Not into the history: going back must not bring the old army a second time
    history.replaceState(null, "", `${location.pathname}${brought.to}`);
    // Language, readings and sound are read at the start
    location.reload();
  };
  const accept = () => {
    take(brought);
    goOn();
  };
  if (clashes(brought)) return moveInScreen(accept, goOn);
  accept();
  return null;
}
