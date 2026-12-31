// State of a battle and how one begins (GAME_DESIGN §6).
import type { Amounts, ClosingDef, MistDef, ReservesDef, RhythmDef, WindDef } from "../../story/types.ts";
import { type Hex, type HexKey, hexKey, sameHex } from "../hex.ts";
import type { Field, FieldMap } from "../map.ts";
import { heroDef, moveCostOf, type Rules, unitDef } from "../rules.ts";
import type { FactionId } from "../state.ts";
import { strongestOf } from "./captain.ts";
import { gathered } from "./force.ts";
import { LUCK } from "./luck.ts";
import { isBackwards, turnOrder } from "./order.ts";
import { ridersOf } from "./reserves.ts";

export type Side = "attacker" | "defender";
export type SquadId = string;

export type Squad = {
  readonly id: SquadId;
  readonly unit: string;
  readonly side: Side;
  readonly hex: Hex;
  /** 0 = routed: no longer on the board, but kept for the time after the battle. */
  readonly health: number;
  /** Had its turn this round. */
  readonly acted: boolean;
  /** Has put off its turn this round. */
  readonly waited: boolean;
  /** Takes less damage from hits until its next turn begins. */
  readonly defending: boolean;
  /** Used up its counterattack this round. */
  readonly countered: boolean;
  /** Damage it still absorbs, for as long as it takes. */
  readonly shield: number;
  /** Hits that will do nothing to it, for as long as it takes. */
  readonly ward: number;
  /** Percent more damage with its next attack, see force.ts. */
  readonly boost: number;
  /** Burns or freezes for so many more attacks, see weapon.ts. `harm` 0: it is ice. */
  readonly weapon: { readonly attacks: number; readonly harm: number } | null;
  /** Own turns for which it has gathered force. 0 for everybody who does not. */
  readonly charge: number;
  /** Hurts at the start of its next `turns` turns. */
  readonly poison: { readonly damage: number; readonly turns: number } | null;
  /** Bees are after it: so much health at the start of each of its turns, see hive.ts. 0 = none. */
  readonly swarm: number;
  /** Turns that it has ended in quicksand without firm ground in between, see sink.ts. */
  readonly sunk: number;
  /** "coming": it loses its next turn. "over": it has just lost one, and is safe until the next one begins. See stun.ts. */
  readonly stun: "coming" | "over" | null;
  /**
   * Who has brought it onto the board during the battle, see summon.ts. `of`: the fallen squad it was, null for somebody who goes
   * again with the caller. Null for everybody else.
   */
  readonly origin: { readonly by: SquadId; readonly of: SquadId | null } | null;
  /** One number for each ability of the unit, 0 = ready. Goes down by 1 when a turn of the squad begins. */
  readonly reload: readonly number[];
  /** Spell power left for this battle, 0 for everyone but heroes. */
  readonly power: number;
};

/** `until`: the last round in which it stands. */
export type Barrier = { readonly side: Side; readonly until: number };
export type Barriers = Readonly<Record<HexKey, Barrier>>;

/** `until`: the last round in which it burns. */
export type Fire = { readonly harm: number; readonly until: number };
export type Fires = Readonly<Record<HexKey, Fire>>;

/** `until`: the last round in which it is dark there, for both sides. */
export type Shade = { readonly until: number };

/** Set by one side, for the other. */
export type Trap = { readonly side: Side; readonly harm: number };
export type Traps = Readonly<Record<HexKey, Trap>>;

/** A circle that brings points, see goal.ts. `needed` of them are the victory. */
export type Goal = {
  readonly hexes: readonly HexKey[];
  readonly needed: number;
  readonly points: Readonly<Record<Side, number>>;
};

/** Whose fall decides the battle, see captain.ts. `shield`: with which they began, on top of their own. */
export type Captains = { readonly shield: number; readonly ids: Readonly<Record<Side, SquadId>> };

/** What else decides the battle, see task.ts. */
export type Task =
  /** `side` wins as soon as the squad stands on one of the hexes, and has lost when it falls. */
  | { readonly kind: "escort"; readonly side: Side; readonly squad: SquadId; readonly to: readonly HexKey[] }
  /** `side` wins as soon as so many rounds are over. */
  | { readonly kind: "hold"; readonly side: Side; readonly rounds: number }
  /** `side` wins as soon as nothing stands on one of the hexes any more. */
  | { readonly kind: "raze"; readonly side: Side; readonly at: readonly HexKey[] }
  /** `side` wins as soon as the squad that carries the obstacle `thing` stands on one of the hexes, see fetch.ts. */
  | {
      readonly kind: "fetch";
      readonly side: Side;
      readonly thing: string;
      readonly to: readonly HexKey[];
      /** Null: it stands on the board. */
      readonly bearer: SquadId | null;
    };

/** See turncoats.ts. */
export type Turncoats = { readonly round: number; readonly squads: readonly SquadId[] };

/** What falls from the sky, see strikes.ts. `plan`: the hexes for each round, the first one first. */
export type Strikes = {
  readonly harm: number;
  readonly to: string;
  readonly plan: readonly (readonly HexKey[])[];
};

/** Enemies who are still to come, see waves.ts. */
export type Waves = {
  /** How many there are with the first one, which stands on the board from the beginning. */
  readonly all: number;
  /** After so many rounds the next one comes, whoever is left of the last. */
  readonly every: number;
  /** The round in which the last one has come. */
  readonly since: number;
  /** For whoever has cleared the field: health for each squad, and how many orders they can give then. */
  readonly rest: number;
  readonly orders: number;
  /** Ids of boons: what will be on offer whenever the field is cleared again, and what is on offer now. */
  readonly boons: readonly (readonly string[])[];
  readonly offer: readonly string[];
  readonly coming: readonly (readonly { readonly id: SquadId; readonly unit: string }[])[];
};

/**
 * What the weaker side still has to hand out, see training.ts. `each`: at most so many for one squad. `times`: how many growths of
 * the story one of them is worth.
 */
export type Trainings = {
  readonly side: Side;
  readonly left: number;
  readonly each: number;
  readonly times: number;
};

/** `until`: the last round in which it stands, unless something has swept it away before. */
export type Crumbling = { readonly obstacle: string; readonly until: number };

export type Obstacles = Readonly<Record<HexKey, string>>;

export type BattleState = {
  /** Which faction fights on which side. The rules use sides only, so a faction can also fight itself. */
  readonly sides: Readonly<Record<Side, FactionId>>;
  /** In the state and not in the rules, because battles change their terrain. */
  readonly board: Readonly<Record<HexKey, Field>>;
  /** Hexes that one side keeps the other out of. */
  readonly barriers: Barriers;
  /** What stands on the board besides squads: ids of the story. */
  readonly obstacles: Obstacles;
  /** Which of them somebody has raised, see raise.ts. */
  readonly crumbles: Readonly<Record<HexKey, Crumbling>>;
  /** Hexes that burn: they hurt both sides. */
  readonly fires: Fires;
  readonly traps: Traps;
  /** Hexes from which nobody reaches further than their neighbours, see darken.ts. */
  readonly shades: Readonly<Record<HexKey, Shade>>;
  /** Null: only routing everybody wins. */
  readonly goal: Goal | null;
  /** Null: the edge stays as it is. */
  readonly closing: ClosingDef | null;
  /** Null: nobody counts more than the others. */
  readonly captains: Captains | null;
  /** Null: there is nothing else to do than to rout the others. */
  readonly task: Task | null;
  /** Who changes sides, all of one side, as soon as this round begins. Null: nobody. */
  readonly turncoats: Turncoats | null;
  /** Null: nothing falls from the sky. */
  readonly strikes: Strikes | null;
  /** Blows that are announced, one for each squad at most, see omen.ts. */
  readonly omens: readonly { readonly squad: SquadId; readonly hexes: readonly HexKey[] }[];
  /** Null: no ground changes by itself. */
  readonly rhythm: RhythmDef | null;
  /** Null: it is calm. */
  readonly wind: WindDef | null;
  /** Null: the air is always clear. */
  readonly mist: MistDef | null;
  /** Of both sides, there when round `from` begins, see reserves.ts. Null: nobody is still to come. */
  readonly reserves: { readonly from: number; readonly squads: readonly Squad[] } | null;
  /** What each side has taken out of chests. */
  readonly spoils: Readonly<Record<Side, Amounts>>;
  /** How many orders each side can still give. */
  readonly orders: Readonly<Record<Side, number>>;
  /** Which one that is, by id. Null: the first of the faction. */
  readonly calls: Readonly<Record<Side, string | null>>;
  /** How much courage each side has gathered, see morale.ts. Stays 0 for a faction that has none. */
  readonly morale: Readonly<Record<Side, number>>;
  /** Null: everybody is there from the beginning. */
  readonly waves: Waves | null;
  /** Null: nobody is weaker, or nobody evens it out. */
  readonly trainings: Trainings | null;
  /** The last round in which the attackers can win. Null: they have all the time in the world. */
  readonly deadline: number | null;
  readonly squads: readonly Squad[];
  /** From 1. */
  readonly round: number;
  readonly active: SquadId;
  /** Whether the active squad has already moved this turn. */
  readonly moved: boolean;
  readonly winner: Side | null;
  /** Percent by which a hit can differ from the formula. 0 = no chance at all. */
  readonly luck: number;
};

export type Placement = {
  readonly id: SquadId;
  readonly unit: string;
  readonly hex: Hex;
  /** Missing = unhurt. */
  readonly health?: number;
  /** Turns spent in quicksand already, missing = none. */
  readonly sunk?: number;
  /** To begin with, missing = none. */
  readonly shield?: number;
  /** Turns without abilities to begin with, missing = none. */
  readonly silence?: number;
  /** Spell power on top of the usual. */
  readonly power?: number;
};
export type BattleSetup = {
  readonly board: FieldMap;
  /** Missing = none. */
  readonly obstacles?: Obstacles;
  /** Missing = never. */
  readonly closing?: ClosingDef | undefined;
  /** Missing = none. */
  readonly goal?: Pick<Goal, "hexes" | "needed"> | undefined;
  /** Missing = none. */
  readonly strikes?: Strikes | undefined;
  /** Missing = never. */
  readonly rhythm?: RhythmDef | undefined;
  /** Missing = calm. */
  readonly wind?: WindDef | undefined;
  /** Missing = never. */
  readonly mist?: MistDef | undefined;
  /** Missing = everybody is there from the beginning. */
  readonly reserves?: ReservesDef | undefined;
  /** The strongest of each side begins as captain, with so much more shield. Missing = there are none. */
  readonly captains?: { readonly shield: number } | undefined;
  /** Missing = none. */
  readonly task?: Task | undefined;
  readonly turncoats?: Turncoats | undefined;
  /** For each side. Missing = none. */
  readonly orders?: number;
  /** Missing = nobody else comes. */
  readonly waves?: Waves | null;
  /** Missing = none. */
  readonly trainings?: Trainings | null;
  /** A puzzle: the attackers have the first round to win, the defenders only strike back, and nothing is left to luck. */
  readonly puzzle?: boolean | undefined;
  readonly sides: Readonly<
    Record<
      Side,
      {
        readonly faction: FactionId;
        readonly squads: readonly Placement[];
        /** Id of the order it can give. Missing = the first of the faction. */
        readonly order?: string | undefined;
        /** With which it begins, see morale.ts. Missing = none. */
        readonly morale?: number | undefined;
      }
    >
  >;
};

/** Somebody who has just come onto the board. */
export const squadOf = (rules: Rules, side: Side, { silence = 0, ...squad }: Placement): Squad => ({
  ...squad,
  side,
  health: squad.health ?? unitDef(rules, squad.unit).health,
  acted: false,
  waited: false,
  defending: false,
  countered: false,
  shield: squad.shield ?? 0,
  sunk: squad.sunk ?? 0,
  ...{ ward: 0, boost: 0, charge: 0, swarm: 0 },
  ...{ poison: null, stun: null, origin: null, weapon: null },
  reload: (unitDef(rules, squad.unit).abilities ?? []).map(() => (silence > 0 ? silence + 1 : 0)),
  power: (heroDef(rules, squad.unit)?.power ?? 0) + (squad.power ?? 0),
});

/** The first turn has begun. Throws on an impossible setup: that is a mistake of the caller, not of a player. */
export function startBattle(rules: Rules, setup: BattleSetup): BattleState {
  const { attacker, defender } = setup.sides;
  const place = (side: Side) => (squad: Placement) => squadOf(rules, side, squad);
  const obstacles = setup.obstacles ?? {};
  const { puzzle = false } = setup;
  const all: Squad[] = [
    ...attacker.squads.map(place("attacker")),
    ...defender.squads.map(place("defender")).map((squad) => ({ ...squad, acted: puzzle })),
  ];
  if (attacker.squads.length === 0 || defender.squads.length === 0) throw new Error("A side has no squads");
  const captains = setup.captains && {
    shield: setup.captains.shield,
    ids: {
      attacker: strongestOf(rules, all, "attacker").id,
      defender: strongestOf(rules, all, "defender").id,
    },
  };
  const riders = setup.reserves ? ridersOf(rules, all, setup.reserves) : new Set<Squad>();
  const squads = all
    .filter((squad) => !riders.has(squad))
    .map((squad) =>
      captains?.ids[squad.side] === squad.id ? { ...squad, shield: squad.shield + captains.shield } : squad,
    );

  squads.forEach((squad, index) => {
    const field = setup.board.get(hexKey(squad.hex));
    const blocked = obstacles[hexKey(squad.hex)] !== undefined;
    if (!field || blocked || moveCostOf(rules, squad.unit, field.terrain) === null) {
      throw new Error(`Squad ${squad.id} cannot stand on ${hexKey(squad.hex)}`);
    }
    for (const other of squads.slice(0, index)) {
      if (other.id === squad.id) throw new Error(`Squad id ${squad.id} is used twice`);
      if (sameHex(other.hex, squad.hex)) throw new Error(`${other.id} and ${squad.id} stand on the same hex`);
    }
  });

  const [first] = turnOrder(
    rules,
    squads.filter(({ acted }) => !acted),
    isBackwards(rules, obstacles),
  ) as [Squad, ...Squad[]];
  return {
    sides: { attacker: attacker.faction, defender: defender.faction },
    board: Object.fromEntries(setup.board),
    barriers: {},
    obstacles,
    crumbles: {},
    fires: {},
    traps: {},
    shades: {},
    goal: setup.goal ? { ...setup.goal, points: { attacker: 0, defender: 0 } } : null,
    closing: setup.closing ?? null,
    captains: captains ?? null,
    task: setup.task ?? null,
    turncoats: setup.turncoats ?? null,
    strikes: setup.strikes ?? null,
    omens: [],
    rhythm: setup.rhythm ?? null,
    wind: setup.wind ?? null,
    mist: setup.mist ?? null,
    reserves: setup.reserves && riders.size > 0 ? { from: setup.reserves.from, squads: [...riders] } : null,
    spoils: { attacker: {}, defender: {} },
    orders: { attacker: setup.orders ?? 0, defender: setup.orders ?? 0 },
    calls: { attacker: attacker.order ?? null, defender: defender.order ?? null },
    morale: { attacker: attacker.morale ?? 0, defender: defender.morale ?? 0 },
    waves: setup.waves ?? null,
    trainings: setup.trainings ?? null,
    deadline: puzzle ? 1 : null,
    // Its first turn has begun already, so everything it can do is one turn nearer (startTurn() in effects.ts)
    squads: squads.map((squad) =>
      squad === first
        ? {
            ...squad,
            reload: squad.reload.map((turns) => Math.max(0, turns - 1)),
            charge: gathered(rules, squad),
          }
        : squad,
    ),
    round: 1,
    active: first.id,
    moved: false,
    winner: null,
    luck: puzzle ? 0 : LUCK,
  };
}

export function otherSide(side: Side): Side {
  return side === "attacker" ? "defender" : "attacker";
}

export function isStanding(squad: Squad): boolean {
  return squad.health > 0;
}

export function heightAt(battle: BattleState, hex: Hex): number {
  return battle.board[hexKey(hex)]?.height ?? 0;
}

/** Whether the other side keeps `side` out of the hex. */
export function isBarred(battle: Pick<BattleState, "barriers">, side: Side, key: HexKey): boolean {
  const barrier = battle.barriers[key];
  return barrier !== undefined && barrier.side !== side;
}

export function findSquad(battle: BattleState, id: SquadId): Squad | undefined {
  return battle.squads.find((squad) => squad.id === id);
}

export function changeSquad(battle: BattleState, id: SquadId, change: Partial<Squad>): BattleState {
  return {
    ...battle,
    squads: battle.squads.map((squad) => (squad.id === id ? { ...squad, ...change } : squad)),
  };
}
