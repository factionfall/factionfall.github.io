// What a place asks for besides routing everybody, before the battle: whoever knows it brings the right ones.
import { HIGH_GROUND, HIGH_RANGE } from "../../core/battle/attack.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { StoryPack } from "../../story/types.ts";

/** What holds in every battle of a division, or in this one. */
export const lawText = ({ texts }: StoryPack, id: string): string =>
  t("law.now", { name: storyText(texts, `law.${id}`), info: storyText(texts, `law.${id}.info`) });

/** One line for each thing, none if the place is like any other. */
export function placeInfo(
  { boards = [], terrain, texts, obstacles = [] }: StoryPack,
  place: string,
): string[] {
  const board = boards.find(({ id }) => id === place);
  const leading = new Set(terrain.filter(({ leads }) => leads).map(({ id }) => id));
  const brittle = new Set(terrain.filter(({ gives }) => gives).map(({ id }) => id));
  const flowing = new Set(terrain.filter(({ flows }) => flows).map(({ id }) => id));
  const holding = new Set(obstacles.filter(({ captive }) => captive).map(({ id }) => id));
  const loaded = new Set(obstacles.filter(({ fires }) => fires).map(({ id }) => id));
  const sounding = new Set(obstacles.filter(({ booms }) => booms && !booms.pulls).map(({ id }) => id));
  const pulling = new Set(obstacles.filter(({ booms }) => booms?.pulls).map(({ id }) => id));
  const giving = new Set(terrain.filter(({ grants }) => grants).map(({ id }) => id));
  const ramming = new Set(obstacles.filter(({ rams }) => rams).map(({ id }) => id));
  const throwing = new Set(obstacles.filter(({ bounces }) => bounces).map(({ id }) => id));
  const toppling = new Set(obstacles.filter(({ topples }) => topples).map(({ id }) => id));
  const damming = new Set(obstacles.filter(({ holds }) => holds).map(({ id }) => id));
  const turning = new Set(obstacles.filter(({ spins }) => spins).map(({ id }) => id));
  const tossing = new Set(terrain.filter(({ tosses }) => tosses).map(({ id }) => id));
  const humming = new Set(obstacles.filter(({ swarms }) => swarms).map(({ id }) => id));
  const riding = new Set(obstacles.filter(({ rides }) => rides).map(({ id }) => id));
  const rallying = obstacles.find(
    ({ id, rallies }) => rallies && board?.features.some((one) => one.obstacle === id),
  );
  const soothing = obstacles.find(
    ({ id, soothes }) => soothes && board?.features.some((one) => one.obstacle === id),
  );
  const venom = obstacles.find(
    ({ id, blast }) => blast?.poison && board?.features.some((one) => one.obstacle === id),
  )?.blast?.poison;
  const shocking = obstacles.some(
    ({ id, blast }) => blast?.shocks && board?.features.some((one) => one.obstacle === id),
  );
  // Only where there is something to light it with
  const steaming =
    terrain.some(({ id, steams }) => steams && board?.features.some((one) => one.terrain === id)) &&
    obstacles.some(({ id, blast }) => blast?.burn && board?.features.some((one) => one.obstacle === id));
  const covering = obstacles.find(
    ({ id, blast }) => blast?.to && board?.features.some((one) => one.obstacle === id),
  );
  const oils = terrain.some(({ id, burns }) => burns && id === covering?.blast?.to);
  const fierce = terrain.find(
    (one) => one.fierce && board?.features.some(({ terrain: id }) => id === one.id),
  );
  const spreading = terrain.find(
    ({ id, spreads }) => spreads && board?.features.some((one) => one.terrain === id),
  );
  return [
    ...(board?.circle
      ? [t(board.circle.apart ? "ladder.circles" : "ladder.circle", { needed: board.circle.points })]
      : []),
    ...(board?.captains ? [t("ladder.captains", { shield: board.captains.shield })] : []),
    ...(board?.strikes ? [t("ladder.strikes", { harm: board.strikes.harm })] : []),
    ...(board?.rhythm
      ? [
          t(board.rhythm.swap.every((one) => flowing.has(one)) ? "ladder.tides" : "ladder.rhythm", {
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
    ...(board?.features.some((one) => one.obstacle && holding.has(one.obstacle))
      ? [t("ladder.captives")]
      : []),
    ...(board?.features.some((one) => one.obstacle && loaded.has(one.obstacle)) ? [t("ladder.engines")] : []),
    ...(board?.features.some((one) => one.obstacle && sounding.has(one.obstacle)) ? [t("ladder.booms")] : []),
    ...(board?.features.some((one) => one.obstacle && pulling.has(one.obstacle)) ? [t("ladder.pulls")] : []),
    ...(board?.features.some((one) => one.obstacle && ramming.has(one.obstacle)) ? [t("ladder.rams")] : []),
    ...(board?.features.some((one) => one.obstacle && throwing.has(one.obstacle))
      ? [t("ladder.bounces")]
      : []),
    ...(board?.features.some((one) => one.obstacle && toppling.has(one.obstacle))
      ? [t("ladder.topples")]
      : []),
    ...(board?.features.some((one) => one.obstacle && damming.has(one.obstacle)) ? [t("ladder.holds")] : []),
    ...(board?.features.some((one) => one.obstacle && turning.has(one.obstacle)) ? [t("ladder.spins")] : []),
    ...(board?.features.some((one) => one.obstacle && humming.has(one.obstacle)) ? [t("ladder.swarms")] : []),
    ...(board?.features.some((one) => one.terrain && tossing.has(one.terrain)) ? [t("ladder.tosses")] : []),
    ...(board?.features.some((one) => one.carries && riding.has(one.carries)) ? [t("ladder.rides")] : []),
    ...(board?.features.some((one) => one.terrain && giving.has(one.terrain)) ? [t("ladder.grants")] : []),
    ...(fierce?.fierce
      ? [
          t("ladder.fierce", {
            terrain: storyText(texts, `terrain.${fierce.id}`),
            percent: fierce.fierce,
          }),
        ]
      : []),
    ...(shocking ? [t("ladder.shocks")] : []),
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
    ...(board?.features.some(({ height }) => height)
      ? [t("ladder.hills", { percent: HIGH_GROUND, hexes: HIGH_RANGE })]
      : []),
    ...(board?.features.some((one) => one.terrain && brittle.has(one.terrain)) ? [t("ladder.brittle")] : []),
    ...(board?.features.some((one) => one.terrain && leading.has(one.terrain)) ? [t("ladder.gates")] : []),
    ...(board?.features.some((one) => one.terrain && flowing.has(one.terrain)) ? [t("ladder.currents")] : []),
  ];
}
