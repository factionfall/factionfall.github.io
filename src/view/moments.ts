// What happens in a beat, and when and where: for the sounds (cues.ts) and for what flies through the air (view3d/).
// Like beats.ts it works out no rules.
import { type BattleState, findSquad, type SquadId } from "../core/battle/state.ts";
import type { BattleEvent } from "../core/commands.ts";
import { distance, type Hex, hexKey } from "../core/hex.ts";
import { kindOf } from "../core/rules.ts";
import type { EffectCue } from "../story/effect.ts";
import { goalHexes, spread } from "./after.ts";
import { type Beat, FALLS_FROM, IMPACT, isBite, isBlast } from "./beats.ts";
import { type Spot, spotOf } from "./hexLayout.ts";
import { along } from "./spots.ts";

export type Moment = {
  readonly cue: EffectCue;
  /** Whose it is, if the story knows a special one. */
  readonly unit: string | null;
  /** From 0 to 1, as the time of the beat. */
  readonly at: number;
  readonly spots: readonly Spot[];
  /** The other end of a blow or a shot: where it comes from, or for "shoot" where it goes. */
  readonly other: Spot | null;
};

/** A blow is heard coming. */
const SWING = 0.18;
/** After the blow, whoever is routed hits the ground. */
const GROUND = 0.6;
/** Places at which lightning is seen: enough for a pond, and few enough for a phone. */
const FLASHES = 7;
/** One barrel sets off the next: heard one after the other, although all is seen at once. */
export const CHAIN = 0.12;

const isOn = (hexes: readonly Hex[], hex: Hex) => hexes.some((one) => hexKey(one) === hexKey(hex));

/** `thing`: an obstacle that does it by itself. */
type Add = (
  cue: EffectCue,
  at: number,
  by: SquadId | null,
  where: Hex | Spot | null,
  other?: Hex,
  thing?: string,
) => void;

export function momentsOf({ events, before, after }: Beat): Moment[] {
  const moments: Moment[] = [];
  const spotAt = (hex: Hex) => spotOf(hex, before.board[hexKey(hex)]?.height ?? 0);
  const unitOf = (id: SquadId | null) => {
    const unit = id === null ? null : findSquad(before, id)?.unit;
    return unit ? kindOf(unit) : null;
  };
  const add: Add = (cue, at, by, where, other, thing) => {
    const unit = thing ?? unitOf(by);
    const spots = where ? ["q" in where ? spotAt(where) : where] : [];
    moments.push({ cue, at, unit, spots, other: other ? spotAt(other) : null });
  };
  const [lead] = events;
  // Everybody hit by a blast: the blast is what is heard
  const blast = isBlast(lead);
  // Into a chasm: nobody hears it land
  const gone = new Set(
    events.flatMap((event) =>
      (event.type === "squadFell" && event.deep) || event.type === "squadSank" ? event.squad : [],
    ),
  );
  for (const event of events) {
    if (blast && ["squadHit", "squadHarmed", "squadPoisoned"].includes(event.type)) continue;
    if (lead?.type === "orderGiven" && event.type === "squadHit") {
      add("strike", IMPACT, null, findSquad(before, event.target)?.hex ?? null);
      continue;
    }
    if (event.type === "squadRouted" && gone.has(event.squad)) continue;
    if (isBite(lead, event)) {
      // Not before the blow has landed
      add(
        "heal",
        IMPACT,
        null,
        lead?.type === "squadHit" ? (findSquad(before, lead.squad)?.hex ?? null) : null,
      );
      continue;
    }
    if (event.type === "wallRaised") {
      add("cast", 0, event.squad, findSquad(before, event.squad)?.hex ?? null);
      for (const hex of event.hexes) add("break", IMPACT, null, hex);
    } else if (event.type === "barrierRaised") {
      const spots = event.hexes.map(spotAt);
      const unit = unitOf(event.squad);
      moments.push({ cue: "barrier", at: IMPACT / 2, unit, spots, other: null });
    } else if (event.type === "squadMoved") {
      const steps = event.path.length - 1;
      const path = event.path.map(spotAt);
      // The foot comes down in the middle of the way to the next hex, and again on it
      for (let step = 0; step < steps * 2; step++) {
        const at = (step + 0.5) / (steps * 2);
        add("step", at, event.squad, along(path, at));
      }
    } else tell(before, after, event, add);
  }
  return moments;
}

function tell(before: BattleState, after: BattleState, event: BattleEvent, add: Add): void {
  const hexOf = (id: SquadId, battle = before) => findSquad(battle, id)?.hex ?? null;
  const shoot = (by: SquadId, goal: Hex | null) => {
    const from = hexOf(by);
    add("shoot", 0, by, from, goal ?? undefined);
    if (from) add("fly", 0, by, goal, from);
  };
  switch (event.type) {
    case "squadHit": {
      const { squad, target, damage } = event;
      const [from, to] = [hexOf(squad), hexOf(target)];
      const far = from && to && distance(from, to) > 1;
      if (far) shoot(squad, to);
      else add("swing", SWING, squad, from);
      if (damage === 0) add("block", IMPACT, target, to, from ?? undefined);
      else add(far ? "impact" : "strike", IMPACT, squad, to, from ?? undefined);
      return;
    }
    case "areaStruck":
      shoot(event.squad, event.target);
      add("burst", IMPACT, event.squad, event.target);
      return;
    case "obstacleBurst":
      if (event.shot && event.squad) shoot(event.squad, event.hex);
      add("burst", IMPACT, null, event.hex, undefined, event.obstacle);
      // It has gone further than its own blast, and that has to be seen
      if (event.shocks)
        for (const hex of spread(event.hexes, FLASHES))
          add("burst", IMPACT + CHAIN, null, hex, undefined, event.obstacle);
      return;
    case "obstacleToppled":
      add("push", 0, null, event.hex);
      for (const hex of event.hexes) add("break", IMPACT, null, hex);
      return;
    case "squadBounced":
      if (event.by) add("push", 0.05, event.by, event.from, hexOf(event.by) ?? undefined);
      add("block", 0.1, null, event.hex);
      add("push", 0.1, null, event.from);
      if (!event.lost) add("step", 0.95, null, event.to);
      return;
    case "squadTossed":
      add("block", 0, null, event.from);
      add("push", 0.05, null, event.from);
      if (!event.lost) add("step", 0.95, null, event.to);
      return;
    case "squadHurled":
      add("burst", 0, null, event.hex, undefined, event.obstacle);
      add("strike", IMPACT, null, event.to);
      return;
    case "plantSnapped":
      add("cast", IMPACT / 2, null, event.hex, undefined, event.obstacle);
      return;
    case "glovePunched":
      add("kick", 0, event.squad, event.hex);
      add("cast", 0.05, null, event.hex, undefined, event.obstacle);
      add("strike", IMPACT, null, event.to);
      return;
    case "cakeThrown":
      add("kick", 0, event.squad, event.hex);
      add("cast", IMPACT, null, event.to, undefined, event.obstacle);
      return;
    case "boomerangThrown":
      add("kick", 0, event.squad, event.hex);
      add("cast", 0.05, null, event.hex, undefined, event.obstacle);
      for (const { hex } of before.squads.filter(({ hex, health }) => health > 0 && isOn(event.hexes, hex)))
        add("strike", IMPACT, null, hex);
      add("block", 0.97, null, event.hex);
      return;
    case "hookCast":
      add("kick", 0, event.squad, event.hex);
      add("cast", 0.05, null, event.hex, undefined, event.obstacle);
      return;
    case "potTasted":
      add("cast", 0.1, null, event.hex, undefined, event.obstacle);
      return;
    case "bedUsed":
      add("cast", 0.1, null, event.hex, undefined, event.obstacle);
      return;
    case "tubSpilled":
      add("kick", 0, event.squad, event.hex);
      add("cast", IMPACT / 2, null, event.hexes[0] ?? event.hex, undefined, event.obstacle);
      for (const hex of event.hexes) add("block", IMPACT, null, hex);
      return;
    case "hitSpared":
      add("cast", IMPACT, null, event.hex, undefined, event.obstacle);
      return;
    case "obstacleRammed":
      add("push", 0, null, event.hex);
      add("strike", IMPACT, null, event.hex);
      return;
    case "engineFired": {
      const goal = event.hexes.at(-1) ?? event.hex;
      add("kick", 0, event.squad, event.hex);
      add("shoot", 0, null, event.hex, goal);
      add("fly", 0, null, goal, event.hex);
      // Where somebody is hit, not along the whole way
      for (const { hex } of before.squads.filter(({ hex, health }) => health > 0 && isOn(event.hexes, hex)))
        add("impact", IMPACT, null, hex, event.hex);
      return;
    }
    case "ringSpun":
      add("kick", 0, event.squad, event.hex);
      add("roll", 0.05, null, event.hex);
      for (const { from } of event.moves) add("step", 0.1, null, from);
      add("block", 0.9, null, event.hex);
      return;
    case "boomSounded":
      add("swing", 0, event.squad, event.hex);
      add("block", IMPACT, null, event.hex);
      add("push", IMPACT, null, event.hex);
      return;
    case "leverPulled":
      add("kick", 0, event.squad, event.hex);
      add("block", IMPACT, null, event.hex);
      return;
    case "waveCame":
    case "reservesCame":
      for (const { id, hex } of event.squads.slice(0, 3)) add("cast", IMPACT, id, hex);
      return;
    case "boonTaken":
      add("heal", 0, event.squad, hexOf(event.squad));
      for (const { id, hex } of event.changed) add("cast", IMPACT, id, hex);
      return;
    case "squadTrained":
      add("heal", 0, event.target, hexOf(event.target));
      return;
    case "orderGiven":
      add("cast", 0, event.squad, hexOf(event.squad));
      for (const id of event.ready) add("shield", IMPACT / 2, id, hexOf(id));
      return;
    case "lootTaken":
      add("kick", 0, event.squad, event.hex);
      add("heal", IMPACT / 2, null, event.hex);
      return;
    case "squadsTurned":
      for (const id of event.squads) add("cast", IMPACT / 2, id, hexOf(id));
      return;
    case "captiveFreed":
      add("kick", 0, event.squad, event.hex);
      add("break", IMPACT / 2, null, event.hex);
      add("cast", IMPACT, event.freed.id, event.hex);
      return;
    case "groundBroke":
      add("burst", IMPACT, event.squad, hexOf(event.squad));
      for (const hex of event.hexes) add("break", IMPACT + CHAIN, null, hex);
      return;
    case "wallCrumbled":
      for (const hex of spread(event.hexes, 3)) add("break", IMPACT, null, hex);
      return;
    case "burdenTaken":
      add("cast", IMPACT / 2, event.squad, event.hex);
      return;
    case "burdenLeft":
      add("block", IMPACT / 2, null, event.hex);
      return;
    case "obstacleStruck":
      add("swing", 0, event.squad, event.hex);
      add("block", IMPACT, null, event.hex);
      return;
    case "obstacleBroken":
      add("break", IMPACT + CHAIN, null, event.hex, undefined, event.obstacle);
      return;
    case "obstacleRolled":
      add("kick", 0, event.squad, event.path[0] ?? null);
      add("roll", 0.08, null, event.path[0] ?? null, undefined, event.obstacle);
      if (event.lost) add("drop", FALLS_FROM, null, event.path.at(-1) ?? null);
      return;
    case "squadShoved":
      add("push", 0.05, event.squad, event.path[0] ?? null, hexOf(event.squad) ?? undefined);
      return;
    case "squadScared":
      add("cast", 0, event.squad, hexOf(event.squad));
      add("push", IMPACT / 2, null, event.path[0] ?? null, hexOf(event.squad) ?? undefined);
      return;
    case "squadsSwapped":
      for (const hex of [event.from, event.to]) {
        add("cast", 0, null, hex, undefined, event.obstacle);
        add("shield", IMPACT, null, hex);
      }
      return;
    case "squadPassed":
      add("cast", 0, null, event.from);
      add("shield", IMPACT, null, event.to);
      return;
    case "squadFell":
      if (event.deep) add("drop", 0, event.squad, hexOf(event.squad));
      else add("strike", IMPACT, null, hexOf(event.squad));
      return;
    case "squadCarried":
      add("step", 0, null, event.path[0] ?? null);
      add("roll", 0.1, null, event.path[0] ?? null);
      return;
    case "squadCrashed":
      if (event.by) add("push", 0.05, event.by, hexOf(event.squad), hexOf(event.by) ?? undefined);
      add("block", IMPACT, null, event.hex);
      add("strike", IMPACT, null, hexOf(event.squad));
      return;
    case "squadHarmed":
    case "trapSprung":
      add("strike", IMPACT, null, hexOf(event.squad));
      return;
    case "squadRouted":
      add("rout", GROUND, event.squad, hexOf(event.squad, after));
      return;
    case "spellCast":
    case "terrainChanged":
    case "trapSet":
      add("cast", 0, event.squad, hexOf(event.squad));
      return;
    case "squadHealed":
      add("heal", IMPACT / 2, event.squad, hexOf(event.target));
      return;
    case "bridgeFell":
      for (const hex of event.hexes) add("break", IMPACT / 2, null, hex);
      return;
    case "groundGave":
      add("break", IMPACT, null, event.hex);
      return;
    case "ringClosed":
      // Three places are enough to hear and to see it
      for (const part of [0, 1, 2])
        add("break", IMPACT, null, event.hexes[Math.floor((event.hexes.length * part) / 3)] ?? null);
      return;
    case "floodCame":
    case "snowSlid":
      add("roll", 0, null, event.changed[0]?.hex ?? null);
      for (const { hex } of event.changed) add("push", IMPACT / 2, null, hex);
      return;
    case "groundTurned":
    case "groundGrew":
      for (const hex of spread(
        event.changed.map((one) => one.hex),
        3,
      ))
        add("block", IMPACT, null, hex);
      return;
    case "spoutsBlew":
      for (const hex of event.hexes)
        add("burst", 0, null, hex, undefined, before.board[hexKey(hex)]?.terrain);
      for (const { to } of event.moves) add("step", 0.95, null, to);
      return;
    case "raftsDrifted":
      for (const { from } of event.moves.slice(0, 2)) add("roll", 0, null, from);
      return;
    case "mistMoved":
    case "windBlew":
      for (const { hex } of before.squads.filter(({ health }) => health > 0).slice(0, 4))
        add("roll", 0, null, hex);
      return;
    case "omenSet":
      add("cast", 0, event.squad, hexOf(event.squad));
      return;
    case "omenFell":
    case "lightShone":
    case "mirrorTurned":
      add("cast", IMPACT / 2, null, event.hexes[0] ?? null);
      return;
    case "fuseLit":
    case "dollPricked":
    case "totemTurned":
    case "glassTurned":
      // It is the thing that is heard, not whoever has touched it
      add("cast", IMPACT / 2, null, event.hex, undefined, event.obstacle);
      return;
    case "sleeperStirred":
      add(event.hexes.length > 0 ? "burst" : "cast", IMPACT / 2, null, event.hex, undefined, event.obstacle);
      return;
    case "stonesFell":
      // One after the other, as they would come
      for (const [index, hex] of spread(event.hexes, 4).entries())
        add("burst", IMPACT + index * CHAIN, null, hex);
      return;
    case "pointWon":
      add("shield", IMPACT / 2, null, goalHexes(after)[0] ?? null);
      return;
    case "squadRoused":
    case "weaponImbued":
      add("cast", IMPACT / 2, event.squad, hexOf(event.target));
      return;
    case "squadRobbed":
      add("shield", IMPACT / 2, event.squad, hexOf(event.squad));
      return;
    case "squadWarded":
    case "squadShielded":
      add("shield", IMPACT / 2, event.squad, hexOf(event.target));
      return;
    case "squadPoisoned":
      add("poison", IMPACT / 2, event.squad, hexOf(event.target));
      return;
    case "squadSummoned":
      add("cast", 0, event.squad, hexOf(event.squad));
      add("cast", IMPACT, event.summoned.id, event.summoned.hex);
      return;
    case "hexesDarkened":
      add("cast", 0, event.squad, hexOf(event.squad));
      for (const hex of spread(event.hexes, 3)) add("cast", IMPACT, null, hex);
      return;
    case "squadFaded":
      add("cast", 0, null, hexOf(event.squad));
      return;
    case "squadStunned":
      add("strike", IMPACT, event.squad, hexOf(event.target), hexOf(event.squad) ?? undefined);
      return;
    case "squadSank":
      add(event.lost ? "drop" : "step", IMPACT / 2, event.lost ? null : event.squad, hexOf(event.squad));
      return;
    case "squadRescued":
      add("kick", 0, event.squad, hexOf(event.squad));
      add("push", 0.1, null, event.from);
      add("step", 0.95, null, event.to);
      return;
    case "swarmCame":
      add("fly", 0, null, event.from);
      add("sting", 0.1, null, hexOf(event.squad));
      return;
    case "swarmStung":
      add("sting", 0, null, hexOf(event.squad));
      return;
    case "poisonHurt":
      add("poison", IMPACT / 2, null, hexOf(event.squad));
      return;
    case "sideRetreated":
      add("retreat", 0, null, null);
      return;
    // Told above, or nothing of it is seen either
    case "squadMoved":
    case "barrierRaised":
    case "wallRaised":
    case "roundStarted":
    case "turnStarted":
    case "turnLost":
    case "barriersFell":
    case "fireSpread":
    case "firesOut":
    case "steamRose":
    case "darknessLifted":
    case "moraleFull":
    case "squadWaited":
    case "squadSurfaced":
    case "squadDefended":
    case "taskDone":
    case "battleEnded":
      return;
  }
}
