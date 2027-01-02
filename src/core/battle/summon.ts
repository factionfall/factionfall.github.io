// Bringing others onto the board (GAME_DESIGN §6). Two kinds of the same: one of the fallen gets up where it fell, each of them only
// once, or somebody new comes, one at a time, and goes again with whoever has called.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { type Hex, hexKey, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, unitDef } from "../rules.ts";
import {
  type BattleState,
  changeSquad,
  findSquad,
  isBarred,
  isStanding,
  type Squad,
  squadOf,
} from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/** Whoever has fallen here last and can still be raised. Those who were brought here cannot. */
export function fallenAt({ squads }: Pick<BattleState, "squads">, hex: Hex): Squad | undefined {
  const raised = new Set(squads.map(({ origin }) => origin?.of));
  return squads.findLast(
    (one) => !isStanding(one) && !one.origin && sameHex(one.hex, hex) && !raised.has(one.id),
  );
}

/** Where one of the fallen could get up now, as long as there is somebody who could raise them. */
export function graves(rules: Rules, battle: BattleState): Hex[] {
  const raises = ({ unit }: Squad) =>
    unitDef(rules, unit).abilities?.some((ability) => ability.use === "summon" && ability.fallen);
  const standing = battle.squads.filter(isStanding);
  if (!standing.some(raises)) return [];
  const taken = new Set(standing.map(({ hex }) => hexKey(hex)));
  const places = new Map(battle.squads.map(({ hex }) => [hexKey(hex), hex]));
  return [...places].flatMap(([key, hex]) => (!taken.has(key) && fallenAt(battle, hex) ? [hex] : []));
}

export function summon(
  rules: Rules,
  battle: BattleState,
  { id: by, side }: Squad,
  { unit, fallen }: Extract<AbilityDef, { use: "summon" }>,
  target: Hex,
): Step | RuleError {
  const key = hexKey(target);
  const field = battle.board[key];
  if (!field) return "noTarget";
  if (battle.squads.some((other) => isStanding(other) && sameHex(other.hex, target))) return "occupied";
  const body = fallen ? fallenAt(battle, target) : undefined;
  if (fallen && !body) return "noFallen";
  const called = battle.squads.filter(({ origin }) => origin?.by === by && origin.of === null);
  if (!fallen && called.some(isStanding)) return "alreadyCalled";
  if (battle.obstacles[key] || battle.traps[key] || isBarred(battle, side, key)) return "noEffect";
  if (moveCostOf(rules, unit, field.terrain) === null) return "noEffect";
  const placed = squadOf(rules, side, {
    ...{ id: body ? `raised ${body.id}` : `called ${called.length + 1} ${by}`, unit, hex: field.hex },
  });
  const event = {
    type: "squadSummoned",
    squad: by,
    // Not before the next round, like everybody who has just come
    summoned: { ...placed, acted: true, origin: { by, of: body?.id ?? null } },
  } as const;
  return { battle: withSummoned(battle, event), events: [event] };
}

/** Also for the display, which knows only the event. */
export const withSummoned = (
  battle: BattleState,
  { summoned }: { readonly summoned: Squad },
): BattleState => ({ ...battle, squads: [...battle.squads, summoned] });

/** Those whose caller has fallen go as well. */
export function fadeCalled(before: BattleState): Step {
  let battle = before;
  const events: BattleEvent[] = [];
  for (const { id, origin, health } of before.squads) {
    if (health === 0 || !origin || origin.of !== null) continue;
    const caller = findSquad(before, origin.by);
    if (caller && isStanding(caller)) continue;
    battle = faded(battle, id);
    events.push({ type: "squadFaded", squad: id });
  }
  return { battle, events };
}

export const faded = (battle: BattleState, id: string): BattleState =>
  changeSquad(battle, id, { health: 0, shield: 0 });
