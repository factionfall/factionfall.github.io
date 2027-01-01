// What a place asks for besides routing everybody, before the battle: whoever knows it brings the right ones.
import { HIGH_GROUND, HIGH_RANGE } from "../../core/battle/attack.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { ObstacleDef, StoryPack, TaskDef, TerrainDef } from "../../story/types.ts";
import { unitName } from "../battle/names.ts";

/** What somebody can do there with what stands around, one line for each. */
const THINGS = [
  ["ladder.captives", (one: ObstacleDef) => one.captive],
  ["ladder.engines", (one: ObstacleDef) => one.fires],
  ["ladder.booms", ({ booms }: ObstacleDef) => booms && !booms.pulls],
  ["ladder.pulls", (one: ObstacleDef) => one.booms?.pulls],
  ["ladder.rams", ({ rams, swells }: ObstacleDef) => rams && !swells],
  ["ladder.swells", (one: ObstacleDef) => one.swells],
  ["ladder.dozes", (one: ObstacleDef) => one.dozes],
  ["ladder.hurls", (one: ObstacleDef) => one.hurls],
  ["ladder.snaps", (one: ObstacleDef) => one.snaps],
  ["ladder.punches", (one: ObstacleDef) => one.punches],
  ["ladder.spares", (one: ObstacleDef) => one.spares],
  ["ladder.pelts", (one: ObstacleDef) => one.pelts],
  ["ladder.spills", (one: ObstacleDef) => one.spills],
  ["ladder.loops", (one: ObstacleDef) => one.loops],
  ["ladder.naps", (one: ObstacleDef) => one.naps],
  ["ladder.reels", (one: ObstacleDef) => one.reels],
  ["ladder.spices", (one: ObstacleDef) => one.spices],
  ["ladder.bounces", (one: ObstacleDef) => one.bounces],
  ["ladder.topples", (one: ObstacleDef) => one.topples],
  ["ladder.holds", (one: ObstacleDef) => one.holds],
  ["ladder.hangs", (one: ObstacleDef) => one.tethers],
  ["ladder.spins", (one: ObstacleDef) => one.spins],
  ["ladder.mirrors", (one: ObstacleDef) => one.mirrors],
  ["ladder.sands", (one: ObstacleDef) => one.sands],
  ["ladder.smokes", (one: ObstacleDef) => one.blast?.smokes],
  ["ladder.swaps", (one: ObstacleDef) => one.swaps],
  ["ladder.pricks", (one: ObstacleDef) => one.pricks],
  ["ladder.serves", (one: ObstacleDef) => one.serves],
  ["ladder.fuse", (one: ObstacleDef) => one.fuse],
  ["ladder.swarms", (one: ObstacleDef) => one.swarms],
  ["ladder.rides", (one: ObstacleDef) => one.rides],
] as const;

/** What holds in every battle of a division, or in this one. */
export const lawText = ({ texts }: StoryPack, id: string): string =>
  t("law.now", { name: storyText(texts, `law.${id}`), info: storyText(texts, `law.${id}.info`) });

/** One line for each thing, none if the place is like any other. */
export function placeInfo(
  { boards = [], terrain, texts, heroes, obstacles = [] }: StoryPack,
  place: string,
): string[] {
  const board = boards.find(({ id }) => id === place);
  const there = new Set(
    board?.features.flatMap((one) =>
      (one.stamp ?? [one]).flatMap(({ terrain: on, obstacle }) => [on, obstacle]),
    ),
  );
  for (const { carries } of board?.features ?? []) there.add(carries);
  const ground = (is: (def: TerrainDef) => unknown) => terrain.find((one) => there.has(one.id) && is(one));
  const thing = (is: (def: ObstacleDef) => unknown) => obstacles.find((one) => there.has(one.id) && is(one));
  const flowing = ({ id, flows }: TerrainDef) => flows && board?.rhythm?.swap.includes(id);
  const venom = thing(({ blast }) => blast?.poison)?.blast?.poison;
  // Only where there is something to light it with
  const steaming = ground(({ steams }) => steams) && thing(({ blast }) => blast?.burn);
  const covering = thing(({ blast }) => blast?.to);
  const oils = terrain.some(({ id, burns }) => burns && id === covering?.blast?.to);
  const fierce = ground((one) => one.fierce);
  const spreading = ground(({ spreads }) => spreads);
  const soothing = thing(({ soothes }) => soothes);
  const rallying = thing(({ rallies }) => rallies);
  return [
    ...(board?.circle
      ? [t(board.circle.apart ? "ladder.circles" : "ladder.circle", { needed: board.circle.points })]
      : []),
    ...(board?.task ? [taskText({ texts, heroes }, board.task)] : []),
    ...(board?.captains ? [t("ladder.captains", { shield: board.captains.shield })] : []),
    ...(board?.strikes ? [t("ladder.strikes", { harm: board.strikes.harm })] : []),
    ...(board?.rhythm
      ? [
          t(terrain.some(flowing) ? "ladder.tides" : "ladder.rhythm", {
            rounds: board.rhythm.every,
          }),
        ]
      : []),
    ...(spreading?.spreads
      ? [
          t("ladder.spreads", {
            terrain: storyText(texts, `terrain.${spreading.id}`),
            onto: storyText(texts, `terrain.${spreading.spreads.onto}`),
            rounds: spreading.spreads.every,
          }),
        ]
      : []),
    ...(board?.reserves ? [t("ladder.reserves", { round: board.reserves.from })] : []),
    ...(board?.mist ? [t("ladder.mist", { rounds: board.mist.every, hexes: board.mist.sight })] : []),
    ...(board?.wind ? [t("ladder.wind", { rounds: board.wind.every, hexes: board.wind.force })] : []),
    ...THINGS.flatMap(([key, is]) => (thing(is) ? [t(key)] : [])),
    ...(ground(({ tosses }) => tosses) ? [t("ladder.tosses")] : []),
    ...(ground(({ slips }) => slips) ? [t("ladder.slips")] : []),
    ...(ground(({ spouts }) => spouts) ? [t("ladder.spouts")] : []),
    ...(ground(({ sinks }) => sinks) ? [t("ladder.sinks")] : []),
    ...(ground(({ floats }) => floats) ? [t("ladder.floats")] : []),
    ...(ground(({ grants }) => grants) ? [t("ladder.grants")] : []),
    ...(fierce?.fierce
      ? [
          t("ladder.fierce", {
            terrain: storyText(texts, `terrain.${fierce.id}`),
            percent: fierce.fierce,
          }),
        ]
      : []),
    ...(thing(({ blast }) => blast?.shocks) ? [t("ladder.shocks")] : []),
    ...(steaming ? [t("ladder.steams")] : []),
    ...(covering?.blast?.to
      ? [
          t(oils ? "ladder.oils" : "ladder.covers", {
            obstacle: storyText(texts, `obstacle.${covering.id}`),
            terrain: storyText(texts, `terrain.${covering.blast.to}`),
          }),
        ]
      : []),
    ...(venom ? [t("ladder.poison", { ...venom })] : []),
    ...(soothing?.soothes ? [t("ladder.soothes", { amount: soothing.soothes })] : []),
    ...(rallying?.rallies ? [t("ladder.rallies", { percent: rallying.rallies })] : []),
    ...(board?.features.some(({ height, stamp }) => height || stamp?.some((one) => one.height))
      ? [t("ladder.hills", { percent: HIGH_GROUND, hexes: HIGH_RANGE })]
      : []),
    ...(ground(({ gives }) => gives) ? [t("ladder.brittle")] : []),
    ...(ground(({ leads }) => leads) ? [t("ladder.gates")] : []),
    ...(ground(({ flows }) => flows) ? [t("ladder.currents")] : []),
  ];
}

/** Whoever has a task in a ladder is not told which side they are: the player comes from the left. */
function taskText(story: Pick<StoryPack, "texts" | "heroes">, task: TaskDef): string {
  const own = task.side === "attacker";
  if (task.kind === "hold") return t(own ? "ladder.hold" : "ladder.holdTheirs", { rounds: task.rounds });
  if (task.kind === "raze") return t(own ? "ladder.raze" : "ladder.razeTheirs");
  if (task.kind === "fetch")
    return t(own ? "ladder.fetch" : "ladder.fetchTheirs", {
      obstacle: storyText(story.texts, `obstacle.${task.thing}`),
    });
  return t(own ? "ladder.escort" : "ladder.escortTheirs", { unit: unitName(story, task.unit) });
}
