// Blasts that change the ground (GAME_DESIGN §6): a frost pot covers everything around it with ice, an oil keg with oil.
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { isAfloat, type Rules, terrainDef } from "../rules.ts";
import { withTerrain } from "./closing.ts";
import { ignite } from "./fire.ts";
import type { BattleState } from "./state.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };

/**
 * Only where somebody can stand and nothing stands in the way. Not a gate: the other one would lead nowhere. Not a bridge or a raft: nothing would be below it. Fire below it goes
 * out, and so the ground is there for as long as nothing else changes it. Only what burns itself does not put it out: it catches fire.
 */
export function coverGround(rules: Rules, before: BattleState, reached: readonly Hex[], to: string): Step {
  const hexes = reached.filter((hex) => {
    const field = before.board[hexKey(hex)];
    if (!field || field.terrain === to || before.obstacles[hexKey(hex)]) return false;
    const def = terrainDef(rules, field.terrain);
    return def.moveCost !== null && !def.leads && !isAfloat(def);
  });
  if (hexes.length === 0) return { battle: before, events: [] };
  const lit = hexes.filter((hex) => before.fires[hexKey(hex)]);
  const covered: BattleEvent = { type: "groundBurnt", hexes, to, covered: true };
  const { burns } = terrainDef(rules, to);
  if (burns) {
    const over = { ...before, board: withTerrain(before.board, hexes, to) };
    const after = ignite(rules, over, lit, burns);
    return { battle: after.battle, events: [covered, ...after.events] };
  }
  const out = new Set<string>(lit.map(hexKey));
  const fires = Object.fromEntries(Object.entries(before.fires).filter(([key]) => !out.has(key)));
  return {
    battle: { ...before, fires, board: withTerrain(before.board, hexes, to) },
    events: [...(lit.length > 0 ? [{ type: "firesOut" as const, hexes: lit }] : []), covered],
  };
}
