// What a hex of the battlefield, whoever stands on it and what lies there are like, as lines for the card.

import { isCaptain } from "../../core/battle/captain.ts";
import { captiveFor } from "../../core/battle/captive.ts";
import { type BattleState, findSquad, isStanding, type Squad } from "../../core/battle/state.ts";
import { isBearer, isEscorted } from "../../core/battle/task.ts";
import { type Hex, hexKey, sameHex } from "../../core/hex.ts";
import { obstacleDef, terrainDef } from "../../core/rules.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { GrantDef, StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";
import { MORE } from "../hudCard.ts";
import { grantText, groundAt } from "./groundText.ts";
import { fullName, type Names } from "./names.ts";
import { obstacleFacts } from "./obstacleText.ts";
import { skillTexts, squadFacts } from "./squadText.ts";

/** A story in which some squads have a name of their own. */
export type Told = StoryPack & Names;

export const lines = (texts: readonly string[]): HTMLElement =>
  el("ul", {}, ...texts.map((text) => el("li", {}, text)));

const facts = (list: readonly string[]): HTMLElement =>
  el("ul", { class: "facts" }, ...list.map((fact) => el("li", {}, fact)));

/** Values, what it can do, and what the marks on the board mean. */
export function squadInfo(story: Told, battle: BattleState, squad: Squad): Node[] {
  return [
    el("p", {}, el("strong", {}, fullName(story, squad))),
    ...(isCaptain(battle, squad) ? [el("p", {}, t("squad.captainInfo"))] : []),
    ...(isEscorted(battle, squad) ? [el("p", {}, t("squad.guestInfo"))] : []),
    ...(isBearer(battle, squad) ? [el("p", {}, t("squad.bearerInfo"))] : []),
    facts(squadFacts(story, squad, battle)),
    lines(skillTexts(story, squad.unit)),
    el("p", { class: `muted ${MORE}` }, t("squad.reach")),
  ];
}

function obstacleInfo(story: StoryPack, battle: BattleState, id: string, hex: Hex): Node[] {
  const side = findSquad(battle, battle.active)?.side ?? "attacker";
  const { captive } = obstacleDef(story, id);
  const crumbles = battle.crumbles[hexKey(hex)];
  return [
    el("p", {}, el("strong", {}, storyText(story.texts, `obstacle.${id}`))),
    facts(obstacleFacts(story, id, captive ? captiveFor(battle, side, captive) : null)),
    ...(crumbles?.obstacle === id ? paragraphs([t("field.crumbles", { round: crumbles.until })]) : []),
  ];
}

export const paragraphs = (texts: readonly string[]): HTMLElement[] => texts.map((text) => el("p", {}, text));

export function hexInfo(story: Told, battle: BattleState, hex: Hex): Node[] {
  const ground = groundAt(story, battle, hex);
  if (!ground) return [];
  const squad = battle.squads.find((candidate) => isStanding(candidate) && sameHex(candidate.hex, hex));
  const obstacle = battle.obstacles[hexKey(hex)];
  // Beside a squad the ground is a minor matter
  const minor = Boolean(squad || obstacle);
  return [
    ...(squad ? squadInfo(story, battle, squad) : []),
    ...(obstacle ? obstacleInfo(story, battle, obstacle, hex) : []),
    ...(minor ? paragraphs(ground.notes) : []),
    // The name first: what follows is about it. What it does counts for more than how high it lies
    ...(minor ? [] : [el("p", {}, el("strong", {}, ground.name)), ...paragraphs(ground.notes)]),
    minor
      ? el("div", { class: MORE }, el("p", {}, el("strong", {}, ground.name)), facts(ground.facts))
      : facts(ground.facts),
  ];
}

/** Neither a figure nor a thing on it. */
export const isBare = ({ squads, obstacles }: BattleState, hex: Hex): boolean =>
  !obstacles[hexKey(hex)] && !squads.some((one) => isStanding(one) && sameHex(one.hex, hex));

/** Where the squad would go. */
export function goalFacts(story: Told, battle: BattleState, hex: Hex | null): Node[] {
  const ground = hex && groundAt(story, battle, hex, true);
  return ground ? [facts([ground.name, ...ground.facts])] : [];
}

/** What sets that place apart. What happens to the squad there is part of the preview, but not what it has no use for just now. */
export function goalNotes(
  story: StoryPack,
  battle: BattleState,
  hex: Hex | null,
  { mends, grants }: { readonly mends: number; readonly grants: GrantDef | null },
): readonly string[] {
  const field = hex && battle.board[hexKey(hex)];
  if (!field) return [];
  const def = terrainDef(story, field.terrain);
  return [
    ...(def.grants && !grants ? [grantText(def.grants)] : []),
    ...(def.mends && mends === 0 ? [t("field.mends", { amount: def.mends.amount })] : []),
    ...(groundAt(story, battle, hex, true)?.notes ?? []),
  ];
}
