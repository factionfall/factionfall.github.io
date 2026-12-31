// How strong an army is, and what makes two of them equal (GAME_DESIGN §6): the enemies of a ladder train until they are a match for
// the army of the player, and between two people the weaker side gets trainings to hand out.
import type { LadderDef } from "../story/types.ts";
import type { LadderState } from "./ladder.ts";
import { foeGrowths, shieldOf } from "./ladderLevels.ts";
import { type Rules, skilled, trained, unitDef } from "./rules.ts";

/** A squad as it goes into battle. */
export type Fighter = { readonly unit: string; readonly shield?: number };

/**
 * Percent that a blow is worth more: for each hex that it reaches beyond the next one, up to so many, and of what somebody
 * gathers. And percent of health for each merging, for all the things such a one can do. Fitted to 156 battles of the leagues,
 * AI against AI, on 2026-12-31: with it 82 % of them went as expected, and equal armies won about as often as each other.
 */
const [REACH, FAR, GATHERED, TIER] = [35, 4, 50, 20];

/**
 * How strong `own` is against `foe`: all blows together times everything that has to be struck down, each as far as armour lets
 * it through. The root of it, so that twice as many of the same are twice as strong. Only good for comparing these two.
 */
export function strengthOf(rules: Rules, own: readonly Fighter[], foe: readonly Fighter[]): number {
  const mean = (of: "attack" | "armour") =>
    foe.reduce((sum, { unit }) => sum + unitDef(rules, unit)[of], 0) / Math.max(1, foe.length);
  const [attack, armour] = [Math.round(mean("attack")), Math.round(mean("armour"))];
  let [blows, body] = [0, 0];
  for (const { unit, shield = 0 } of own) {
    const def = unitDef(rules, unit);
    const more =
      REACH * Math.min(FAR, def.range - 1) + Math.floor(((def.charge?.percent ?? 0) * GATHERED) / 100);
    blows += Math.max(1, def.attack - armour) * (100 + more);
    const tough = Math.floor(((def.health + shield) * attack * 10) / Math.max(1, attack - def.armour));
    body += tough * (100 + TIER * (def.tier ?? 0));
  }
  // Exact for whole numbers, so every computer gets the same
  return Math.floor(Math.sqrt(blows) * Math.sqrt(body));
}

/** What the enemies are to be in percent of the player's strength, after what has come out of the battles before. */
const wantedOf = ({ balance }: LadderDef, { form = 0 }: Pick<LadderState, "form">): number =>
  (balance?.percent ?? 100) + form;

/** Whether the next battle is one in which the enemies adapt. */
export const adapts = (
  { balance }: LadderDef,
  { won, division = 0 }: Pick<LadderState, "won" | "division">,
): boolean => balance !== undefined && (division > 0 || won + 1 >= balance.from);

/** Whether these enemies are strong enough for the army, or stronger. */
export const isMatch = (
  rules: Rules,
  def: LadderDef,
  state: Pick<LadderState, "form">,
  own: readonly Fighter[],
  foes: readonly Fighter[],
): boolean => strengthOf(rules, foes, own) * 100 >= strengthOf(rules, own, foes) * wantedOf(def, state);

/** Enemies who have trained that much. */
export const atLevel = (
  rules: Rules,
  def: LadderDef,
  foes: readonly string[],
  level: number,
): readonly Required<Fighter>[] => {
  const growths = foeGrowths(rules, def, level);
  return foes.map((unit) => ({ unit: skilled(unit, growths), shield: shieldOf(def, level) }));
};

/** After a victory the enemies come stronger, after a defeat weaker: so it stays hard for everybody, however well they play. */
export function formAfter(
  { balance }: LadderDef,
  { form = 0 }: Pick<LadderState, "form">,
  won: boolean,
): Pick<LadderState, "form"> {
  if (!balance) return {};
  const { victory, defeat, least, highest } = balance;
  const next = won ? Math.min(highest, form + victory) : Math.max(least, form - defeat);
  return next === 0 ? {} : { form: next };
}

/** From storage. */
export function readForm({ balance }: LadderDef, stored: unknown): Pick<LadderState, "form"> {
  if (!balance || !Number.isSafeInteger(stored) || stored === 0) return {};
  return { form: Math.min(balance.highest, Math.max(balance.least, Number(stored))) };
}

/** Trainings that make `weak` a match for `strong`, handed out in turn. As many as it can take if that is not enough. */
export function trainingsFor(
  rules: Rules,
  def: LadderDef,
  weak: readonly string[],
  strong: readonly string[],
): number {
  const all = (rules.growths ?? []).map(({ id }) => id);
  const { each = 0, times = 1 } = def.balance ?? {};
  const most = all.length > 0 ? weak.length * each : 0;
  const foe = strong.map((unit) => ({ unit }));
  let army = weak.map((unit) => ({ unit }));
  for (let count = 0; count < most; count++) {
    if (strengthOf(rules, army, foe) >= strengthOf(rules, foe, army)) return count;
    const [turn, who] = [Math.floor(count / army.length), count % army.length];
    const growth = all[(turn + who) % all.length] ?? "";
    army = army.map((one, index) => (index === who ? { unit: trained(one.unit, growth, times) } : one));
  }
  return most;
}
