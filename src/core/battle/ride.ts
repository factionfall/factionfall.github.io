// Carts on rails (GAME_DESIGN §6): whoever stands beside one can push it instead of attacking. It follows the rails to their end and
// shoves everybody it meets before it, friend and foe, until somebody holds out or there is no room. It stays where it stops.
import type { ObstacleDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { DIRECTIONS, type Hex, hexKey, sameHex } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { moveAlong } from "./shove.ts";
import { type BattleState, findSquad, heightAt, isStanding, type Squad, type SquadId } from "./state.ts";
import { holdsOut } from "./wind.ts";

type Step = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
/** What a blow on this hex does to whoever or whatever is there. */
type Strike = (battle: BattleState, hex: Hex, way: Hex, attack: number) => Step;

/** Rails can run in a ring: so many hexes and it has come to rest. */
const LONGEST = 20;

export function ride(
  rules: Rules,
  before: BattleState,
  squad: Squad,
  { obstacle, hex, rides }: { obstacle: string; hex: Hex; rides: NonNullable<ObstacleDef["rides"]> },
  strike: Strike,
): Step | RuleError {
  let way: Hex = { q: hex.q - squad.hex.q, r: hex.r - squad.hex.r };
  let battle = before;
  let path: Hex[] = [hex];
  let gone = 0;
  const events: BattleEvent[] = [];
  const struck = new Set<SquadId>();
  /** What it has rolled since the last time that something happened. */
  const roll = () => {
    const [start, end] = [path[0] as Hex, path.at(-1) as Hex];
    if (path.length === 1) return;
    const { [hexKey(start)]: _, ...others } = battle.obstacles;
    battle = { ...battle, obstacles: { ...others, [hexKey(end)]: obstacle } };
    events.push({ type: "obstacleRolled", squad: squad.id, obstacle, path, lost: false });
    path = [end];
  };
  while (gone < LONGEST) {
    const at = path.at(-1) as Hex;
    const ahead = nextRail(rules, battle, at, way);
    if (!ahead) break;
    way = ahead;
    const next = { q: at.q + way.q, r: at.r + way.r };
    const target = battle.squads.find((one) => isStanding(one) && sameHex(one.hex, next));
    const isBlocked = battle.obstacles[hexKey(next)] !== undefined;
    // As with a boulder: what is to hit hard needs a run-up
    if (gone === 0 && (target || isBlocked)) return "tooClose";
    if (target || isBlocked) roll();
    if (isBlocked || (target && !struck.has(target.id))) {
      const hit = strike(battle, next, way, rides.attack + rides.gains * gone);
      if (hit.events.length > 0) {
        events.push({ type: "obstacleRammed", squad: squad.id, obstacle, hex: next });
        events.push(...hit.events);
        battle = hit.battle;
      }
      if (isBlocked) break;
    }
    if (target) {
      struck.add(target.id);
      const left = findSquad(battle, target.id);
      if (left && isStanding(left)) {
        const moved = holdsOut(rules, left)
          ? null
          : moveAlong(rules, battle, left, [{ q: next.q + way.q, r: next.r + way.r }], 1);
        if (!moved) break;
        if (moved.path.length > 1) events.push({ type: "squadCarried", squad: left.id, path: moved.path });
        events.push(...moved.events);
        battle = moved.battle;
      }
      // Somebody may still be there, or have come out of a gate
      if (battle.squads.some((one) => isStanding(one) && sameHex(one.hex, next))) break;
    }
    path = [...path, next];
    gone++;
  }
  roll();
  return gone === 0 ? "noRoom" : { battle, events };
}

/** The step to the next hex of the rails, seen from where it came. Null: they end here. */
function nextRail(rules: Rules, battle: BattleState, at: Hex, way: Hex): Hex | null {
  const straight = DIRECTIONS.findIndex((one) => sameHex(one, way));
  const steps = [straight, straight + 1, straight + 5].map((index) => DIRECTIONS[index % 6] as Hex);
  return steps.find(({ q, r }) => isRail(rules, battle, at, { q: at.q + q, r: at.r + r })) ?? null;
}

function isRail(rules: Rules, battle: BattleState, from: Hex, hex: Hex): boolean {
  const field = battle.board[hexKey(hex)];
  if (!field || !terrainDef(rules, field.terrain).guides) return false;
  return field.height <= heightAt(battle, from);
}
