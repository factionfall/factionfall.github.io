// A free battle between two people who are not at the same device (GAME_DESIGN §4.8): one sets the terms, and each brings
// an army of their own. What the other one sends is read as strictly as if it came from a stranger.
import type { LadderDef } from "../story/types.ts";
import { battleOn } from "./ladderBattle.ts";
import { type Army, evenedOut, readArmy, sameRoles } from "./ladderCustom.ts";
import { freeLaws, placesFor, sizeOf, unitsOf } from "./ladderFree.ts";
import { ordersOf } from "./ladderOrders.ts";
import type { Rules } from "./rules.ts";
import type { FactionId, GameState } from "./state.ts";

export type Terms = {
  /** A map or a board. */
  readonly place: string;
  readonly size: string;
  /** Missing = none. */
  readonly law?: string;
  /** The weaker side gets trainings. Missing = nobody does: a game that began before there were any goes on as it was. */
  readonly even?: true;
};

export type Party = {
  readonly faction: FactionId;
  /** Only for the size `custom` of the ladder. */
  readonly army?: Army;
  /** Missing = the first of the faction. */
  readonly order?: string;
};

/** The first one comes from the left. */
export type Parties = readonly [Party, Party];

export function versusBattle(
  rules: Rules,
  def: LadderDef,
  { place, size, law, even }: Terms,
  parties: Parties,
  seed: number,
): GameState {
  const [one, two] = parties;
  // A battle tells its sides apart by their faction
  if (one.faction === two.faction) throw new Error("Both sides have the same faction");
  const side = ({ faction, army, order }: Party, prefix: string) => {
    const those = sizeOf(def, { size, ...(army && { army }) });
    if (!those) throw new Error(`"${def.id}" has no free battle "${size}"`);
    const squads = unitsOf(rules, def, faction, {
      ...those,
      squads: sameRoles(rules, def, faction, those.squads),
    });
    return { faction, order, squads: squads.map((unit, index) => ({ id: `${prefix}${index + 1}`, unit })) };
  };
  const slots = ({ army }: Party) => sizeOf(def, { size, ...(army && { army }) })?.squads ?? [];
  return battleOn(rules, {
    ...{ place, seed, fought: 0, closing: def.closing },
    trainings: even
      ? evenedOut(rules, def, [
          { faction: one.faction, army: slots(one) },
          { faction: two.faction, army: slots(two) },
        ])
      : null,
    laws: freeLaws(rules, def).filter(({ id }) => id === law),
    orders: def.orders ? 1 : 0,
    attacker: side(one, "a"),
    defender: side(two, "d"),
    controllers: { [one.faction]: "human", [two.faction]: "human" },
    difficulty: "normal",
  });
}

const fieldsOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

/** Null if anything in it is unknown here. */
export function readTerms(rules: Rules, def: LadderDef, value: unknown): Terms | null {
  const { place, size, law, even } = fieldsOf(value);
  const known = placesFor(rules, def, "human").find((id) => id === place);
  const sizes = [...(def.free ?? []), ...(def.custom ? [def.custom] : [])].map(({ id }) => id);
  const among = sizes.find((id) => id === size);
  if (known === undefined || among === undefined) return null;
  const fair = even === true ? ({ even } as const) : {};
  if (law === undefined) return { place: known, size: among, ...fair };
  const ruled = freeLaws(rules, def).find(({ id }) => id === law);
  return ruled ? { place: known, size: among, law: ruled.id, ...fair } : null;
}

/** Null if it is no army for these terms. */
export function readParty(rules: Rules, def: LadderDef, { size }: Terms, value: unknown): Party | null {
  const { faction: wished, army: stored, order: called } = fieldsOf(value);
  const faction = Object.keys(def.armies).find((id) => id === wished);
  if (faction === undefined) return null;
  const custom = size === def.custom?.id;
  const army = custom ? readArmy(rules, def, faction, stored) : null;
  const order = def.orders && ordersOf(rules, faction).find(({ id }) => id === called)?.id;
  if ((custom && !army) || (called !== undefined && order === undefined)) return null;
  return { faction, ...(army && { army }), ...(order !== undefined && { order }) };
}
