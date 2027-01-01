// What the picture of one moment of a beat is put together on: frameSquads.ts, frameGround.ts and frameThings.ts each add their part.
import { type BattleState, findSquad, type SquadId } from "../core/battle/state.ts";
import { distance, type Hex, hexKey, sameHex } from "../core/hex.ts";
import { type Beat, IMPACT } from "./beats.ts";
import type { Act, Frame, Placed } from "./frame.ts";
import { type Spot, spotOf } from "./hexLayout.ts";
import { between, depthOf, lowered } from "./spots.ts";

/** How high somebody flies who is thrown back, in levels of the ground. */
export const ARC = 4;

export const hexOf = (battle: BattleState, id: SquadId): Hex => findSquad(battle, id)?.hex ?? { q: 0, r: 0 };

export type Stage = ReturnType<typeof stageOf>;

/** Empty: everybody is at rest. */
export function stageOf({ before, after, events }: Beat, time: number) {
  const landed = time >= IMPACT;
  const squads = new Map<SquadId, Placed>();
  const placeOf = (hex: Hex) => spotOf(hex, before.board[hexKey(hex)]?.height ?? 0);
  const depthAt = (battle: BattleState, id: SquadId) => depthOf(findSquad(battle, id));
  const centreOf = (id: SquadId) => lowered(placeOf(hexOf(before, id)), depthAt(before, id));
  /** From as deep as somebody is to as deep as they will be. */
  const wayOf = (id: SquadId, path: readonly Hex[]) =>
    path.map((hex, index) =>
      lowered(
        placeOf(hex),
        index === 0 ? depthAt(before, id) : index === path.length - 1 ? depthAt(after, id) : 0,
      ),
    );
  const acts = new Map<SquadId, Act>();
  const area: Hex[] = [];
  const bursts: { at: Spot; part: number }[] = [];

  /** From the blow to the end of the beat. */
  const since = Math.max(0, (time - IMPACT) / (1 - IMPACT));
  const suffer = (id: SquadId) => {
    if (landed) acts.set(id, { clip: "hurt", time: since, towards: null });
  };
  /** Looks at what it is doing something to, unless that is one of its own. */
  const cast = (id: SquadId, goal: Hex) => {
    const own = findSquad(before, id);
    const foe = before.squads.some(
      ({ side, hex, health }) => health > 0 && side !== own?.side && sameHex(hex, goal),
    );
    acts.set(id, { clip: "cast", time, towards: foe ? placeOf(goal) : null });
  };

  /** Next to each other they lunge, from afar something flies. */
  const reach = (id: SquadId, goal: Hex) => {
    const from = findSquad(before, id);
    if (!from) return;
    const [start, end] = [placeOf(from.hex), placeOf(goal)];
    const far = distance(from.hex, goal) > 1;
    acts.set(id, { clip: far ? "shoot" : "strike", time, towards: end });
    if (far) {
      if (!landed) stage.shot = between(start, end, time / IMPACT);
      return;
    }
    const out = landed ? (1 - time) / (1 - IMPACT) : time / IMPACT;
    squads.set(id, { at: between(start, end, 0.25 * out), alpha: 1 });
  };

  const ordered = ["orderGiven", "waveCame", "boonTaken"].includes(events[0]?.type ?? "");
  const moving: Pick<Frame, "shot" | "rolling" | "falling" | "afloat" | "flag"> = {
    ...{ shot: null, rolling: null, falling: null, afloat: null, flag: null },
  };
  const stage = {
    ...{ before, after, events, time, landed, since, ordered, squads, acts, area, bursts },
    ...{ placeOf, depthAt, centreOf, wayOf, suffer, cast, reach },
    ...(moving as { -readonly [Key in keyof typeof moving]: (typeof moving)[Key] }),
  };
  return stage;
}
