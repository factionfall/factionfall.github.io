// Everything that can be asked of the game and everything it can answer (ARCHITECTURE §5).
import type { Amounts } from "../story/types.ts";
import type { Side, Squad, SquadId, Task } from "./battle/state.ts";
import type { Hex } from "./hex.ts";
import type { GameState } from "./state.ts";
import type { WorldCommand, WorldEvent } from "./world/commands.ts";

export type BattleCommand =
  | { readonly type: "moveSquad"; readonly squad: SquadId; readonly to: Hex }
  | { readonly type: "attack"; readonly squad: SquadId; readonly target: SquadId }
  /** `ability` is the position in the list of the unit, `target` the hex of a squad or the hex to change. */
  | {
      readonly type: "useAbility";
      readonly squad: SquadId;
      readonly ability: number;
      readonly target: Hex;
    }
  /** Kicks away what stands next to the squad, or shoots at what stands further off. */
  | { readonly type: "hitObstacle"; readonly squad: SquadId; readonly target: Hex }
  /** Pulls a friend beside it out of ground that `sinks`. */
  | { readonly type: "rescueSquad"; readonly squad: SquadId; readonly target: SquadId }
  /** `spell` is an id, `target` a hex as with abilities. */
  | {
      readonly type: "castSpell";
      readonly squad: SquadId;
      readonly spell: string;
      readonly target: Hex;
    }
  /** The one of its faction. The turn of the squad goes on. */
  | { readonly type: "giveOrder"; readonly squad: SquadId }
  /** One of those on offer. The turn goes on as well. */
  | { readonly type: "takeBoon"; readonly squad: SquadId; readonly boon: string }
  /** The weaker side makes somebody better. The turn goes on as well. */
  | {
      readonly type: "trainSquad";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly growth: string;
    }
  /** Lets the others of this round go first. Only before the move, and once per round. */
  | { readonly type: "wait"; readonly squad: SquadId }
  /** Without a move before it, the squad defends itself. */
  | { readonly type: "endTurn"; readonly squad: SquadId }
  /** The whole side of the squad gives up the battle. */
  | { readonly type: "retreat"; readonly squad: SquadId };
export type Command = BattleCommand | WorldCommand;

export type BattleEvent =
  /** `path` contains start and goal. */
  | { readonly type: "squadMoved"; readonly squad: SquadId; readonly path: readonly Hex[] }
  /** `absorbed` went into the shield, `damage` got through, `health` is what the target has left. */
  | {
      readonly type: "squadHit";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
      readonly counter: boolean;
      /** The second blow of the same attack, see morale.ts. */
      readonly again?: true;
      /** The target has warded it off: neither damage nor shield. */
      readonly warded?: true;
      /** A scapegoat has taken it. Then `hitSpared` follows. */
      readonly spared?: true;
    }
  /** Comes before the events of the effect. `power` is what the hero has left. */
  | {
      readonly type: "spellCast";
      readonly squad: SquadId;
      readonly spell: string;
      readonly target: Hex;
      readonly power: number;
    }
  /** Pulled or pushed. `path` contains start and goal. */
  | {
      readonly type: "squadShoved";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly path: readonly Hex[];
    }
  /** Through a gate, right after it has moved or was shoved onto it. */
  | { readonly type: "squadPassed"; readonly squad: SquadId; readonly from: Hex; readonly to: Hex }
  | {
      readonly type: "squadFell";
      readonly squad: SquadId;
      /** Into a chasm: it is lost, whatever health it had. */
      readonly deep: boolean;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
    }
  | {
      readonly type: "terrainChanged";
      readonly squad: SquadId;
      readonly hex: Hex;
      readonly from: string;
      readonly to: string;
    }
  /** Under the squad that has come to rest there. Null: by a blast. A deep `squadFell` follows if nothing is left below somebody. */
  | {
      readonly type: "groundGave";
      readonly squad: SquadId | null;
      readonly hex: Hex;
      readonly from: string;
      readonly to: string;
    }
  /** Nobody of the other side can enter `hexes` until the round `until` is over. */
  | {
      readonly type: "barrierRaised";
      readonly squad: SquadId;
      readonly side: Side;
      readonly hexes: readonly Hex[];
      readonly until: number;
    }
  /** Their time is up. Comes after `roundStarted`. */
  | { readonly type: "barriersFell"; readonly hexes: readonly Hex[] }
  /** Obstacles that stand until the round `until` is over. The first hex is the target. */
  | {
      readonly type: "wallRaised";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hexes: readonly Hex[];
      readonly until: number;
    }
  /** Their time is up. Comes after `roundStarted`. */
  | { readonly type: "wallCrumbled"; readonly obstacle: string; readonly hexes: readonly Hex[] }
  | {
      readonly type: "squadShielded";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly shield: number;
    }
  | {
      readonly type: "squadHealed";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly amount: number;
      readonly health: number;
    }
  | {
      readonly type: "squadPoisoned";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly damage: number;
      readonly turns: number;
    }
  /** Its next attack does so much more damage. */
  | {
      readonly type: "squadRoused";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly percent: number;
    }
  /** Its next `attacks` burn, or freeze with `harm` 0. */
  | {
      readonly type: "weaponImbued";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly attacks: number;
      readonly harm: number;
    }
  /** So many hits will do nothing to it. */
  | {
      readonly type: "squadWarded";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly hits: number;
    }
  /** It will lose its next turn. */
  | { readonly type: "squadStunned"; readonly squad: SquadId; readonly target: SquadId }
  /** Right after its `turnStarted`: that was all of its turn. */
  | { readonly type: "turnLost"; readonly squad: SquadId }
  /** It runs away by itself. `path` contains start and goal. */
  | {
      readonly type: "squadScared";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly path: readonly Hex[];
    }
  /** What protected or strengthened the target is gone. The numbers are what `squad` has afterwards. */
  | {
      readonly type: "squadRobbed";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly shield: number;
      readonly ward: number;
      readonly boost: number;
    }
  /** It runs off by itself after its attack. `path` contains start and goal. */
  | { readonly type: "squadSlipped"; readonly squad: SquadId; readonly path: readonly Hex[] }
  /** One of the fallen, or somebody who goes with the caller: see `origin`. */
  | { readonly type: "squadSummoned"; readonly squad: SquadId; readonly summoned: Squad }
  | {
      readonly type: "hexesDarkened";
      readonly squad: SquadId;
      readonly target: Hex;
      readonly hexes: readonly Hex[];
      readonly until: number;
    }
  | { readonly type: "darknessLifted"; readonly hexes: readonly Hex[] }
  /** From now on the next attack of the side strikes twice, see morale.ts. */
  | { readonly type: "moraleFull"; readonly side: Side }
  /** Whoever has called it is gone, and so is it. */
  | { readonly type: "squadFaded"; readonly squad: SquadId }
  /** Comes before a `squadHit` for each squad in the area. `hexes` are those on the board, `target` included. */
  | {
      readonly type: "areaStruck";
      readonly squad: SquadId;
      readonly target: Hex;
      readonly hexes: readonly Hex[];
    }
  /** Kicked. `path` contains start and goal. `lost`: it fell into a chasm there. */
  | {
      readonly type: "obstacleRolled";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly path: readonly Hex[];
      readonly lost: boolean;
      /** What it is from now on, if that is something else: it has grown. */
      readonly leaves?: string;
    }
  /** After `obstacleRolled`: what it has hit at full speed. Like `areaStruck`, it comes before the hits. */
  | {
      readonly type: "obstacleRammed";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
    }
  /** It fell over onto `hexes` and is gone. Like `areaStruck`, it comes before the hits. */
  | {
      readonly type: "obstacleToppled";
      readonly squad: SquadId | null;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly hexes: readonly Hex[];
    }
  /** It went off and is gone. Like `areaStruck`, it comes before the hits. `shot`: the squad has aimed at it from afar. */
  | {
      readonly type: "obstacleBurst";
      /** Null: nobody just now, its fuse has burnt down. Then `squadHarmed` follows instead of `squadHit`. */
      readonly squad: SquadId | null;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly hexes: readonly Hex[];
      readonly shot: boolean;
      /** It hurts nobody by itself, what counts is the poison that follows. */
      readonly gentle?: true;
      /** It has run through water, so `hexes` can lie far away. */
      readonly shocks?: true;
    }
  /** The blow comes down on `hexes` when the next turn of the squad begins, whoever stands there then. */
  | { readonly type: "omenSet"; readonly squad: SquadId; readonly hexes: readonly Hex[] }
  /** Comes before a `squadHit` for everybody it reaches, and before the turn of the squad. */
  | { readonly type: "omenFell"; readonly squad: SquadId; readonly hexes: readonly Hex[] }
  /** Comes before a `squadHarmed` for each squad on ground that has become dangerous. */
  | {
      readonly type: "leverPulled";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly changed: readonly { readonly hex: Hex; readonly to: string }[];
    }
  /**
   * More enemies are on the board, the wave `number`. `orders`: how many the other side can give now, null if that stays as it
   * is. A `squadHealed` follows for everybody who gets a rest.
   */
  | {
      readonly type: "waveCame";
      readonly side: Side;
      readonly squads: readonly Squad[];
      readonly number: number;
      readonly orders: number | null;
    }
  /** Whoever was still on the way is on the board now. */
  | { readonly type: "reservesCame"; readonly side: Side; readonly squads: readonly Squad[] }
  /** What it does follows as events of its own, besides `ready`: squads whose abilities have all reloaded. */
  | {
      readonly type: "orderGiven";
      readonly squad: SquadId;
      readonly side: Side;
      readonly ready: readonly SquadId[];
    }
  /** Out of a chest, which is gone. */
  | {
      readonly type: "lootTaken";
      readonly squad: SquadId;
      readonly side: Side;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly loot: Amounts;
    }
  /** The obstacle is gone, and `freed` stands in its place. */
  | {
      readonly type: "captiveFreed";
      readonly squad: SquadId;
      readonly side: Side;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly freed: Squad;
    }
  /** `hexes`: the way of the bolt. Like `areaStruck`, it comes before the hits. `leaves`: the obstacle it is now. */
  | {
      readonly type: "engineFired";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly hexes: readonly Hex[];
      readonly leaves: string;
    }
  /** A dam has broken: comes after its `obstacleBroken`, and before a `squadCarried` for everybody whom the water takes along. */
  /** At the end of a round somebody stands in a beam. `hexes`: all that are in the light. Before a `squadHarmed` for each squad there. */
  | { readonly type: "lightShone"; readonly hexes: readonly Hex[] }
  /** `leaves`: the obstacle that it is now. `hexes`: where the light goes from there. Before a `squadHarmed` for each squad there. */
  | {
      readonly type: "mirrorTurned";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
      readonly hexes: readonly Hex[];
    }
  /** Rafts, hex by hex, with everything on them. `left`: what is there now where none of them is any more. */
  | {
      readonly type: "raftsDrifted";
      readonly moves: readonly { readonly from: Hex; readonly to: Hex; readonly terrain: string }[];
      readonly left: readonly { readonly hex: Hex; readonly to: string }[];
    }
  /** Geysers go on to what they are next (`changed`), and those that have boiled (`hexes`, maybe none) throw everybody in `moves` at once. */
  | {
      readonly type: "spoutsBlew";
      readonly hexes: readonly Hex[];
      readonly changed: readonly { readonly hex: Hex; readonly to: string }[];
      readonly moves: readonly { readonly id: SquadId; readonly from: Hex; readonly to: Hex }[];
    }
  /** Snow has come down: what the slope and the hexes below it are now. */
  | { readonly type: "snowSlid"; readonly changed: readonly { readonly hex: Hex; readonly to: string }[] }
  /** Bridges that hang no longer. Whoever was on them has fallen, which is told after it. */
  | { readonly type: "bridgeFell"; readonly hexes: readonly Hex[]; readonly to: string }
  | { readonly type: "floodCame"; readonly changed: readonly { readonly hex: Hex; readonly to: string }[] }
  /** Everybody in `moves` has moved at once. Comes before what waits for them there. */
  | {
      readonly type: "ringSpun";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly moves: readonly { readonly id: SquadId; readonly from: Hex; readonly to: Hex }[];
      readonly leaves: string;
    }
  /** Comes before everything that happens to those around it. */
  | {
      readonly type: "boomSounded";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly radius: number;
      readonly leaves: string;
      /** Everybody comes closer instead of flying away. */
      readonly pulls?: true;
    }
  /**
   * The squad has fallen below half of its health, and the ground around it changes. `to`: null if it burns, then a
   * `fireSpread` follows. Comes before a `squadHarmed` for each squad that it hurts.
   */
  | {
      readonly type: "groundBroke";
      readonly squad: SquadId;
      readonly hexes: readonly Hex[];
      readonly to: string | null;
    }
  /** Undergrowth has burnt down to this terrain. Where it still burns a `fireSpread` says. */
  /** `melted`: ice, which leaves no fire behind. `covered`: not burnt at all, a blast has put this terrain there. */
  | {
      readonly type: "groundBurnt";
      readonly hexes: readonly Hex[];
      readonly to: string;
      readonly melted?: true;
      readonly covered?: true;
    }
  /** What the battle is about: from now on the squad carries it. */
  | { readonly type: "burdenTaken"; readonly squad: SquadId; readonly obstacle: string; readonly hex: Hex }
  /** Nobody carries it any more: it stands here. */
  | { readonly type: "burdenLeft"; readonly obstacle: string; readonly hex: Hex }
  /** With a blow, as something that `yields`. `leaves`: the obstacle that it is now. Null: an `obstacleBroken` follows. */
  | {
      readonly type: "obstacleStruck";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string | null;
    }
  /** Swept away by a blast. */
  | {
      readonly type: "obstacleBroken";
      readonly obstacle: string;
      readonly hex: Hex;
      /** By fire and not by the blast itself. */
      readonly burnt?: true;
    }
  | {
      readonly type: "poisonHurt";
      readonly squad: SquadId;
      readonly damage: number;
      readonly health: number;
    }
  /** Bees go for somebody, from their hive or from `left`, who has fallen on this hex. */
  | {
      readonly type: "swarmCame";
      readonly squad: SquadId;
      readonly from: Hex;
      readonly left: SquadId | null;
      readonly harm: number;
    }
  /** At the start of a turn. */
  | {
      readonly type: "swarmStung";
      readonly squad: SquadId;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
    }
  /** At the end of a turn on ground that `sinks`: so many turns so far, and with the last one it is `lost`. */
  | {
      readonly type: "squadSank";
      readonly squad: SquadId;
      readonly sunk: number;
      readonly lost: boolean;
    }
  /** It has got onto firm ground without help. */
  | { readonly type: "squadSurfaced"; readonly squad: SquadId }
  /** Pulled out by a friend, onto firm ground beside them. */
  | {
      readonly type: "squadRescued";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly from: Hex;
      readonly to: Hex;
    }
  /** Water or fire has driven them off. */
  | { readonly type: "swarmLeft"; readonly squad: SquadId }
  /** A blast leaves the ground on fire until the round `until` is over. Comes after the hits. */
  | {
      readonly type: "fireSpread";
      readonly hexes: readonly Hex[];
      readonly harm: number;
      readonly until: number;
    }
  /** Fire has reached water: whoever stands there reaches only their neighbours until the round `until` is over. */
  // smoke: out of a pot, not out of water
  | {
      readonly type: "steamRose";
      readonly hexes: readonly Hex[];
      readonly until: number;
      readonly smoke?: true;
    }
  // From now on everybody acts in the opposite order: `backwards` = the slowest first
  | {
      readonly type: "glassTurned";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
      readonly backwards: boolean;
    }
  /** From now on it is `leaves`, and goes off when the round ends: an `obstacleBurst` without a squad, after `roundStarted`. */
  | {
      readonly type: "fuseLit";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
    }
  /** `squad` has touched the stone on `hex` and stands on `to` now, `target` on `from`. */
  | {
      readonly type: "squadsSwapped";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly from: Hex;
      readonly to: Hex;
    }
  /** `target` feels it: a `squadHarmed` follows. `leaves`: as for `obstacleStruck`. */
  | {
      readonly type: "dollPricked";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string | null;
    }
  /** From now on it is `leaves`, and serves `side`. */
  | {
      readonly type: "totemTurned";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
      readonly side: Side;
    }
  /** Woken by noise. From now on it is `leaves`. `hexes`: what its breath reaches, before the hits, or empty if it only stirs. */
  | {
      readonly type: "sleeperStirred";
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
      readonly hexes: readonly Hex[];
    }
  /** Somebody has come too close to a plant, before the harm. From now on it is `leaves`. */
  | {
      readonly type: "plantSnapped";
      readonly obstacle: string;
      readonly hex: Hex;
      readonly squad: SquadId;
      readonly leaves: string;
    }
  /** Plants that chew are hungrier now. Comes after `roundStarted`. */
  | {
      readonly type: "plantsDigested";
      readonly changed: readonly { readonly hex: Hex; readonly to: string }[];
    }
  /** Burnt down. Comes after `roundStarted`. */
  | { readonly type: "firesOut"; readonly hexes: readonly Hex[] }
  /** The edge of the board has become dangerous. Comes after `roundStarted`. */
  | { readonly type: "ringClosed"; readonly hexes: readonly Hex[]; readonly to: string }
  /** `changed`: those of them that are `to` now. Comes after `roundStarted`, and before a `squadHarmed` for each squad below. */
  | {
      readonly type: "stonesFell";
      readonly hexes: readonly Hex[];
      readonly changed: readonly Hex[];
      readonly to: string;
    }
  /** One kind of ground has become the other by itself. Comes after `roundStarted`, and before a `squadHarmed` for each squad there. */
  | {
      readonly type: "groundTurned" | "groundGrew";
      readonly changed: readonly { readonly hex: Hex; readonly to: string }[];
    }
  /** It lies there now, or has lifted (`sight` null). Comes after `roundStarted`. */
  | { readonly type: "mistMoved"; readonly sight: number | null }
  /**
   * `to`: a place in DIRECTIONS. Comes after `roundStarted`, and before a `squadCarried` for everybody who was moved, with what
   * happened to them there.
   */
  | { readonly type: "windBlew"; readonly to: number }
  /** More squads of this side were in the circle when the round ended. Comes after `roundStarted`. */
  | {
      readonly type: "pointWon";
      readonly side: Side;
      readonly points: number;
      readonly needed: number;
    }
  /** They fight for `side` from now on. */
  | { readonly type: "squadsTurned"; readonly squads: readonly SquadId[]; readonly side: Side }
  /** Comes right before `battleEnded` if this has decided it. */
  | { readonly type: "taskDone"; readonly side: Side; readonly kind: Task["kind"] }
  /** By the ground it was shoved to or has ended its turn on. */
  | {
      readonly type: "squadHarmed";
      readonly squad: SquadId;
      /** Null: by the fire on it, or by the obstacle `by`: its beam, its blast when a fuse has burnt down, its needle, or its breath. */
      readonly terrain: string | null;
      readonly by?: string;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
    }
  /**
   * `orders`: how many more its side can give. `changed`: whole squads that have come back or carry something now. Shields and
   * health of others follow as events of their own.
   */
  | {
      readonly type: "boonTaken";
      readonly squad: SquadId;
      readonly side: Side;
      readonly boon: string;
      readonly orders: number;
      readonly changed: readonly Squad[];
    }
  /** `unit`, `health`: of the target, from now on. */
  | {
      readonly type: "squadTrained";
      readonly squad: SquadId;
      readonly target: SquadId;
      readonly growth: string;
      readonly unit: string;
      readonly health: number;
    }
  /** By a current or the wind. */
  | { readonly type: "squadCarried"; readonly squad: SquadId; readonly path: readonly Hex[] }
  /** Shoved against something that throws it back through the air. `lost`: into a chasm, a deep `squadFell` follows. */
  | {
      readonly type: "squadBounced";
      readonly squad: SquadId;
      /** As for `squadCrashed`. */
      readonly by: SquadId | null;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly from: Hex;
      readonly to: Hex;
      readonly lost: boolean;
    }
  /** Somebody has come to rest on the other end of a seesaw. */
  | {
      readonly type: "squadTossed";
      readonly squad: SquadId;
      readonly by: SquadId;
      readonly from: Hex;
      readonly to: Hex;
      readonly lost: boolean;
    }
  /** Out of a cannon that somebody has climbed into. `hexes`: whoever stands there is hit when they come down, before the hits. */
  | {
      readonly type: "squadHurled";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly from: Hex;
      readonly to: Hex;
      readonly hexes: readonly Hex[];
      readonly leaves: string;
    }
  /** A glove on a spring has shot out of its box, up to `to`, before the hit. Whoever flies on is `squadCarried`. */
  | {
      readonly type: "glovePunched";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly to: Hex;
      readonly leaves: string;
    }
  /** Somebody has thrown a cake, and it lands on `to`. Then `squadStunned` follows. */
  | {
      readonly type: "cakeThrown";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly to: Hex;
      readonly leaves: string;
    }
  /** A tub is tipped over and gone. What the ground turns into and who is `squadCarried` follows. */
  | {
      readonly type: "tubSpilled";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly hexes: readonly Hex[];
    }
  /** A boomerang flies over `hexes`, in this order, and back to its rack. Whoever is hit follows. */
  | {
      readonly type: "boomerangThrown";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly hexes: readonly Hex[];
    }
  /** Somebody lies down. Then `squadHealed` and `squadStunned` follow, both for themselves. */
  | {
      readonly type: "bedUsed";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
    }
  /** Somebody casts a line over the rod, and whoever stands on `to` is on the hook. Then their way and what comes of it. */
  | {
      readonly type: "hookCast";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly to: Hex;
      readonly leaves: string;
    }
  /** Somebody has eaten something hot. Then `weaponImbued` follows, for themselves. */
  | {
      readonly type: "potTasted";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string;
    }
  /** The blow before was meant for `squad`. `leaves`: what the scapegoat is now, null if it is off. Whoever it butts is `squadCarried`. */
  | {
      readonly type: "hitSpared";
      readonly squad: SquadId;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly leaves: string | null;
    }
  /** Shoved against something that hurts. */
  | {
      readonly type: "squadCrashed";
      readonly squad: SquadId;
      /** Who has done it, if the squad was right beside it: then no way comes before. */
      readonly by: SquadId | null;
      readonly obstacle: string;
      readonly hex: Hex;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
    }
  | {
      readonly type: "trapSet";
      readonly squad: SquadId;
      readonly side: Side;
      readonly hex: Hex;
      readonly harm: number;
    }
  /** `squad` was caught in it, and it is gone. */
  | {
      readonly type: "trapSprung";
      readonly squad: SquadId;
      readonly hex: Hex;
      readonly damage: number;
      readonly absorbed: number;
      readonly health: number;
    }
  | { readonly type: "squadRouted"; readonly squad: SquadId }
  | { readonly type: "squadWaited"; readonly squad: SquadId }
  | { readonly type: "squadDefended"; readonly squad: SquadId }
  /** `squad` is the slowest one and pays for it. Comes before `battleEnded`. */
  | {
      readonly type: "sideRetreated";
      readonly side: Side;
      readonly squad: SquadId;
      readonly damage: number;
      readonly health: number;
    }
  | { readonly type: "roundStarted"; readonly round: number }
  | { readonly type: "turnStarted"; readonly squad: SquadId }
  | { readonly type: "battleEnded"; readonly winner: Side };
export type GameEvent = BattleEvent | WorldEvent;

/** Events of the world map say whose doing they are, those of a battle name the squad. */
export function isWorldEvent(event: GameEvent): event is WorldEvent {
  return "faction" in event;
}
export const battleEvents = (events: readonly GameEvent[]): BattleEvent[] =>
  events.filter((event) => !isWorldEvent(event));

const WORLD_COMMANDS: Readonly<Record<WorldCommand["type"], true>> = {
  moveHero: true,
  build: true,
  recruit: true,
  hireHero: true,
  handOver: true,
  dismiss: true,
  learn: true,
  evolve: true,
  choose: true,
  offerTreaty: true,
  answerOffer: true,
  breakTreaty: true,
  trade: true,
  payTribute: true,
  closeBattle: true,
  endDay: true,
};
export function isWorldCommand(command: Command): command is WorldCommand {
  return Object.hasOwn(WORLD_COMMANDS, command.type);
}

/** Reasons why a command is illegal. The interface has a text for each. */
export type RuleError =
  | "noBattle"
  | "battleOver"
  | "notActive"
  | "alreadyMoved"
  | "alreadyWaited"
  | "nobodyLeft"
  | "tooEarly"
  | "unreachable"
  | "noTarget"
  | "outOfRange"
  | "tooClose"
  | "noRoom"
  | "noFallen"
  | "alreadyCalled"
  | "noAbility"
  | "reloading"
  | "noSpell"
  | "noOrder"
  | "noPower"
  | "noEffect"
  | "steady"
  | "stuck"
  | "occupied"
  // World map
  | "noWorld"
  | "gameOver"
  | "battleRuns"
  | "noHero"
  | "noMoves"
  | "noWay"
  | "unexplored"
  // Cities
  | "noCity"
  | "notOffered"
  | "alreadyBuilt"
  | "siteBusy"
  | "needsOther"
  | "noSlot"
  | "otherChosen"
  | "tooPoor"
  | "noHeroHere"
  | "heroInTheWay"
  | "soldOut"
  | "armyFull"
  | "noSquad"
  | "notReady"
  | "notInCity"
  | "nothingHere"
  // Diplomacy
  | "nobodyThere"
  | "haveTreaty"
  | "alreadyOffered"
  | "noOffer"
  | "noTreaty";

export type Result =
  | { readonly ok: true; readonly state: GameState; readonly events: readonly GameEvent[] }
  | { readonly ok: false; readonly reason: RuleError };
