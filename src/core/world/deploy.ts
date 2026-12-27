// Where the squads of an army stand when a battle begins (GAME_DESIGN §6): fighters in front, shooters and healers
// behind them, as close to the middle as the ground allows. Nobody is asked, so it has to be right. The attacker comes from the left.
import type { Placement, Side } from "../battle/state.ts";
import { groundCost } from "../ground.ts";
import { type Hex, type HexKey, hexKey, neighbours, reachable } from "../hex.ts";
import type { Field, FieldMap } from "../map.ts";
import { moveCostOf, type Rules, unitDef } from "../rules.ts";
import type { ArmySquad } from "./state.ts";

type Deployed = Pick<ArmySquad, "id" | "unit" | "health">;

/** Columns at the edge where a side can stand. */
export const ZONE = 3;
/** What a neighbour counts, in rows away from the middle. */
const CROWD = 2;

const columnOf = ({ q, r }: Hex) => q + Math.floor(r / 2);

/** Throws if there is no room: a map this small is a mistake of the story. */
export function deploy(rules: Rules, board: FieldMap, side: Side, army: readonly Deployed[]): Placement[] {
  const fields = [...board.values()];
  const wide = Math.max(...fields.map(({ hex }) => columnOf(hex))) + 1;
  const middle = Math.max(...fields.map(({ hex }) => hex.r)) / 2;
  const zone = Math.min(ZONE, Math.floor(wide / 2));
  /** 0 = at the own edge. */
  const depthOf = ({ hex }: Field) => (side === "attacker" ? columnOf(hex) : wide - 1 - columnOf(hex));
  const own = fields.filter((field) => depthOf(field) < zone);
  const behind = ({ unit }: Deployed) => staysBehind(rules, unit);
  const taken = new Set<HexKey>();
  /** The fighter who stands furthest back. */
  let line = zone;

  const place = (squad: Deployed): Placement => {
    const back = behind(squad);
    const depth = back ? Math.max(0, Math.min(line, zone - 1) - 1) : zone - 1;
    // Room between them: a blast should not find everyone at once
    const crowd = (hex: Hex) => neighbours(hex).filter((other) => taken.has(hexKey(other))).length * CROWD;
    const far = (field: Field) =>
      Math.abs(depthOf(field) - depth) * 2 + Math.abs(field.hex.r - middle) + crowd(field.hex);
    const free = own
      .filter(
        ({ hex, terrain }) => !taken.has(hexKey(hex)) && moveCostOf(rules, squad.unit, terrain) !== null,
      )
      .sort((a, b) => far(a) - far(b) || a.hex.r - b.hex.r || a.hex.q - b.hex.q);
    // The first and the last column belong to one kind each, as long as there is room
    const fits = (field: Field) => (back ? depthOf(field) <= depth : depthOf(field) > 0 || zone < 2);
    // Nobody should watch a battle from a rock that has no way down
    const open = ({ hex }: Field) => leadsAcross(rules, board, squad.unit, hex, wide);
    // Looking for a way takes long, so it comes last and only for as many as needed
    const field = free.find((one) => fits(one) && open(one)) ?? free.find(open) ?? free.find(fits) ?? free[0];
    if (!field) throw new Error(`No room for ${squad.unit}`);
    if (!back) line = Math.min(line, depthOf(field));
    taken.add(hexKey(field.hex));
    return { id: squad.id, unit: squad.unit, health: squad.health, hex: field.hex };
  };
  // Those in front choose first. The order of the army stays, because it decides who acts first among equals
  const placed = new Map(
    [...army].sort((a, b) => Number(behind(a)) - Number(behind(b))).map((squad) => [squad.id, place(squad)]),
  );
  return army.flatMap(({ id }) => placed.get(id) ?? []);
}

/** Whoever shoots, and whoever heals others. */
function staysBehind(rules: Rules, unit: string): boolean {
  const { range, abilities = [] } = unitDef(rules, unit);
  return range > 1 || abilities.some((ability) => ability.use === "heal" && (ability.range ?? range) > 0);
}

function leadsAcross(rules: Rules, board: FieldMap, unit: string, from: Hex, wide: number): boolean {
  const reached = reachable(from, Number.MAX_SAFE_INTEGER, (at, to) => {
    const field = board.get(hexKey(to));
    return field ? groundCost(rules, unit, board.get(hexKey(at)), field) : null;
  });
  const columns = [...reached.values()].map(({ hex }) => columnOf(hex));
  return Math.min(...columns) < wide / 2 - 1 && Math.max(...columns) > wide / 2;
}
