// What happens to the ground, and to everybody at once, for one moment of a beat (see frame.ts).
import { isStanding } from "../core/battle/state.ts";
import type { BattleEvent } from "../core/commands.ts";
import { sameHex } from "../core/hex.ts";
import { goalHexes, spread } from "./after.ts";
import { between, eased } from "./spots.ts";
import { ARC, hexOf, type Stage } from "./stage.ts";

/** So many stones are seen to burst: each costs the device a cloud of its own. */
const STONES = 4;

/** Leaves alone whatever belongs to frameSquads.ts and frameThings.ts. */
export function showGround(stage: Stage, event: BattleEvent): void {
  const { before, time, landed, since, squads, acts, area, bursts, placeOf, centreOf, cast } = stage;
  switch (event.type) {
    case "orderGiven": {
      // Everybody has heard it
      const own = before.squads.filter((squad) => squad.side === event.side && isStanding(squad));
      for (const { id } of own) acts.set(id, { clip: "win", time, towards: null });
      area.push(...event.ready.map((id) => hexOf(before, id)));
      break;
    }
    case "boonTaken":
      acts.set(event.squad, { clip: "win", time, towards: null });
      area.push(...event.changed.map(({ hex }) => hex));
      if (landed)
        for (const { id, hex } of event.changed)
          if (hexOf(before, id) !== hex) squads.set(id, { at: placeOf(hex), alpha: since });
      break;
    case "waveCame":
    case "reservesCame":
      area.push(...event.squads.map(({ hex }) => hex));
      if (landed) for (const { id, hex } of event.squads) squads.set(id, { at: placeOf(hex), alpha: since });
      break;
    case "bridgeFell":
      // Afterwards there is nothing left that could be marked
      if (!landed) area.push(...event.hexes);
      break;
    case "ringClosed":
      area.push(...event.hexes);
      break;
    case "omenSet":
      area.push(...event.hexes);
      acts.set(event.squad, { clip: "cast", time, towards: null });
      break;
    case "omenFell":
    case "stonesFell":
      area.push(...event.hexes);
      if (landed)
        for (const hex of spread(event.hexes, STONES)) bursts.push({ at: placeOf(hex), part: since });
      break;
    case "groundGave":
      area.push(event.hex);
      break;
    case "pointWon":
      area.push(...goalHexes(before));
      break;
    case "groundBroke":
      area.push(...event.hexes);
      acts.set(event.squad, { clip: "cast", time, towards: null });
      if (landed) bursts.push({ at: centreOf(event.squad), part: since });
      break;
    case "groundTurned":
    case "floodCame":
    case "snowSlid":
    case "groundGrew":
      area.push(...event.changed.map(({ hex }) => hex));
      break;
    case "lightShone":
      area.push(...event.hexes);
      break;
    case "raftsDrifted":
      stage.afloat = { moves: event.moves, landed };
      for (const { id, hex } of before.squads.filter(isStanding)) {
        const move = event.moves.find(({ from }) => sameHex(from, hex));
        if (move) squads.set(id, { at: between(placeOf(hex), placeOf(move.to), eased(time)), alpha: 1 });
      }
      break;
    case "spoutsBlew":
      area.push(...event.hexes);
      for (const { id, from, to } of event.moves) {
        const way = between(placeOf(from), placeOf(to), eased(time));
        squads.set(id, {
          at: { ...way, height: way.height + 1.5 * ARC * 4 * time * (1 - time) },
          alpha: 1,
        });
        acts.set(id, { clip: "hurt", time, towards: null });
      }
      break;
    case "spellCast":
      area.push(event.target);
      cast(event.squad, event.target);
      break;
    case "terrainChanged":
    case "trapSet":
      area.push(event.hex);
      cast(event.squad, event.hex);
      break;
    case "hexesDarkened": {
      area.push(...event.hexes);
      cast(event.squad, event.target);
      break;
    }
    case "barrierRaised":
    case "wallRaised":
      area.push(...event.hexes);
      // The first one is the target
      cast(event.squad, event.hexes[0] ?? hexOf(before, event.squad));
      break;
  }
}
