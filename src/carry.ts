// "Take your saved game along" on the title screen: connects the box with the clipboard and the storage. Belongs to the
// entry point, like network.ts.
import { isApplePhone, runsAsApp, runsInFrame } from "./platform/install.ts";
import { type Brought, broughtIn, hasPlayed, linkWith } from "./platform/moved.ts";
import { homeLink } from "./platform/passOn.ts";
import { carryBox } from "./ui/carryBox.ts";

export function carryCard(onBrought: (brought: Brought) => void): HTMLElement {
  const played = hasPlayed();
  // The address inside a page of somebody else changes with every version there
  const here = runsInFrame() ? homeLink() : location.origin + location.pathname;
  return carryBox({
    // The one case in which somebody may miss an army that they have: Safari keeps it apart from the installed game
    missing: !played && isApplePhone() && runsAsApp(),
    link: played ? linkWith(here) : null,
    copy: async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    },
    // Not every browser lets a page read it, and none without asking
    read: async () => {
      try {
        return await navigator.clipboard.readText();
      } catch {
        return null;
      }
    },
    bring(text) {
      const brought = broughtIn(text);
      if (brought) onBrought(brought);
      return brought !== null;
    },
  });
}
