// Catalogue of abilities (ARCHITECTURE §7.2, GAME_DESIGN §6). Stories choose from it and set the values.
// Never answered by a counterattack. Only a blast depends on luck, all other effects are exact.
import type { AbilityDef } from "../../story/types.ts";
import type { BattleEvent, RuleError } from "../commands.ts";
import { distance, type Hex, hexKey, sameHex } from "../hex.ts";
import { moveCostOf, type Rules, unitDef } from "../rules.ts";
import { blastDamageOf } from "./attack.ts";
import { barrier } from "./barrier.ts";
import { shoveOn } from "./current.ts";
import { darken } from "./darken.ts";
import { poisoned } from "./effects.ts";
import { rouse, ward } from "./force.ts";
import { evenLuck, type Luck } from "./luck.ts";
import { sightAt } from "./mist.ts";
import { explode, hexesAround } from "./obstacles.ts";
import { raiseWall, wallTargets } from "./raise.ts";
import { scare } from "./scare.ts";
import { type BattleState, changeSquad, isStanding, type Squad } from "./state.ts";
import { stun } from "./stun.ts";
import { summon } from "./summon.ts";
import { setTrap } from "./trap.ts";
import { imbue } from "./weapon.ts";

export type Effect = { readonly battle: BattleState; readonly events: readonly BattleEvent[] };
type Use<Name extends AbilityDef["use"]> = Extract<AbilityDef, { use: Name }>;

/** The battle after the ability, or why it cannot be used like this. `index` counts the abilities of the unit. */
export function applyAbility(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  index: number,
  hex: Hex,
  luck: Luck,
): Effect | RuleError {
  const { abilities = [] } = unitDef(rules, squad.unit);
  const ability = abilities[index];
  if (!ability) return "noAbility";
  if (squad.reload[index]) return "reloading";
  const effect = applyEffect(rules, battle, squad, ability, hex, luck);
  if (typeof effect === "string" || !ability.reload) return effect;
  // One more than the pause: the start of the next turn already counts one down
  const pause = ability.reload + 1;
  // In an older save the squad may know less than its unit can do today
  const places = Math.max(abilities.length, squad.reload.length);
  const reload = Array.from({ length: places }, (_, position) =>
    position === index ? pause : (squad.reload[position] ?? 0),
  );
  return { ...effect, battle: changeSquad(effect.battle, squad.id, { reload }) };
}

/** What an ability or a spell with these values does to the hex. */
export function applyEffect(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  ability: AbilityDef,
  hex: Hex,
  luck: Luck,
): Effect | RuleError {
  if (!battle.board[hexKey(hex)]) return "noTarget";
  if (distance(squad.hex, hex) > farOf(rules, battle, squad, ability)) return "outOfRange";

  if (ability.use === "changeTerrain") return changeTerrain(rules, battle, squad, ability, hex);
  if (ability.use === "barrier") return barrier(battle, squad, ability, hex);
  if (ability.use === "raise") return raiseWall(rules, battle, squad, ability, hex);
  if (ability.use === "darken") return darken(rules, battle, squad, ability, hex);
  if (ability.use === "summon") return summon(rules, battle, squad, ability, hex);
  if (ability.use === "trap") return setTrap(rules, battle, squad, ability, hex);
  if (ability.use === "blast") return blast(rules, battle, squad, ability, hex, luck);
  const target = battle.squads.find((other) => isStanding(other) && sameHex(other.hex, hex));
  if (!target) return "noTarget";
  switch (ability.use) {
    // Friend or foe: moving an own squad out of danger is as useful as moving an enemy into it
    case "pull":
    case "push":
      if (target.id === squad.id) return "noTarget";
      if (unitDef(rules, target.unit).steady) return "steady";
      return shoveOn(rules, battle, squad, target, ability);
    case "shield":
      return target.side === squad.side ? shield(battle, squad, target, ability) : "noTarget";
    case "rouse":
      return target.side === squad.side ? rouse(battle, squad, target, ability.percent) : "noTarget";
    case "ignite":
    case "chill": {
      const weapon = { attacks: ability.attacks, harm: ability.use === "ignite" ? ability.harm : 0 };
      return target.side === squad.side ? imbue(battle, squad, target, weapon) : "noTarget";
    }
    case "ward":
      return target.side === squad.side ? ward(battle, squad, target, ability.hits) : "noTarget";
    case "heal":
      return target.side === squad.side ? heal(rules, battle, squad, target, ability) : "noTarget";
    case "stun":
      return target.side === squad.side ? "noTarget" : stun(rules, battle, squad, target);
    case "scare":
      return target.side === squad.side ? "noTarget" : scare(rules, battle, squad, target, ability);
    case "poison":
      return target.side === squad.side
        ? "noTarget"
        : (poisoned(battle, squad.id, target, ability) ?? "noEffect");
  }
}

/** Every way to use an ability that has an effect, in a fixed order. */
export function abilityTargets(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
): { ability: number; target: Hex }[] {
  const { abilities = [] } = unitDef(rules, squad.unit);
  return abilities.flatMap((def, ability) => {
    if (squad.reload[ability]) return [];
    const near = hexesInRange(rules, battle, squad, def);
    const hexes =
      def.use === "raise"
        ? wallTargets(rules, battle, near)
        : near.filter(
            (hex) => typeof applyAbility(rules, battle, squad, ability, hex, evenLuck) !== "string",
          );
    return hexes.map((target) => ({ ability, target }));
  });
}

const farOf = (rules: Rules, battle: BattleState, { unit, hex }: Squad, { range }: AbilityDef): number =>
  Math.min(range ?? unitDef(rules, unit).range, sightAt(battle, hex));

/** Where trying an ability or a spell is worth it at all: the AI asks for every state it looks at. */
export function hexesInRange(rules: Rules, battle: BattleState, squad: Squad, ability: AbilityDef): Hex[] {
  const range = farOf(rules, battle, squad, ability);
  return Object.values(battle.board)
    .map(({ hex }) => hex)
    .filter((hex) => distance(squad.hex, hex) <= range);
}

function changeTerrain(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  { from, to }: Use<"changeTerrain">,
  hex: Hex,
): Effect | RuleError {
  const key = hexKey(hex);
  const field = battle.board[key];
  if (!field || field.terrain === to || !from.includes(field.terrain)) return "noEffect";
  // Otherwise a single action could trap a squad or take it out of the battle
  const occupant = battle.squads.find((other) => isStanding(other) && sameHex(other.hex, hex));
  if (occupant && moveCostOf(rules, occupant.unit, to) === null) return "occupied";
  return {
    battle: { ...battle, board: { ...battle.board, [key]: { ...field, terrain: to } } },
    events: [{ type: "terrainChanged", squad: squad.id, hex: field.hex, from: field.terrain, to }],
  };
}

/** Shields do not add up: the stronger one counts. */
function shield(
  battle: BattleState,
  squad: Squad,
  target: Squad,
  { amount }: Use<"shield">,
): Effect | RuleError {
  if (target.shield >= amount) return "noEffect";
  return {
    battle: changeSquad(battle, target.id, { shield: amount }),
    events: [{ type: "squadShielded", squad: squad.id, target: target.id, shield: amount }],
  };
}

function heal(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  target: Squad,
  ability: Use<"heal">,
): Effect | RuleError {
  const amount = Math.min(ability.amount, unitDef(rules, target.unit).health - target.health);
  if (amount <= 0) return "noEffect";
  const health = target.health + amount;
  return {
    battle: changeSquad(battle, target.id, { health }),
    events: [{ type: "squadHealed", squad: squad.id, target: target.id, amount, health }],
  };
}

/** Friend or foe, but only with an enemy among them. All hits count from the battle before the blast. */
function blast(
  rules: Rules,
  battle: BattleState,
  squad: Squad,
  { radius, attack, burn }: Use<"blast">,
  center: Hex,
  luck: Luck,
): Effect | RuleError {
  // Keeps the user alive too, unless the blast sets off something else
  if (distance(squad.hex, center) <= radius) return "tooClose";
  const targets = battle.squads.filter((other) => isStanding(other) && distance(other.hex, center) <= radius);
  if (targets.every((other) => other.side === squad.side)) return "noEffect";

  // Built anew: the hex comes from a command
  const target = { q: center.q, r: center.r };
  const hexes = hexesAround(battle, target, radius);
  const damage = (other: Squad) => blastDamageOf(rules, battle, squad, other, attack);
  const after = explode(
    rules,
    battle,
    squad,
    { hexes, damage, middle: target, loud: true, ...(burn && { burn }) },
    luck,
  );
  return {
    ...after,
    events: [{ type: "areaStruck", squad: squad.id, target, hexes }, ...after.events],
  };
}
