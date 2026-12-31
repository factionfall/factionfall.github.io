// The next battle of a ladder: who the enemies are, how strong they come, and on what ground.
import type {
  BoardFeatureDef,
  ClosingDef,
  LadderChallengeDef,
  LadderDef,
  LadderLawDef,
  LadderStepDef,
} from "../story/types.ts";
import { type Placement, type Side, startBattle, type Trainings, type Waves } from "./battle/state.ts";
import { GUEST } from "./battle/task.ts";
import { challengeOf, type LadderState, stepOf, takeBack, usual } from "./ladder.ts";
import { adapts, atLevel, type Fighter, isMatch, strengthOf } from "./ladderBalance.ts";
import { doctrineOf, lawsOf, rolesOf, withMerged } from "./ladderChance.ts";
import { armedUnit } from "./ladderGear.ts";
import { type Drawn, type Fresh, groundOf } from "./ladderGround.ts";
import { heirloomFeatures, heirloomShield, heirloomsOnSquads } from "./ladderHeirlooms.ts";
import { shieldOf } from "./ladderLevels.ts";
import { originOf, recruitRoles } from "./ladderMerge.ts";
import { foeOrder, orderChoice, ordersIn } from "./ladderOrders.ts";
import { otherWay, usualFoe } from "./ladderWays.ts";
import { createRng, seedRng } from "./rng.ts";
import { type Rules, unitDef } from "./rules.ts";
import type { Controller, Difficulty, FactionId, GameState } from "./state.ts";
import { deploy } from "./world/deploy.ts";

/** On the way that the player has chosen. */
export function foeOf(def: LadderDef, state: LadderState): FactionId {
  const other = state.way ? otherWay(def, state) : null;
  return other?.foe ?? usualFoe(def, state);
}

/** Before each battle anew. What was staked at the one place comes back, because the other may not even have it. */
export function takeWay(def: LadderDef, state: LadderState, other: boolean): LadderState {
  const { way: _, ...usual } = takeBack(def, state);
  if (!other) return usual;
  if (!otherWay(def, usual)) throw new Error("There is no other way now");
  return { ...usual, way: true };
}

/** Who leads the enemies in the next battle, null in most of them. */
export function bossOf(def: LadderDef, state: LadderState): string | null {
  return (stepOf(def, state)?.boss && def.bosses?.[foeOf(def, state)]) || null;
}

/** The boss is the last one. */
export const foesOf = (rules: Rules, def: LadderDef, state: LadderState): readonly string[] =>
  companyOf(rules, def, state, matchOf(rules, def, state).like);

/** `like`: with as many who have merged as in this division. */
function companyOf(rules: Rules, def: LadderDef, state: LadderState, like: number): readonly string[] {
  const army = def.armies[foeOf(def, state)] ?? [];
  const own = state.squads.map(({ unit }) => originOf(rules, unit)).toSorted((a, b) => b.rank - a.rank);
  // Those who have merged have no ranks, and a few of them would become a whole army of titans
  const usualRoles = recruitRoles(def);
  const roles = own
    .map(({ first }) => def.armies[state.faction]?.indexOf(first) ?? 0)
    .filter((role) => usualRoles.has(role));
  const others = rolesOf(def, state, stepOf(def, state)?.foes ?? [], roles);
  const foes = withMerged(def, state, others, like).map(({ role, rank }) => {
    return { rank, unit: unitOf(rules, army[role], rank) };
  });
  let raised = raisedBy(def, state);
  // The lowest first: they have somewhere to go
  for (const foe of foes.toSorted((a, b) => a.rank - b.rank)) {
    const [next] = unitDef(rules, foe.unit).evolves?.to ?? [];
    if (raised <= 0 || !next) continue;
    foe.unit = next;
    raised--;
  }
  const boss = bossOf(def, state);
  return [...foes.map(({ unit }) => unit), ...(boss ? [boss] : [])];
}

/** Units of a faction by role and rank, with its leader as the last one if wanted. */
export function ledArmy(
  rules: Rules,
  def: LadderDef,
  faction: FactionId,
  squads: LadderStepDef["foes"],
  led: boolean,
): readonly string[] {
  const army = def.armies[faction] ?? [];
  const boss = led ? def.bosses?.[faction] : undefined;
  return [...squads.map(({ role, rank }) => unitOf(rules, army[role], rank)), ...(boss ? [boss] : [])];
}

/** What a unit becomes at a rank. */
function unitOf(rules: Rules, first: string | undefined, rank: number): string {
  if (first === undefined) throw new Error("An army lacks a role");
  let unit = first;
  for (let now = 1; now < rank; now++) {
    const [next] = unitDef(rules, unit).evolves?.to ?? [];
    if (!next) throw new Error(`"${first}" has no rank ${rank}`);
    unit = next;
  }
  return unit;
}

/** In percent: what the player has asked for, and with each division after the first one more. */
function raisedBy(def: LadderDef, state: LadderState): number {
  const { raised } = challengeOf(def, state.challenge);
  const more = (def.division?.raised ?? 0) * Math.max(0, (state.division ?? 0) - 1);
  return Math.floor(((stepOf(def, state)?.foes.length ?? 0) * (raised + more)) / 100);
}

/** The enemies have levels as well, but nobody stops them from getting more. */
export const foeLevelOf = (rules: Rules, def: LadderDef, state: LadderState): number =>
  matchOf(rules, def, state).level;

type Match = { readonly like: number; readonly level: number };

/** How the enemies become a match for the army: first by who has merged, and then by training. */
function matchOf(rules: Rules, def: LadderDef, state: LadderState): Match {
  const { division = 0 } = state;
  if (state.squads.length === 0 || !adapts(def, state))
    return { like: division, level: division * (def.division?.level ?? 0) };
  // Whoever asks for harder ones gets them on top of it
  const plain = { ...state, challenge: usual(def).id };
  const own = armyOf(rules, def, state);
  const fits = (like: number, level: number) =>
    isMatch(rules, def, state, own, atLevel(rules, def, companyOf(rules, def, plain, like), level));
  let like = division > 0 ? Math.max(1, def.division?.merged?.length ?? 1) : 0;
  while (like > 1 && fits(like, 0)) like--;
  // The lowest level that is enough: with each the enemies are stronger than with the one before
  let [level, most] = [0, def.balance?.most ?? 0];
  while (level < most) {
    const middle = Math.floor((level + most) / 2);
    if (fits(like, middle)) most = middle;
    else level = middle + 1;
  }
  return { like, level };
}

/** The army of the player as it goes into battle. */
export const armyOf = (
  rules: Rules,
  def: LadderDef,
  state: LadderState,
): readonly (Required<Fighter> & { readonly id: string })[] =>
  // Nobody can take a level away: it is there again in every battle
  state.squads.map((squad) => ({
    id: squad.id,
    unit: armedUnit(state, squad, heirloomsOnSquads(rules, state)),
    shield: shieldOf(def, squad.level ?? 0) + heirloomShield(rules, state),
  }));

/** Both armies of the next battle: the higher one is the stronger one. */
export function strengthsOf(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
): { readonly own: number; readonly foes: number } {
  const own = armyOf(rules, def, state);
  const foes = atLevel(rules, def, foesOf(rules, def, state), foeLevelOf(rules, def, state));
  return { own: strengthOf(rules, own, foes), foes: strengthOf(rules, foes, own) };
}

/** What lies on the board of the next battle for whoever fetches it. Always the same for the same battle. */
export function treasureOf(
  { treasure, steps }: LadderDef,
  { division = 0, won, seed, fought }: LadderState,
): readonly BoardFeatureDef[] {
  if (!treasure || (division === 0 && (won + 1 < treasure.from || won >= steps.length))) return [];
  return createRng(seedRng(seed, `treasure ${fought}`)).int(100) < treasure.chance ? treasure.features : [];
}

/** What can be chosen for the next battle: the usual one, and those that change it as much as they promise. */
export function challengesOf(
  rules: Rules,
  def: LadderDef,
  state: LadderState,
): readonly LadderChallengeDef[] {
  const inIt = (id: string) => {
    const wish = { ...state, challenge: id };
    return { foes: foesOf(rules, def, wish), raised: raisedBy(def, wish) };
  };
  const normal = inIt(usual(def).id);
  return def.challenges.filter((one) => {
    if (one === usual(def)) return true;
    const { foes, raised } = inIt(one.id);
    // Whoever is on the highest rank already cannot come a rank higher
    const changed = foes.filter((unit, index) => unit !== normal.foes[index]).length;
    return changed > 0 && changed === raised - normal.raised;
  });
}

export function challenge(rules: Rules, def: LadderDef, state: LadderState, id: string): LadderState {
  if (!challengesOf(rules, def, state).some((one) => one.id === id))
    throw new Error(`No challenge "${id}" now`);
  return { ...state, challenge: id };
}

type Army = {
  readonly faction: FactionId;
  /** `shield`: with which it begins. */
  readonly squads: readonly { readonly id: string; readonly unit: string; readonly shield?: number }[];
  /** Missing = the first of the faction. */
  readonly order?: string | undefined;
};

/** Two armies on a map or a board, everybody in full health. */
export function battleOn(
  rules: Rules,
  {
    place,
    attacker,
    defender,
    controllers,
    difficulty,
    closing: ordinary,
    laws = [],
    treasure = [],
    planned = [],
    orders = 0,
    waves = null,
    trainings = null,
    ...drawn
  }: Drawn & {
    readonly place: string | undefined;
    readonly attacker: Army;
    readonly defender: Army;
    readonly controllers: Readonly<Record<FactionId, Controller>>;
    readonly difficulty: Difficulty;
    readonly closing: ClosingDef | undefined;
    readonly laws?: readonly LadderLawDef[];
    readonly treasure?: readonly BoardFeatureDef[];
    /** What the plan of the enemies puts on the board. */
    readonly planned?: readonly BoardFeatureDef[];
    readonly orders?: number;
    readonly waves?: Waves | null;
    readonly trainings?: Trainings | null;
  },
): GameState {
  const more = [...laws.flatMap(({ features = [] }) => features), ...planned, ...treasure];
  // Of two laws with the same thing the first one counts
  const weather = Object.assign({}, ...laws.toReversed()) as Partial<LadderLawDef>;
  const { facing, guest, ...ground } = groundOf(rules, place, drawn, more, weather);
  const { board, obstacles } = ground;
  // The earliest counts
  const [closing] = [ordinary, ...laws.map((law) => law.closing)]
    .flatMap((one) => one ?? [])
    .toSorted((a, b) => a.from - b.from);
  const sum = (of: "shield" | "orders") => laws.reduce((all, law) => all + (law[of] ?? 0), 0);
  const most = (of: "wounds" | "silence") => Math.max(0, ...laws.map((law) => law[of] ?? 0));
  const [wounds, silence] = [most("wounds"), most("silence")];
  const free = new Map([...board].filter(([key]) => !Object.hasOwn(obstacles, key)));
  const stand = ({ faction, squads, order }: Army, put: (army: Fresh) => Placement[]) => {
    const fresh = squads.map(({ id, unit }) => {
      const { health } = unitDef(rules, unit);
      return { id, unit, health: health - Math.floor((health * wounds) / 100) };
    });
    const shields = new Map(squads.map(({ id, shield = 0 }) => [id, shield + sum("shield")]));
    const placed = put(fresh).map((squad) => {
      const shield = shields.get(squad.id) ?? 0;
      return { ...squad, ...(shield > 0 && { shield }), ...(silence > 0 && { silence }) };
    });
    return { faction, squads: placed, order };
  };
  const withGuest = (side: Side, army: Army): Army =>
    guest?.side === side ? { ...army, squads: [...army.squads, { id: GUEST, unit: guest.unit }] } : army;
  const battle = startBattle(rules, {
    ...{ ...ground, closing, waves, trainings, orders: orders > 0 ? orders + sum("orders") : 0 },
    sides: {
      attacker: stand(withGuest("attacker", attacker), (army) => deploy(rules, free, "attacker", army)),
      defender: stand(withGuest("defender", defender), (army) => facing(free, army)),
    },
  });
  const seed = createRng(seedRng(drawn.seed, `battle ${drawn.fought}`)).int(2 ** 32);
  return {
    story: rules.id,
    controllers,
    difficulty: { battle: difficulty, world: "normal" },
    random: seedRng(seed, "game"),
    world: null,
    battle,
  };
}

export function ladderBattle(rules: Rules, def: LadderDef, state: LadderState): GameState {
  const foe = foeOf(def, state);
  return battleOn(rules, {
    ...{ place: stepOf(def, state)?.map, seed: state.seed, fought: state.fought, closing: def.closing },
    laws: lawsOf(def, state),
    treasure: treasureOf(def, state),
    planned: [...(doctrineOf(def, state)?.features ?? []), ...heirloomFeatures(rules, state)],
    orders: ordersIn(def, state),
    attacker: {
      ...{
        faction: state.faction,
        order: orderChoice(rules, def, state).length > 0 ? state.order : undefined,
      },
      squads: armyOf(rules, def, state),
    },
    defender: {
      ...{ faction: foe, order: foeOrder(rules, def, state, foe) },
      squads: atLevel(rules, def, foesOf(rules, def, state), foeLevelOf(rules, def, state)).map(
        (squad, index) => ({ id: `d${index + 1}`, ...squad }),
      ),
    },
    controllers: { [state.faction]: "human", [foe]: "ai" },
    difficulty: state.difficulty,
  });
}
