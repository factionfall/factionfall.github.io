// Values of a squad and what its abilities and spells do, as short texts.

import { fervourOf } from "../../core/battle/fervour.ts";
import { forceOf } from "../../core/battle/force.ts";
import { woundsOf } from "../../core/battle/might.ts";
import { strikeRange } from "../../core/battle/reach.ts";
import { STUCK } from "../../core/battle/sink.ts";
import type { BattleState, Squad } from "../../core/battle/state.ts";
import { heroDef, itemOf, type Rules, spellDef, unitDef } from "../../core/rules.ts";
import { language, storyText, t } from "../../i18n/i18n.ts";
import type { AbilityDef, OrderDef, StoryPack, UnitAbilityDef, UpheavalDef } from "../../story/types.ts";

/** 100 percent more is twice as much, for everybody who does not like percent. */
export const timesText = (percent: number): string =>
  new Intl.NumberFormat(language(), { maximumFractionDigits: 2 }).format((100 + percent) / 100);

export function squadFacts(story: StoryPack, squad: Squad, battle: Pick<BattleState, "squads">): string[] {
  const { health, attack, armour, speed, range, initiative } = unitDef(story, squad.unit);
  const facts = [
    t(strikeRange(story, squad.unit) > 1 ? "squad.ranged" : "squad.melee"),
    t("squad.health", { health: squad.health, most: health }),
    t("squad.attack", { attack }),
    t("squad.armour", { armour }),
    t("squad.speed", { speed }),
    t("squad.range", { range }),
    t("squad.initiative", { initiative }),
  ];
  const item = itemOf(squad.unit);
  if (item) facts.push(t("squad.carries", { item: storyText(story.texts, `item.${item}`) }));
  if (squad.power > 0) facts.push(t("squad.power", { power: squad.power }));
  if (squad.shield > 0) facts.push(t("squad.shield", { shield: squad.shield }));
  if (squad.ward > 0) facts.push(t("squad.ward", { hits: squad.ward }));
  const wounds = woundsOf(story, squad);
  if (wounds) facts.push(t("squad.wounds", { change: changeText(wounds) }));
  const force = forceOf(story, squad);
  if (force > 0) facts.push(t("squad.force", { times: timesText(force) }));
  if (squad.weapon) facts.push(t(squad.weapon.harm > 0 ? "squad.ignited" : "squad.chilled", squad.weapon));
  const fervour = fervourOf(story, battle, squad);
  if (fervour > 0) facts.push(t("squad.fervourNow", { percent: fervour }));
  if (squad.poison) facts.push(t("squad.poison", squad.poison));
  if (squad.swarm > 0) facts.push(t("squad.chased", { damage: squad.swarm }));
  if (squad.sunk > 0) facts.push(t(squad.sunk >= STUCK ? "squad.stuck" : "squad.sinking"));
  if (squad.stun) facts.push(t(squad.stun === "coming" ? "squad.stunned" : "squad.awake"));
  if (squad.defending) facts.push(t("squad.defending"));
  return facts;
}

/** "+25%", or nothing if there is no change. */
export const changeText = (percent: number): string =>
  percent === 0 ? "" : `${percent > 0 ? "+" : "−"}${Math.abs(percent)}%`;

/** The same for somebody who is not in a battle. */
export function unitFacts(rules: Rules, unit: string): string[] {
  const { health, attack, armour, speed, range, initiative } = unitDef(rules, unit);
  return [
    t(strikeRange(rules, unit) > 1 ? "squad.ranged" : "squad.melee"),
    t("ladder.health", { health }),
    t("squad.attack", { attack }),
    t("squad.armour", { armour }),
    t("squad.speed", { speed }),
    t("squad.range", { range }),
    t("squad.initiative", { initiative }),
  ];
}

/** Everything a unit can do besides its normal attack, by name. */
export function skillTexts(story: StoryPack, unit: string): string[] {
  const {
    abilities = [],
    range,
    charge,
    steady,
    fury,
    drains,
    fervour,
    preys,
    snatches,
    firewalks,
    fireproof,
    upheaval,
    omen,
  } = unitDef(story, unit);
  return [
    ...abilities.map((ability) => `${t(`ability.${ability.use}`)}: ${abilityText(story, ability, range)}`),
    ...(charge ? [t("squad.charge", { turns: charge.turns, times: timesText(charge.percent) })] : []),
    ...(steady ? [t("squad.steady")] : []),
    ...(fury ? [t("squad.fury", { percent: fury })] : []),
    ...(drains ? [t("squad.drains", { percent: drains })] : []),
    ...(fervour ? [t("squad.fervour", { ...fervour })] : []),
    ...(preys ? [t("squad.preys", { percent: preys })] : []),
    ...(snatches ? [t("squad.snatches", { hexes: snatches })] : []),
    ...(firewalks ? [t("squad.firewalks")] : []),
    ...(fireproof ? [t("squad.fireproof")] : []),
    ...(upheaval ? [upheavalText(story, upheaval)] : []),
    ...(omen ? [t("squad.omen", { ...omen })] : []),
    ...(heroDef(story, unit)?.spells ?? []).map(
      (id) => `${storyText(story.texts, `spell.${id}`)}: ${abilityText(story, spellDef(story, id), range)}`,
    ),
  ];
}

function upheavalText(story: Pick<StoryPack, "texts">, { radius, to, burn }: UpheavalDef): string {
  if (burn) return t("squad.upheavalBurns", { radius, ...burn });
  return t("squad.upheaval", { radius, terrain: storyText(story.texts, `terrain.${to}`) });
}

/** `ownRange`: range of the normal attack, which counts if the ability has none of its own. */
export function abilityText(
  story: Pick<StoryPack, "texts" | "units">,
  ability: AbilityDef & Pick<UnitAbilityDef, "reload">,
  ownRange: number,
): string {
  const range = t("squad.range", { range: ability.range ?? ownRange });
  const pause = ability.reload ? ` ${t("squad.pause", { turns: ability.reload })}` : "";
  return `${effectText(story, ability)} ${range}.${pause}`;
}

function effectText(story: Pick<StoryPack, "texts" | "units">, ability: AbilityDef): string {
  const terrain = (id: string) => storyText(story.texts, `terrain.${id}`);
  switch (ability.use) {
    case "pull":
      return t("abilityInfo.pull", { distance: ability.distance });
    case "push":
      return t("abilityInfo.push", { distance: ability.distance });
    case "changeTerrain":
      return t("abilityInfo.changeTerrain", {
        from: ability.from.map(terrain).join(", "),
        to: terrain(ability.to),
      });
    case "shield":
      return t("abilityInfo.shield", { amount: ability.amount });
    case "heal":
      return t("abilityInfo.heal", { amount: ability.amount });
    case "poison":
      return t("abilityInfo.poison", { amount: ability.amount, turns: ability.turns });
    case "stun":
      return t("abilityInfo.stun");
    case "scare":
      return t("abilityInfo.scare", { distance: ability.distance });
    case "darken":
      return t("abilityInfo.darken", { radius: ability.radius, rounds: ability.rounds });
    case "summon": {
      const { health = 0, attack = 0 } = story.units.find(({ id }) => id === ability.unit) ?? {};
      return t(ability.fallen ? "abilityInfo.raiseFallen" : "abilityInfo.summon", {
        ...{ unit: storyText(story.texts, `unit.${ability.unit}`), health, attack },
      });
    }
    case "barrier":
      return t("abilityInfo.barrier", { hexes: 1 + 2 * ability.spread, rounds: ability.rounds });
    case "raise":
      return t("abilityInfo.raise", {
        obstacle: storyText(story.texts, `obstacle.${ability.obstacle}`),
        ...{ hexes: 1 + 2 * ability.spread, rounds: ability.rounds },
      });
    case "rouse":
      return t("abilityInfo.rouse", { times: timesText(ability.percent) });
    case "ignite":
      return t("abilityInfo.ignite", { attacks: ability.attacks, harm: ability.harm });
    case "chill":
      return t("abilityInfo.chill", { attacks: ability.attacks });
    case "ward":
      return t("abilityInfo.ward", { hits: ability.hits });
    case "trap":
      return t("abilityInfo.trap", { harm: ability.harm });
    case "blast": {
      const text = t("abilityInfo.blast", { attack: ability.attack, radius: ability.radius });
      return ability.burn ? `${text} ${t("abilityInfo.burn", { ...ability.burn })}` : text;
    }
  }
}

/** The order of a faction, without its name. */
export function orderText(order: OrderDef): string {
  switch (order.use) {
    case "shield":
      return t("order.shield", { amount: order.amount });
    case "heal":
      return t("order.heal", { amount: order.amount });
    case "reload":
      return t("order.reload");
    case "guard":
      return t("order.guard");
    case "repel":
      return t("order.repel", { hexes: order.distance });
    case "strike":
      return t("order.strike", { harm: order.harm });
    case "poison":
      return t("order.poison", { amount: order.amount, turns: order.turns });
    case "burn":
      return t("order.burn", { harm: order.harm });
  }
}
