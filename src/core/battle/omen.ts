// Blows that are announced (GAME_DESIGN §6): at the end of its turn a leader takes aim at a place, and when its next turn begins, the
// blow comes down there, whoever stands on it by then, friend or foe. So there is a round to leave, or to shove somebody into it.
import type { OmenDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { distance, type Hex, type HexKey, hexKey } from "../hex.ts";
import { type Rules, terrainDef, unitDef } from "../rules.ts";
import { burstDamageOf } from "./attack.ts";
import { evenLuck } from "./luck.ts";
import { explode, hexesAround } from "./obstacles.ts";
import { type BattleState, findSquad, isStanding, type Squad, type SquadId } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

export type Announced = { readonly squad: Squad; readonly omen: OmenDef; readonly hexes: readonly Hex[] };

/** Everything that is still to come down. Whoever has fallen in the meantime threatens nobody any more. */
export function omensOf(rules: Rules, battle: BattleState): readonly Announced[] {
  return battle.omens.flatMap(({ squad: id, hexes }) => {
    const squad = findSquad(battle, id);
    const { omen } = squad && isStanding(squad) ? unitDef(rules, squad.unit) : {};
    return squad && omen
      ? [{ squad, omen, hexes: hexes.flatMap((key) => battle.board[key]?.hex ?? []) }]
      : [];
  });
}

/** What it would cost whoever stays where they are, 0 for whoever is safe. The one who strikes is not hurt. */
export function omenHarm(rules: Rules, battle: BattleState, squad: Squad): number {
  const harms = omensOf(rules, battle).map(({ squad: by, omen, hexes }) =>
    by.id !== squad.id && hexes.some((hex) => hexKey(hex) === hexKey(squad.hex))
      ? burstDamageOf(rules, battle, squad, omen.attack)
      : 0,
  );
  return harms.reduce((sum, harm) => sum + harm, 0);
}

/** A turn is over: aims at the nearest enemy, the first of equals. In every `every`-th round, the first one included. */
export function takeAim(rules: Rules, battle: BattleState, id: SquadId): Step {
  const squad = findSquad(battle, id);
  const { omen } = squad && isStanding(squad) ? unitDef(rules, squad.unit) : {};
  if (!squad || !omen || (battle.round - 1) % omen.every !== 0) return { battle, events: [] };
  const away = ({ hex }: Squad) => distance(hex, squad.hex);
  const [target] = battle.squads
    .filter((other) => isStanding(other) && other.side !== squad.side && away(other) <= omen.reach)
    .toSorted((one, other) => away(one) - away(other));
  if (!target) return { battle, events: [] };
  const hexes = hexesAround(battle, target.hex, omen.radius).filter((hex) => {
    const field = battle.board[hexKey(hex)];
    return field && terrainDef(rules, field.terrain).moveCost !== null;
  });
  const aimed = { squad: id, hexes: hexes.map(hexKey) };
  return {
    battle: { ...battle, omens: [...without(battle, id), aimed] },
    events: [{ type: "omenSet", squad: id, hexes }],
  };
}

/** Its next turn is about to begin. What stands there breaks or goes off as by any blast. */
export function omenFalls(rules: Rules, before: BattleState, id: SquadId): Step {
  const omen = omensOf(rules, before).find(({ squad }) => squad.id === id);
  if (!omen) return { battle: before, events: [] };
  const { squad, hexes } = omen;
  const battle = { ...before, omens: without(before, id) };
  const damage = (other: Squad) =>
    other.id === id ? 0 : burstDamageOf(rules, before, other, omen.omen.attack);
  const struck = explode(rules, battle, squad, { hexes, damage }, evenLuck);
  return { battle: struck.battle, events: [{ type: "omenFell", squad: id, hexes }, ...struck.events] };
}

export const without = ({ omens }: Pick<BattleState, "omens">, id: SquadId): BattleState["omens"] =>
  omens.filter(({ squad }) => squad !== id);

/** For the display: the same from the events. */
export const announced = (battle: BattleState, squad: SquadId, hexes: readonly Hex[]): BattleState => ({
  ...battle,
  omens: [...without(battle, squad), { squad, hexes: hexes.map((hex): HexKey => hexKey(hex)) }],
});
