// Who stands on the cards of the title screen: the strongest of each people, and the company of a campaign.
import { rosterOf } from "./core/ladder.ts";
import type { Models } from "./models.ts";
import type { StoryPack } from "./story/types.ts";
import { campaignHash, storyHash } from "./ui/route.ts";

/** By the address that a card leads to. */
export function heroesOf(story: StoryPack, models: Models): readonly (readonly [string, readonly Node[]])[] {
  const show = (unit: string, faction: string) => models.picture(unit, faction, true) ?? [];
  const might = new Map(story.units.map(({ id, health, attack }) => [id, health + 2 * attack]));
  const ladder = story.ladders?.[0];
  const peoples = Object.keys(ladder?.armies ?? {}).flatMap((faction) => {
    const open = ladder ? rosterOf(ladder, faction, 0).open : [];
    const [best] = [...open].sort((a, b) => (might.get(b) ?? 0) - (might.get(a) ?? 0));
    return best ? show(best, faction) : [];
  });
  const companies = (story.campaigns ?? []).map(({ id, people, company, acts }) => {
    const joining = acts.flatMap(({ chapters }) => chapters.flatMap(({ joins = [] }) => joins));
    const members = [...company, ...joining].flatMap(
      (member) => people.find((person) => person.id === member) ?? [],
    );
    return [campaignHash(story.id, id), members.flatMap(({ unit, faction }) => show(unit, faction))] as const;
  });
  return [[storyHash(story.id), peoples], ...companies];
}
