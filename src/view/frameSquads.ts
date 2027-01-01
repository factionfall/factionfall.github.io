// What a squad does and what happens to it, for one moment of a beat (see frame.ts).
import type { BattleEvent } from "../core/commands.ts";
import { IMPACT, isBite, isBlast } from "./beats.ts";
import { along, between, eased, lowered, shaken, startled, sunk } from "./spots.ts";
import { ARC, hexOf, type Stage } from "./stage.ts";

const FADE_FROM = 0.8;
const FLAG_UP = 0.3;

/** Leaves alone whatever belongs to frameGround.ts and frameThings.ts. */
export function showSquad(stage: Stage, event: BattleEvent): void {
  const {
    before,
    after,
    events,
    time,
    landed,
    since,
    ordered,
    squads,
    acts,
    area,
    bursts,
    placeOf,
    depthAt,
    centreOf,
    wayOf,
    suffer,
    cast,
    reach,
  } = stage;
  switch (event.type) {
    case "squadMoved":
    case "squadSlipped":
      squads.set(event.squad, { at: along(wayOf(event.squad, event.path), time), alpha: 1 });
      acts.set(event.squad, { clip: "move", time: time * (event.path.length - 1), towards: null });
      break;
    case "squadShoved":
      squads.set(event.target, {
        at: along(wayOf(event.target, event.path), 1 - (1 - time) ** 2),
        alpha: 1,
      });
      cast(event.squad, hexOf(before, event.target));
      acts.set(event.target, { clip: "hurt", time, towards: null });
      break;
    case "squadSank": {
      const [from, to] = [depthAt(before, event.squad), depthAt(after, event.squad)];
      const ground = placeOf(hexOf(before, event.squad));
      const at = lowered(ground, from + (to - from) * eased(time));
      // The mark of their side stays on top, and goes with them
      squads.set(event.squad, { at, alpha: 1, foot: event.lost && landed ? null : ground });
      acts.set(event.squad, { clip: "hurt", time: startled(time), towards: null });
      break;
    }
    case "squadRescued": {
      const [from, to] = [centreOf(event.target), placeOf(event.to)];
      const way = between(from, to, eased(time));
      squads.set(event.target, {
        at: { ...way, height: way.height + ARC * 4 * time * (1 - time) },
        alpha: 1,
      });
      acts.set(event.target, { clip: "hurt", time: startled(time), towards: null });
      acts.set(event.squad, { clip: "kick", time, towards: placeOf(event.from) });
      break;
    }
    case "squadScared":
      squads.set(event.target, { at: along(event.path.map(placeOf), time), alpha: 1 });
      cast(event.squad, hexOf(before, event.target));
      acts.set(event.target, { clip: "move", time: time * (event.path.length - 1), towards: null });
      break;
    case "squadTrained":
      acts.set(event.target, { clip: "win", time, towards: null });
      break;
    case "squadCarried":
      squads.set(event.squad, { at: along(event.path.map(placeOf), time), alpha: 1 });
      acts.set(event.squad, { clip: "hurt", time, towards: null });
      break;
    case "squadsSwapped": {
      // Both gone before either is seen again
      const there = time >= IMPACT;
      const alpha = there ? since : 1 - time / IMPACT;
      const { squad, target, from, to } = event;
      squads.set(squad, { at: placeOf(there ? to : from), alpha });
      squads.set(target, { at: placeOf(there ? from : to), alpha });
      area.push(from, to);
      break;
    }
    case "squadPassed": {
      // Gone at the one end before it is seen at the other
      const there = time >= IMPACT;
      const alpha = there ? since : 1 - time / IMPACT;
      squads.set(event.squad, { at: placeOf(there ? event.to : event.from), alpha });
      area.push(event.from, event.to);
      break;
    }
    case "areaStruck":
      reach(event.squad, event.target);
      area.push(...event.hexes);
      if (landed) bursts.push({ at: placeOf(event.target), part: since });
      break;
    case "squadsTurned":
      for (const id of event.squads) acts.set(id, { clip: "cast", time, towards: null });
      break;
    case "squadBounced": {
      const way = between(placeOf(event.from), placeOf(event.to), time);
      const at = { ...way, height: way.height + ARC * 4 * time * (1 - time) };
      squads.set(event.squad, { at, alpha: 1 });
      acts.set(event.squad, { clip: "hurt", time, towards: null });
      if (event.by) cast(event.by, event.from);
      break;
    }
    case "squadTossed": {
      const way = between(placeOf(event.from), placeOf(event.to), time);
      // Higher than whoever only bounces off something: this is what it is there for
      const at = { ...way, height: way.height + 1.5 * ARC * 4 * time * (1 - time) };
      squads.set(event.squad, { at, alpha: 1 });
      acts.set(event.squad, { clip: "hurt", time, towards: null });
      break;
    }
    case "squadHit":
      if (!ordered && !isBlast(events[0])) reach(event.squad, hexOf(before, event.target));
      suffer(event.target);
      if (landed) squads.set(event.target, { at: shaken(centreOf(event.target), time), alpha: 1 });
      break;
    case "squadFell":
    case "squadHarmed":
    case "squadCrashed":
    case "trapSprung":
    case "poisonHurt":
    case "swarmStung":
    case "sideRetreated":
      if (event.type === "squadFell" && event.deep) {
        squads.set(event.squad, { at: sunk(centreOf(event.squad), time), alpha: 1 });
        acts.set(event.squad, { clip: "hurt", time, towards: null });
        break;
      }
      if (event.type === "sideRetreated") {
        stage.flag = { side: event.side, part: Math.min(1, time / FLAG_UP) };
      }
      if (event.type === "squadCrashed" && event.by) cast(event.by, hexOf(before, event.squad));
      suffer(event.squad);
      if (landed) squads.set(event.squad, { at: shaken(centreOf(event.squad), time), alpha: 1 });
      break;
    case "squadHealed":
      // It is striking already
      if (isBite(events[0], event) || events[0]?.type === "bedUsed") break;
      area.push(hexOf(before, event.target));
      if (!ordered) cast(event.squad, hexOf(before, event.target));
      break;
    case "squadShielded":
    case "squadPoisoned":
    case "squadRoused":
    case "weaponImbued":
    case "squadWarded":
    case "squadRobbed":
    case "squadStunned":
      if (events[0]?.type === "bedUsed" || events[0]?.type === "potTasted") break;
      area.push(hexOf(before, event.target));
      if (events[0]?.type === "cakeThrown") {
        suffer(event.target);
        break;
      }
      if (!ordered) cast(event.squad, hexOf(before, event.target));
      break;
    case "squadSummoned": {
      const { id, hex } = event.summoned;
      area.push(hex);
      cast(event.squad, hex);
      if (landed) squads.set(id, { at: placeOf(hex), alpha: since });
      break;
    }
    case "squadFaded":
      squads.set(event.squad, { at: centreOf(event.squad), alpha: 1 - time });
      break;
    case "turnLost":
      suffer(event.squad);
      break;
    case "squadRouted": {
      // Already on its way down
      if (events.some((other) => (other.type === "squadFell" && other.deep) || other.type === "squadSank"))
        break;
      const at = squads.get(event.squad)?.at ?? centreOf(event.squad);
      const alpha = 1 - Math.max(0, time - FADE_FROM) / (1 - FADE_FROM);
      // Without health it would no longer be drawn: the entry keeps it on the board until it has faded
      squads.set(event.squad, { at, alpha });
      acts.set(event.squad, { clip: "fall", time: since, towards: null });
      break;
    }
  }
}
