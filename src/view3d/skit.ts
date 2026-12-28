// What everybody in a scene does at a moment. Everything follows from the time alone, as in battle:
// a moment can be skipped, repeated or shown as a still picture. Knows no three.js.
import type { ActorDef, Side, SkitCue, SkitDef } from "../story/skit.ts";

export type Pose = { readonly clip: string; readonly time: number };
export type Role = {
  readonly seen: boolean;
  readonly x: number;
  readonly near: number;
  readonly high: number;
  readonly size: number;
  /** Radians, 0 = towards whoever watches, positive = to the right. */
  readonly heading: number;
  /** Radians over its own middle, and around itself. */
  readonly roll: number;
  readonly spin: number;
  /** Null: stands about. */
  readonly pose: Pose | null;
  readonly says: string | null;
};
/** How long each clip of the kit takes, in milliseconds. */
export type Lengths = (clip: string) => number;

export const WALK = "Walking_A";
/** Units for one round of the clip: more, and the feet slide. */
const STRIDES: Readonly<Record<string, number>> = { [WALK]: 2.1, Running_A: 3.4 };
/** Milliseconds for turning round, and for a sign without a time of its own. */
const TURN = 220;
const SIGN = 1300;
/** `front`: where whoever watches is. */
const headingOf = (side: Side, front: number): number =>
  side === "front"
    ? front
    : side === "back"
      ? front + Math.PI
      : side === "right"
        ? Math.PI / 2
        : -Math.PI / 2;

/** For ground that ends somewhere else than after `room` units: only the outer ways become longer or shorter. */
export function fitted<Skit extends SkitDef>(skit: Skit, room: number, edge: number): Skit {
  const inner = (room * 2) / 3;
  const fit = (x: number) => {
    const out = Math.max(0, Math.abs(x) - inner);
    return Math.sign(x) * (Math.abs(x) - out + (out * (edge - inner)) / (room - inner));
  };
  const cast = Object.entries(skit.cast).map(([who, actor]) => [who, { ...actor, at: fit(actor.at) }]);
  const cues = skit.cues.map((cue) => (cue.to === undefined ? cue : { ...cue, to: fit(cue.to) }));
  return { ...skit, cast: Object.fromEntries(cast), cues };
}

export function roleAt(
  { cast, cues }: Pick<SkitDef, "cast" | "cues">,
  who: string,
  now: number,
  lengthOf: Lengths,
  front = 0,
): Role {
  const actor = cast[who];
  if (!actor) throw new Error(`Nobody is called "${who}"`);
  const past = cues
    .filter((cue) => cue.who === who && cue.at <= now)
    // Whatever begins later has the last word
    .sort((a, b) => a.at - b.at);
  const track = (key: "near" | "high" | "size", start: number) => follow(past, key, start, now, soft);
  const { before = 0 } = actor;
  const x = follow(past, "to", actor.at, now, (part) => part) + before * Math.sin(front);
  return {
    seen: isSeen(actor, past),
    x,
    near: track("near", actor.near ?? 0) + before * Math.cos(front),
    high: Math.max(0, track("high", actor.high ?? 0)) + hopAt(past, now),
    size: track("size", actor.size ?? 1),
    heading: headingAt(actor, past, now, front),
    roll: turnsAt(past, "rolls", now),
    spin: turnsAt(past, "spins", now),
    pose: poseAt(actor, past, now, lengthOf),
    says: signAt(past, now),
  };
}

/** 0 to 1, how far along a cue is. Without a length it is over at once. */
function partOf({ at, lasts = 0 }: SkitCue, now: number): number {
  return lasts <= 0 ? 1 : Math.min(1, Math.max(0, (now - at) / lasts));
}
const soft = (part: number) => part * part * (3 - 2 * part);

/** A later cue starts from where the one before was interrupted. */
function follow(
  past: readonly SkitCue[],
  key: "to" | "near" | "high" | "size",
  start: number,
  now: number,
  ease: (part: number) => number,
): number {
  const mine = past.filter((cue) => cue[key] !== undefined);
  return mine.reduce((from, cue, index) => {
    const until = Math.min(now, mine[index + 1]?.at ?? now);
    return from + ((cue[key] ?? from) - from) * ease(partOf(cue, until));
  }, start);
}

function isSeen({ later }: ActorDef, past: readonly SkitCue[]): boolean {
  return past.reduce((seen, { enters, leaves }) => (enters ? true : leaves ? false : seen), !later);
}

function hopAt(past: readonly SkitCue[], now: number): number {
  return past.reduce((high, cue) => {
    const part = partOf({ ...cue, lasts: cue.lasts ?? 400 }, now);
    return cue.hop === undefined ? high : Math.max(high, 4 * cue.hop * part * (1 - part));
  }, 0);
}

function turnsAt(past: readonly SkitCue[], key: "spins" | "rolls", now: number): number {
  return past.reduce((sum, cue) => sum + (cue[key] ?? 0) * partOf(cue, now), 0) * 2 * Math.PI;
}

/** Whoever goes somewhere looks there, unless the cue wants it otherwise. */
function headingAt(actor: ActorDef, past: readonly SkitCue[], now: number, front: number): number {
  let x = actor.at;
  let goal = headingOf(actor.face ?? "front", front);
  let [from, since] = [goal, Number.NEGATIVE_INFINITY];
  const between = (at: number) => from + shorter(goal - from) * soft(Math.min(1, (at - since) / TURN));
  for (const cue of past) {
    const way = cue.to === undefined ? 0 : cue.to - x;
    x = cue.to ?? x;
    const side = cue.face ?? (way > 0 ? "right" : way < 0 ? "left" : null);
    if (side === null || (actor.unit === undefined && !actor.turns)) continue;
    [from, goal, since] = [between(cue.at), headingOf(side, front), cue.at];
  }
  return between(now);
}
function shorter(angle: number): number {
  return angle > Math.PI ? angle - 2 * Math.PI : angle < -Math.PI ? angle + 2 * Math.PI : angle;
}

function poseAt(actor: ActorDef, past: readonly SkitCue[], now: number, lengthOf: Lengths): Pose | null {
  const cue = past.findLast(({ clip, to }) => clip !== undefined || to !== undefined);
  if (!cue) return null;
  const { clip = WALK, part: [from, to] = [0, 1], rounds = 1, stays } = cue;
  if (cue.to !== undefined) {
    const lasts = cue.lasts ?? 0;
    const since = now - cue.at;
    if (since < lasts) {
      const start = follow(past.slice(0, past.indexOf(cue)), "to", actor.at, cue.at, (part) => part);
      const steps = (Math.abs(cue.to - start) * (since / lasts)) / (STRIDES[clip] ?? 0);
      if (Number.isFinite(steps)) return { clip, time: steps % 1 };
    } else if (STRIDES[clip] !== undefined) return null;
  }
  const length = (cue.to === undefined ? cue.lasts : undefined) ?? lengthOf(clip);
  const gone = (now - cue.at) / Math.max(1, length);
  if (gone >= rounds) return stays ? { clip, time: to } : null;
  return { clip, time: from + (to - from) * (gone % 1) };
}

function signAt(past: readonly SkitCue[], now: number): string | null {
  const cue = past.findLast(({ says }) => says !== undefined);
  return cue?.says && now - cue.at < (cue.lasts ?? SIGN) ? cue.says : null;
}

/** How much the ground trembles, 0 to 1. */
export function shakeAt({ cues }: SkitDef, now: number): number {
  return cues.reduce((most, { at, shakes = 0 }) => {
    const age = (now - at) / 380;
    return age < 0 || age >= 1 ? most : Math.max(most, shakes * (1 - age) ** 2);
  }, 0);
}

/** The next scene: none again before all others were seen. `luck`: from 0 to 1. */
export function nextSkit<Skit>(skits: readonly Skit[], seen: readonly Skit[], luck: number): Skit | null {
  const fresh = skits.filter((skit) => !seen.includes(skit));
  const others = fresh.length > 0 ? fresh : skits.filter((skit) => skit !== seen.at(-1));
  const from = others.length > 0 ? others : skits;
  return from[Math.min(from.length - 1, Math.floor(luck * from.length))] ?? null;
}

/** Whoever is tapped jumps with fright, and falls over if it happens again and again. */
export const FRIGHT = { jump: 700, fall: 2600 } as const;

/** Null: it is over. */
export function frightened(role: Role, age: number, falls: boolean, lengthOf: Lengths): Role | null {
  if (age >= (falls ? FRIGHT.fall : FRIGHT.jump)) return null;
  const front = { ...role, heading: role.heading * (1 - soft(Math.min(1, age / TURN))) };
  if (!falls) {
    const part = age / FRIGHT.jump;
    return {
      ...front,
      high: role.high + 3.6 * part * (1 - part),
      pose: { clip: "Cheer", time: 0.15 + 0.3 * part },
      says: "!",
    };
  }
  const [clip, length] = ["Death_A", lengthOf("Death_A")];
  const up = FRIGHT.fall - length;
  const time = age < up ? Math.min(1, age / length) : Math.max(0, 1 - (age - up) / length);
  return { ...front, pose: { clip, time }, says: "★ ★" };
}
