// What both sides of a battle wear: if they are of the same people, whoever is attacked wears its other colours, as in football.
import type { BattleState } from "./core/battle/state.ts";
import type { StoryPack, Theme } from "./story/types.ts";

type Factions = Theme["factions"];

/** `own`: the people of the attacker, if its faction is another one only because both sides need one each. */
export function coloursIn(
  factions: Factions,
  { attacker, defender }: BattleState["sides"],
  own = attacker,
): Factions {
  const home = factions[own];
  if (!home?.away || own !== (factions[defender]?.like ?? defender)) return factions;
  return { ...factions, [attacker]: home, [defender]: { ...home, colour: home.away } };
}

/** The story as this battle shows it. */
export function dressed(story: StoryPack, sides: BattleState["sides"], own?: string): StoryPack {
  const { look } = story;
  const factions = coloursIn(look.theme.factions, sides, own);
  if (factions === look.theme.factions) return story;
  return { ...story, look: { ...look, theme: { ...look.theme, factions } } };
}
