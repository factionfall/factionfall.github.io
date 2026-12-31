// What a hex of the battlefield is like, in words: its ground, and what lies on it or is about to happen there.

import { HIGH_GROUND, HIGH_RANGE } from "../../core/battle/attack.ts";
import { ringAt } from "../../core/battle/closing.ts";
import { circlesOf } from "../../core/battle/goal.ts";
import { omensOf } from "../../core/battle/omen.ts";
import { rallyAt, soothedAt } from "../../core/battle/rally.ts";
import { turnsIn } from "../../core/battle/rhythm.ts";
import { servedAt } from "../../core/battle/serve.ts";
import { growsHere } from "../../core/battle/spreading.ts";
import { type BattleState, isStanding, type Side } from "../../core/battle/state.ts";
import { strikesAt } from "../../core/battle/strikes.ts";
import { fallenAt } from "../../core/battle/summon.ts";
import { gustAt, gustHarm, isSheltered } from "../../core/battle/wind.ts";
import { type Hex, hexKey, neighbours } from "../../core/hex.ts";
import { kindOf, terrainDef, unitDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { GrantDef, StoryPack, TerrainDef } from "../../story/types.ts";
import { describeField } from "../fieldPanel.ts";
import { timesText } from "./squadText.ts";

export type Ground = {
  readonly name: string;
  /** A few words each, for everybody who stands or walks here. */
  readonly facts: readonly string[];
  /** Whole sentences: what sets this hex apart, most of them have none. */
  readonly notes: readonly string[];
};

/** What there is to fetch, in the same words before the move and at the place itself. */
export function grantText(grants: GrantDef): string {
  switch (grants.use) {
    case "shield":
      return t("field.grants.shield", { amount: grants.amount });
    case "rouse":
      return t("field.grants.rouse", { times: timesText(grants.percent) });
    case "ward":
      return t("field.grants.ward", { hits: grants.hits });
  }
}

/** What happens to whoever comes to rest on ground of this kind. */
const restingNotes = (
  story: StoryPack,
  { harm, mends, grants, gives, flows, sinks }: TerrainDef,
): string[] => [
  ...(harm ? [t("field.harm", { harm })] : []),
  ...(mends ? [t("field.mends", { amount: mends.amount })] : []),
  ...(grants ? [grantText(grants)] : []),
  ...(gives ? [t(terrainDef(story, gives).chasm ? "field.drops" : "field.gives")] : []),
  ...(flows ? [t("field.flows", { hexes: flows.distance })] : []),
  ...(sinks ? [t("field.sinks", { points: sinks })] : []),
];

const standingNotes = ({
  leads,
  fierce,
  slippery,
  guides,
  tosses,
  hangs,
  floats,
  spouts,
}: TerrainDef): string[] => [
  ...(leads ? [t("field.leads")] : []),
  ...(fierce ? [t("field.fierce", { percent: fierce })] : []),
  ...(slippery ? [t("field.slippery")] : []),
  ...(tosses ? [t("field.tosses", { hexes: tosses })] : []),
  ...(guides ? [t("field.guides")] : []),
  ...(hangs ? [t("field.hangs")] : []),
  ...(floats ? [t("field.floats", { hexes: floats.distance })] : []),
  ...(spouts ? [t(spouts.blows ? "field.spoutsNow" : "field.spouts")] : []),
];

const changingNotes = (
  { texts }: StoryPack,
  { spreads, burns, wet, melts, steams, fills, slips, spent }: TerrainDef,
): string[] => [
  ...(spreads
    ? [
        t("field.spreads", {
          rounds: spreads.every,
          terrain: storyText(texts, `terrain.${spreads.onto}`),
        }),
      ]
    : []),
  ...(burns ? [t("field.burns")] : []),
  ...(fills ? [t("field.fills", { terrain: storyText(texts, `terrain.${fills}`) })] : []),
  ...(slips
    ? [
        t("field.slips", {
          hexes: slips.distance,
          harm: slips.harm,
          terrain: storyText(texts, `terrain.${slips.buries}`),
        }),
      ]
    : []),
  ...(wet ? [t("field.wet")] : []),
  ...(steams ? [t("field.steams")] : []),
  ...(melts ? [t("field.melts")] : []),
  ...(spent ? [t("field.spent")] : []),
];

/** Everything about a kind of ground that holds in every battle. */
export function terrainFacts(story: StoryPack, def: TerrainDef): string[] {
  const { moveCost, cover, chasm } = def;
  return [
    ...(moveCost === null ? [] : [t("field.moveCost", { cost: moveCost })]),
    ...(cover ? [t("field.cover", { percent: cover })] : []),
    ...(chasm ? [t("field.chasm")] : moveCost === null ? [t("field.blocked")] : []),
    ...standingNotes(def),
    ...changingNotes(story, def),
    ...restingNotes(story, def),
  ];
}

/** Rounds ahead in which the edge is said to come: more would only be a number. */
const SOON = 3;

/** `going`: what would happen to the squad on its way there is told already, so only the rest. Null: no such hex. */
export function groundAt(story: StoryPack, battle: BattleState, hex: Hex, going = false): Ground | null {
  const key = hexKey(hex);
  const field = battle.board[key];
  if (!field) return null;
  const { name, facts } = describeField(story, field);
  const def = terrainDef(story, field.terrain);
  const { chasm, cover, moveCost } = def;
  const growth = growsHere(story, battle, hex);
  const nameOf = (side: Side) => storyText(story.texts, `faction.${battle.sides[side]}`);
  const barrier = battle.barriers[key];
  const fire = battle.fires[key];
  const trap = battle.traps[key];
  const shade = battle.shades[key];
  const landing = [
    ...(fire ? [t("field.fire", { harm: fire.harm, round: fire.until })] : []),
    ...restingNotes(story, def),
  ];
  const rally = battle.obstacles[key] ? 0 : rallyAt(story, battle, hex);
  const soothed = battle.obstacles[key] ? 0 : soothedAt(story, battle, hex);
  const others = [
    ...(barrier ? [t("field.barrier", { side: nameOf(barrier.side), round: barrier.until })] : []),
    ...(shade ? [t(def.steams ? "field.steam" : "field.dark", { round: shade.until })] : []),
    ...(trap ? [t("field.trap", { side: nameOf(trap.side), harm: trap.harm })] : []),
    ...(chasm ? [t("field.chasm")] : []),
    ...(battle.goal?.hexes.includes(key)
      ? [
          t(circlesOf(battle).length > 1 ? "field.circles" : "field.circle", {
            needed: battle.goal.needed,
          }),
        ]
      : []),
    ...(battle.task?.kind === "escort" && battle.task.to.includes(key)
      ? [t("field.arrival", { side: nameOf(battle.task.side) })]
      : []),
    ...(battle.task?.kind === "fetch" && battle.task.to.includes(key)
      ? [
          t("field.fetch", {
            side: nameOf(battle.task.side),
            obstacle: storyText(story.texts, `obstacle.${battle.task.thing}`),
          }),
        ]
      : []),
    ...(battle.task?.kind === "raze" && battle.task.at.includes(key)
      ? [t("field.raze", { side: nameOf(battle.task.side) })]
      : []),
    ...fallenNote(story, battle, hex),
    ...standingNotes(def),
    ...(field.height > 0 ? [t("field.high", { percent: HIGH_GROUND, hexes: HIGH_RANGE })] : []),
    ...(moveCost !== null && rally > 0 ? [t("field.rally", { percent: rally })] : []),
    ...(["attacker", "defender"] as const).flatMap((side) => {
      const percent = moveCost === null || battle.obstacles[key] ? 0 : servedAt(story, battle, hex, side);
      return percent > 0 ? [t("field.served", { side: nameOf(side), percent })] : [];
    }),
    ...(moveCost !== null && soothed > 0 ? [t("field.soothed", { amount: soothed })] : []),
    ...(moveCost !== null && besideChasm(story, battle, hex) ? [t("field.edge")] : []),
    ...(isStruck(battle, hex) && battle.strikes ? [t("field.strike", { harm: battle.strikes.harm })] : []),
    ...omensOf(story, battle)
      .filter(({ hexes }) => hexes.some((one) => hexKey(one) === key))
      .map(({ squad, omen }) =>
        t("field.omen", { squad: storyText(story.texts, `unit.${kindOf(squad.unit)}`), attack: omen.attack }),
      ),
    ...turningNote(story, battle, field.terrain),
    ...(growth
      ? [t("field.growth", { round: growth.round, terrain: storyText(story.texts, `terrain.${growth.to}`) })]
      : []),
    ...changingNotes(story, def),
    ...(moveCost === null ? [] : windNote(story, battle, hex)),
    ...closingNote(story, battle, hex),
  ];
  return {
    name,
    facts: [...facts, ...(cover ? [t("field.cover", { percent: cover })] : [])],
    notes: going ? others : [...others, ...landing],
  };
}

/** Whether a stone comes down here at the end of this round. */
export const isStruck = (battle: BattleState, hex: Hex): boolean =>
  strikesAt(battle, battle.round).some((one) => hexKey(one) === hexKey(hex));

const besideChasm = (story: StoryPack, { board }: BattleState, hex: Hex): boolean =>
  neighbours(hex).some((next) => {
    const field = board[hexKey(next)];
    return field !== undefined && terrainDef(story, field.terrain).chasm === true;
  });

/** Only if there is somebody who could raise them. */
function fallenNote(story: StoryPack, battle: BattleState, hex: Hex): string[] {
  const fallen = fallenAt(battle, hex);
  const raises = ({ unit }: { unit: string }) =>
    unitDef(story, unit).abilities?.some((ability) => ability.use === "summon" && ability.fallen);
  if (!fallen || !battle.squads.some((squad) => isStanding(squad) && raises(squad))) return [];
  return [t("field.fallen", { unit: storyText(story.texts, `unit.${kindOf(fallen.unit)}`) })];
}

/** What this ground will be next, and when. */
function turningNote(story: StoryPack, battle: BattleState, terrain: string): string[] {
  const rounds = turnsIn(battle);
  if (!battle.rhythm || rounds === null) return [];
  const [one, other] = battle.rhythm.swap;
  if (terrain !== one && terrain !== other) return [];
  // Both are the same water, and only the way is another one
  if ([one, other].every((id) => terrainDef(story, id).flows))
    return [t("field.tides", { round: battle.round + rounds })];
  const next = storyText(story.texts, `terrain.${terrain === one ? other : one}`);
  return [t("field.turns", { round: battle.round + rounds, terrain: next })];
}

/** Only while a gust is coming: which hexes are safe changes with each. */
function windNote(story: StoryPack, battle: BattleState, hex: Hex): string[] {
  const to = gustAt(battle, battle.round);
  if (to === null || battle.obstacles[hexKey(hex)]) return [];
  if (isSheltered(battle, hex, to)) return [t("field.sheltered")];
  return gustHarm(story, battle, hex, to) > 0 ? [t("field.gust")] : [];
}

function closingNote(story: StoryPack, battle: BattleState, hex: Hex): string[] {
  if (!battle.closing) return [];
  const terrain = storyText(story.texts, `terrain.${battle.closing.to}`);
  for (let round = battle.round + 1; round <= battle.round + SOON; round++) {
    const closes = ringAt(story, battle, round).some((one) => hexKey(one) === hexKey(hex));
    if (closes) return [t("field.closes", { round, terrain })];
  }
  return [];
}
