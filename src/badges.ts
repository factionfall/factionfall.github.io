// The badges of this device, by story and by ladder or campaign. Belongs to the entry point, like ladder.ts.
import { type Badges, readBadges, type WithBadges } from "./core/ladderBadges.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { today } from "./platform/today.ts";
import type { StoryPack } from "./story/types.ts";

type Owner = WithBadges & { readonly id: string };

/** Also here, because a browser may forbid storage. As it is stored: read only by the one that knows them. */
let kept: Readonly<Record<string, unknown>> | null = null;

export function badgesOf(story: StoryPack, def: Owner): Badges {
  if (!kept) {
    try {
      const stored: unknown = JSON.parse(readSetting("badges") ?? "null");
      kept = typeof stored === "object" && stored !== null ? { ...stored } : {};
    } catch {
      kept = {};
    }
  }
  return readBadges(def, kept[`${story.id}/${def.id}`]);
}

export function keepBadges(story: StoryPack, def: Owner, fresh: readonly { readonly id: string }[]): void {
  if (fresh.length === 0) return;
  const day = today();
  const all = { ...badgesOf(story, def), ...Object.fromEntries(fresh.map(({ id }) => [id, day])) };
  kept = { ...kept, [`${story.id}/${def.id}`]: all };
  writeSetting("badges", JSON.stringify(kept));
}
