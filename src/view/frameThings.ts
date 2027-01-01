// What obstacles do and what is done with them, for one moment of a beat (see frame.ts).
import { hexesAround } from "../core/battle/explode.ts";
import type { BattleEvent } from "../core/commands.ts";
import type { Hex } from "../core/hex.ts";
import { FALLS_FROM, IMPACT, isBreath } from "./beats.ts";
import { along, between, eased, sunk } from "./spots.ts";
import { ARC, hexOf, type Stage } from "./stage.ts";

/** Leaves alone whatever belongs to frameSquads.ts and frameGround.ts. */
export function showThing(stage: Stage, event: BattleEvent): void {
  const { before, after, time, landed, since, squads, acts, area, bursts, placeOf, cast, reach } = stage;
  switch (event.type) {
    case "obstacleRolled": {
      const { obstacle, path, lost } = event;
      const [from, goal] = [path[0] as Hex, path.at(-1) as Hex];
      const part = lost ? Math.min(1, time / FALLS_FROM) : time;
      const at = along(path.map(placeOf), part);
      stage.rolling = {
        ...{ obstacle, from, goal, towards: placeOf(goal), part, steps: path.length - 1 },
        at: lost ? sunk(at, (time - FALLS_FROM) / (1 - FALLS_FROM)) : at,
      };
      acts.set(event.squad, { clip: "kick", time: Math.min(1, IMPACT + time), towards: placeOf(goal) });
      break;
    }
    case "sleeperStirred":
      area.push(event.hex, ...event.hexes);
      if (landed && isBreath(event)) bursts.push({ at: placeOf(event.hex), part: since });
      break;
    case "mirrorTurned":
      area.push(...event.hexes);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "dollPricked":
      area.push(event.hex, ...[hexOf(before, event.target)].flatMap((hex) => hex ?? []));
      acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
      break;
    case "glassTurned":
    case "totemTurned":
    case "fuseLit":
      area.push(event.hex);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "burdenLeft":
      area.push(event.hex);
      break;
    case "burdenTaken":
      area.push(event.hex);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "obstacleStruck":
      area.push(event.hex);
      acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
      break;
    case "leverPulled":
      area.push(...event.changed.map(({ hex }) => hex));
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "lootTaken":
      area.push(event.hex);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "captiveFreed":
      area.push(event.hex);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      if (landed) {
        squads.set(event.freed.id, { at: placeOf(event.hex), alpha: since });
        acts.set(event.freed.id, { clip: "win", time: since, towards: null });
      }
      break;
    case "engineFired": {
      area.push(...event.hexes);
      const [from, goal] = [placeOf(event.hex), placeOf(event.hexes.at(-1) ?? event.hex)];
      acts.set(event.squad, { clip: "kick", time, towards: from });
      if (!landed) stage.shot = between(from, goal, time / IMPACT);
      break;
    }
    case "glovePunched": {
      area.push(event.to);
      const from = placeOf(event.hex);
      acts.set(event.squad, { clip: "kick", time, towards: from });
      if (!landed) stage.shot = between(from, placeOf(event.to), time / IMPACT);
      break;
    }
    case "cakeThrown": {
      // In a high curve, and with the blow it is there
      const part = Math.min(1, time / IMPACT);
      const way = between(placeOf(event.hex), placeOf(event.to), part);
      acts.set(event.squad, { clip: "cast", time, towards: placeOf(event.hex) });
      if (!landed) stage.shot = { ...way, height: way.height + ARC * 4 * part * (1 - part) };
      break;
    }
    case "boomerangThrown": {
      area.push(...event.hexes);
      const from = placeOf(event.hex);
      acts.set(event.squad, { clip: "kick", time: Math.min(1, time * 2), towards: from });
      // Home again after the blow: that is what it is known for
      stage.shot = along([from, ...event.hexes.map(placeOf), from], time);
      break;
    }
    case "hookCast": {
      // Out it goes, and whoever is on it comes back with the next beat
      const from = placeOf(event.hex);
      area.push(event.to);
      acts.set(event.squad, { clip: "cast", time, towards: from });
      const way = between(from, placeOf(event.to), Math.min(1, time / IMPACT));
      stage.shot = {
        ...way,
        height: way.height + ARC * (1 - Math.min(1, time / IMPACT)) * Math.min(1, time / IMPACT),
      };
      break;
    }
    case "potTasted":
      area.push(event.hex);
      // One moment of silence, then it gets to them
      acts.set(
        event.squad,
        landed
          ? { clip: "hurt", time: since, towards: null }
          : { clip: "kick", time, towards: placeOf(event.hex) },
      );
      break;
    case "bedUsed":
      area.push(event.hex);
      // Flat on their back
      acts.set(event.squad, { clip: "fall", time, towards: null });
      break;
    case "tubSpilled": {
      const [next] = event.hexes;
      area.push(...event.hexes);
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      // Emptied it is gone, or it would lie on whoever stands there
      if (landed) break;
      const part = 0.6 * (time / IMPACT) ** 2;
      if (next) stage.falling = { obstacle: event.obstacle, foot: event.hex, towards: placeOf(next), part };
      break;
    }
    case "ringSpun":
      // The heavy thing begins to move first, and stops with a jolt
      for (const { id, from, to } of event.moves) {
        squads.set(id, { at: between(placeOf(from), placeOf(to), eased(time)), alpha: 1 });
        acts.set(id, { clip: id === event.squad ? "kick" : "hurt", time, towards: null });
      }
      if (!event.moves.some(({ id }) => id === event.squad))
        acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.hex) });
      break;
    case "boomSounded":
      area.push(...hexesAround(before, event.hex, event.radius));
      acts.set(event.squad, { clip: "strike", time, towards: placeOf(event.hex) });
      // A wave that runs outwards would say the opposite
      if (landed && !event.pulls) bursts.push({ at: placeOf(event.hex), part: since });
      break;
    case "obstacleRammed":
      area.push(event.hex);
      break;
    case "obstacleToppled": {
      const [next] = event.hexes;
      area.push(...event.hexes);
      // Slowly at first, and down with the blow
      const part = Math.min(1, time / IMPACT) ** 2;
      if (next) stage.falling = { obstacle: event.obstacle, foot: event.hex, towards: placeOf(next), part };
      break;
    }
    case "squadHurled": {
      // Down in the moment in which it hurts
      const part = Math.min(1, time / IMPACT);
      const way = between(placeOf(event.from), placeOf(event.to), part);
      const at = { ...way, height: way.height + 2 * ARC * 4 * part * (1 - part) };
      squads.set(event.squad, { at, alpha: 1 });
      acts.set(event.squad, { clip: "hurt", time: part, towards: null });
      area.push(...event.hexes);
      if (landed) bursts.push({ at: placeOf(event.to), part: since });
      break;
    }
    case "plantSnapped":
    case "hitSpared":
      area.push(event.hex);
      break;
    case "obstacleBurst":
      if (event.shot && event.squad) reach(event.squad, event.hex);
      area.push(...event.hexes);
      if (landed && !event.gentle) bursts.push({ at: placeOf(event.hex), part: since });
      break;
  }
}
