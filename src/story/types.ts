// What a story pack contains (ARCHITECTURE §7.1). Data only: a pack becomes JSON, so no functions, no undefined.
// Grows with the rules: victory conditions get their types together with the code using them.
import type { CampaignDef } from "./campaign.ts";
import type { FigureDef } from "./figure.ts";
import type { ModelsLook } from "./model.ts";
import type { MusicLook, SoundsLook } from "./sound.ts";

// Raise it when old packs no longer load. The loader accepts exactly this number.
export type EngineVersion = 1;

export type StoryPack = {
  readonly id: string;
  readonly version: string;
  readonly engine: EngineVersion;
  readonly resources: readonly ResourceDef[];
  readonly terrain: readonly TerrainDef[];
  // What can stand on the board of a battle besides squads. Missing = nothing
  readonly obstacles?: readonly ObstacleDef[];
  readonly factions: readonly FactionDef[];
  readonly units: readonly UnitDef[];
  readonly spells: readonly SpellDef[];
  readonly heroes: readonly HeroDef[];
  readonly skills: readonly SkillDef[];
  readonly maps: readonly MapDef[];
  // Boards that are drawn anew for each battle of a ladder. Missing = none
  readonly boards?: readonly BoardDef[];
  readonly battles: readonly BattleDef[];
  // Series of battles with an army that grows. Missing = none
  // What squads of a ladder can carry
  readonly items?: readonly ItemDef[];
  // What squads of a ladder can learn (`perks` there). Missing = nothing
  readonly perks?: readonly PerkDef[];
  // What they can choose from for each level (`levels` there). Missing = nothing
  readonly growths?: readonly GrowthDef[];
  // What an army of a ladder can have for good (`heirlooms` there). Missing = nothing
  readonly heirlooms?: readonly HeirloomDef[];
  // What an army can get between two waves of an onslaught. Missing = nothing
  readonly boons?: readonly BoonDef[];
  readonly ladders?: readonly LadderDef[];
  // Stories told in battles. Missing = none
  readonly campaigns?: readonly CampaignDef[];
  readonly outposts: readonly OutpostDef[];
  readonly buildings: readonly BuildingDef[];
  readonly finds: readonly FindDef[];
  readonly worlds: readonly WorldDef[];
  readonly recipes: readonly WorldRecipeDef[];
  // World rules that this story switches on (ARCHITECTURE §7.2), applied in this order. Each at most once
  readonly modules: readonly ModuleDef[];
  readonly texts: StoryTexts;
  readonly look: StoryLook;
};

// GAME_DESIGN §4.4: each resource has exactly one role, `money` is required
export type ResourceRole = "money" | "build" | "upkeep" | "rare";
export type ResourceDef = { readonly id: string; readonly role: ResourceRole };

// moveCost: points to enter the hex, null = nobody can
// cover: percent less damage from attacks at a distance for whoever stands here, missing = none
export type TerrainDef = {
  readonly id: string;
  readonly moveCost: number | null;
  readonly cover?: number;
  // Percent more damage by whoever stands here, and as much more for them: both sides can use it. Not with moveCost null
  readonly fierce?: number;
  // Whoever is shoved in here and cannot stand here is lost. Needs moveCost null
  readonly chasm?: true;
  // Health that it costs whoever ends a turn here or is shoved here. A shield helps against it, armour does not. Whoever
  // only passes through is careful. Not with moveCost null
  readonly harm?: number;
  // Whoever is shoved here, or rolls here, goes on until there is other ground or something in the way. Not with moveCost null
  readonly slippery?: true;
  // Heals whoever ends a turn here hurt, up to full health. That uses it up: it turns into `to`, which needs no `mends`. Not
  // while it burns, and not with moveCost null
  readonly mends?: { readonly amount: number; readonly to: string };
  // A gift for whoever ends a turn here and can use it, once: then it turns into `to`, which needs no `grants`. shield: up to this
  // amount. rouse: the next attack does so many percent more damage. ward: so many hits do nothing. Otherwise as for `mends`
  readonly grants?: GrantDef & { readonly to: string };
  // Gives way under whoever ends a turn here or is shoved here: it turns into this terrain, and if that is a chasm, whoever
  // stands here is lost. Not with moveCost null
  readonly gives?: string;
  // A rope bridge over this terrain, a chasm: as soon as something that `tethers` it goes, or fire reaches it, all of it that hangs
  // together falls, with everybody on it. It does nothing else, and not with moveCost null
  readonly hangs?: string;
  // A gate: there are two hexes of it on the board, and whoever comes to rest on one comes out of the other, if that is free. It
  // does nothing else, and not with moveCost null
  readonly leads?: true;
  // One end of a seesaw: the other one is the hex of the same ground beside it. As soon as somebody comes to rest on one end, by themselves
  // or not, whoever stands on the other flies away from them, up to so many hexes and over everything that is there, or lands nearer if
  // nobody can stand there. Over a chasm they are lost. Whoever is `steady` stays, but not whoever only defends. It does nothing else, and not with moveCost null
  readonly tosses?: number;
  // A current: whoever ends a turn here or is shoved here is taken along, so many hexes. `to`: 0 = east, then counter-clockwise
  // in steps of 60 degrees. It does nothing else, and not with moveCost null. To be seen only in three dimensions so far
  readonly flows?: { readonly to: number; readonly distance: number };
  // The dry bed of a river: as soon as something that `holds` the water back breaks, all of it on the board turns into this terrain, and
  // whoever stands there is taken along if it `flows`. Everybody can stand on either
  readonly fills?: string;
  // Snow on a slope: a blast or a gong on it or beside it brings down all of it that hangs together, `distance` hexes far to one side (as for
  // `flows`), or until higher ground, an edge or a hex that nobody can enter. Everybody in its way loses `harm` health and is taken along,
  // unless they defend or are `steady`. The slope is `leaves` afterwards, and the hexes below it `buries`: everybody can stand on both
  readonly slips?: {
    readonly to: number;
    readonly distance: number;
    readonly harm: number;
    readonly leaves: string;
    readonly buries: string;
  };
  // A raft: after each round all of it that hangs together floats up to `distance` hexes over the terrain `over`, a chasm, to one side (as for
  // `flows`), with everybody and everything on it. Where it can go no further it becomes `back`, which drifts the other way. It does
  // nothing else, and not with moveCost null
  readonly floats?: {
    readonly to: number;
    readonly distance: number;
    readonly over: string;
    readonly back: string;
  };
  // A geyser: after each round it becomes `next`, so a few kinds of ground make a rhythm that everybody can count. What `blows` throws whoever
  // stands on it at that moment onto the next hex to one side (`to` as for `flows`), up a cliff as well. Over a chasm they are lost. Whoever
  // is `steady` or has no room there stays, but not whoever only defends. It does nothing else, and not with moveCost null
  readonly spouts?: { readonly to: number; readonly next: string; readonly blows?: true };
  // Quicksand: whoever ends a turn here sinks. After the first one they have so many movement points less, though never less than 1, after the
  // second they cannot walk any more, and after the third they are lost. A friend beside them can pull them out instead of striking, and
  // whoever gets onto other ground, by themselves or not, has it behind them. It does nothing else, and not with moveCost null
  readonly sinks?: number;
  // Rails: whatever `rides` follows them, as long as the next hex of them lies ahead, straight on or half a turn of 60 degrees
  // to either side. Everybody can stand on them, and they do nothing else
  readonly guides?: true;
  // After each `every` rounds it grows onto all ground of the kind `onto` beside it, unless something stands or burns there
  readonly spreads?: { readonly every: number; readonly onto: string };
  // As soon as fire reaches it, all of it that hangs together turns into `to`, and burns with everything around it. `to` does not burn
  readonly burns?: BurnDef & { readonly to: string };
  // Nothing burns here, and a blast that `shocks` runs through all of it that hangs together. Not with moveCost null
  readonly wet?: true;
  // Fire that reaches it does not burn, but for as long as it would have, whoever stands here reaches only their neighbours. Only with `wet`
  readonly steams?: true;
  // As soon as fire reaches it, it turns into this terrain, on which everybody can stand. Only the hexes that the fire reaches
  readonly melts?: string;
  // Looks like a place that gives something, but has given it already: only for the explanation
  readonly spent?: true;
};

export type GrantDef =
  | { readonly use: "shield"; readonly amount: number }
  | { readonly use: "rouse"; readonly percent: number }
  | { readonly use: "ward"; readonly hits: number };

// The ground that a blast has struck is on fire: it does the same harm as `harm` of a terrain, the higher one counts.
// rounds: how many more after this one
export type BurnDef = { readonly harm: number; readonly rounds: number };

// Aims at the nearest enemy up to `reach` hexes away, in every `every`-th round from the first on. Everybody up to `radius` around that
// place is hit with `attack`, friend and foe, whoever stands there by then
export type OmenDef = {
  readonly reach: number;
  readonly radius: number;
  readonly attack: number;
  readonly every: number;
};

// All ground up to `radius` hexes around changes or burns, not below whoever does it. `to`: terrain that everybody can stand on
export type UpheavalDef = { readonly radius: number } & (
  | { readonly to: string; readonly burn?: undefined }
  | { readonly burn: BurnDef; readonly to?: undefined }
);

// Nobody can enter its hex, nobody is stopped from attacking across it. Without further values it is only in the way
export type PoisonDef = { readonly amount: number; readonly turns: number };
export type ObstacleDef = {
  readonly id: string;
  // Percent less damage from attacks at a distance for whoever stands right behind it, seen from the attacker
  readonly shelter?: number;
  // Whoever stands next to it can kick it away, so many hexes far
  readonly roll?: number;
  // Too heavy to go off: whoever is in its way is hit, friend or foe, and pushed `force` hexes on, unless they defend or are `steady`.
  // `attack`, and `gains` more for each hex that it has rolled. It sets off or breaks obstacles as a blast does, and stays
  readonly rams?: { readonly attack: number; readonly gains: number; readonly force: number };
  // A beehive: a blow from beside it, a shot, a blast or somebody who is shoved against it breaks it. Its bees go for whoever is nearest,
  // on either side, and cost them so much health at the start of each turn, past armour but not past a shield, until they walk through
  // or stand in water (`wet`) or fire. If the one they are after falls, they go for whoever is nearest then
  readonly swarms?: number;
  // A cart on `guides`: whoever stands next to it can push it, and it follows the rails away from them, up to their end. Whoever is in
  // its way is hit once, friend and foe, with `attack` and `gains` more for each hex it has come, and pushed on before it for as long as
  // there is room. Whoever defends or is `steady` stops it, and so does whatever stands there: that breaks or goes off as by a blast
  readonly rides?: { readonly attack: number; readonly gains: number };
  // Goes off when it rolls against something, when it is shot at, or when another blast reaches it. Hits friend and foe. poison:
  // everybody it reaches loses `amount` at the start of each of their next `turns` turns. With it `attack` can be 0
  readonly blast?: {
    readonly radius: number;
    readonly attack: number;
    readonly burn?: BurnDef;
    readonly poison?: PoisonDef;
    // It also reaches all `wet` ground that hangs together with a hex it reaches. It leaves the ground as it is
    readonly shocks?: true;
    // All ground it reaches turns into this terrain, on which everybody can stand, and fire there goes out, or sets it alight if it
    // `burns`. Not below obstacles. With it `attack` can be 0
    readonly to?: string;
    // Smoke lies on everything it reaches until so many rounds later: whoever stands in it only reaches close by, as in the dark. With
    // it `attack` can be 0
    readonly smokes?: number;
  };
  // A blast sweeps it away
  readonly breaks?: true;
  // Whoever stands next to it can strike it: then it is the obstacle `leaves`, or gone if that is missing. A blast breaks it at once,
  // however many blows are left
  readonly yields?: { readonly leaves?: string };
  // A banner: in a battle about it (`fetch`) whoever stands next to it can take it up, if it is their side's task, and it stands again
  // where they fall. Nothing breaks it. To all others it is only in the way
  readonly carried?: true;
  // Made of wood: as soon as fire reaches its hex it burns down, and that hex and all around it are on fire like this
  readonly burns?: BurnDef;
  // Health that it costs whoever is shoved against it, also from right beside it. A shield helps, armour does not
  readonly crash?: number;
  // Whoever is shoved against it, also from right beside it, flies so many hexes back, over everything that is there, or lands nearer if
  // nobody can stand there. Over a chasm they are lost
  readonly bounces?: number;
  // Whoever stands next to it can push it over: it falls straight away from them and is gone. A blast beside it does the same. Everybody
  // on the next `reach` hexes is hit with `attack`, friend and foe, and what stands there falls on, breaks or goes off. Higher ground
  // stops it
  readonly topples?: { readonly reach: number; readonly attack: number };
  // Two terrains. Whoever stands next to it can pull it, once: everywhere on the board one becomes the other, and the other way
  // round. Both have to be ground that everybody can stand on
  readonly lever?: readonly [string, string];
  // Whoever stands next to it can open it, once: this is for their side, and only the caller of the battle knows what for
  readonly loot?: Amounts;
  // Whoever stands next to it can free who is inside, once: from the next round on that one fights for their side, with so many
  // percent of its health. Which unit it is depends on their faction, by its id
  readonly captive?: { readonly units: Readonly<Record<string, string>>; readonly health: number };
  // Whoever stands next to it can fire it: a bolt flies straight away from them, up to `reach` hexes behind it, and hits friend and
  // foe on its way with `attack`. Obstacles and higher ground stop it. `leaves`: the obstacle that it is afterwards
  readonly fires?: { readonly reach: number; readonly attack: number; readonly leaves: string };
  // Percent more damage for everybody who stands next to it, on either side
  readonly rallies?: number;
  // Health for whoever ends a turn next to it hurt, on either side, again and again. Not where the ground does harm
  readonly soothes?: number;
  // Whoever stands next to it can strike it: everybody else up to `radius` hexes around it is pushed `force` hexes away, friend and
  // foe, unless they defend or are `steady`. `leaves`: as for `fires`. `pulls`: towards it instead
  readonly booms?: {
    readonly radius: number;
    readonly force: number;
    readonly leaves: string;
    readonly pulls?: true;
  };
  // A dam: whoever stands next to it can break it, and so does a blast. All that is dry fills up (`fills` of a terrain), and every other
  // one on the board goes with it
  readonly holds?: true;
  // Holds the bridges beside it (`hangs` of a terrain): whoever stands next to it, but not on the bridge, can cut them loose, and a blast
  // does the same. Then it is gone, as they are
  readonly tethers?: true;
  // Whoever stands next to it can turn it: everybody on the six hexes around it moves on to the next one, clockwise and all at once, friend
  // and foe, and whoever turns it as well. Whoever defends or is `steady` stays and is in the way. `leaves`: as for `fires`
  readonly spins?: { readonly leaves: string };
  // A lamp: its beam goes straight on in this direction (as for `flows`) until an obstacle, higher ground or the edge stops it, over
  // everybody who stands there. At the end of each round it takes `harm` from all of them, friend and foe, past the armour
  readonly shines?: { readonly to: number; readonly harm: number };
  // A mirror: a beam that comes in direction `d` goes on in direction `axis - d`. `axis` is odd: 1 sends a beam from the west up and one
  // from the east down, 5 the other way round, 3 sends both back. Whoever stands next to it can turn it if there is light on it: it becomes
  // `next`, and the beam burns everybody on its new way behind it at once
  readonly mirrors?: { readonly axis: number; readonly next: string };
  // An hourglass: whoever stands next to it can turn it, and everybody acts in the opposite order from then on, the slowest first, or the
  // fastest again. `leaves`: the same glass the other way round, `backwards` for one of the two. Of several every turn counts
  readonly sands?: { readonly leaves: string; readonly backwards?: true };
  // A bomb, together with `roll` and `blast`: a kick or a shot only lights it, and it becomes `lights`. The burning one has a `fuse` without
  // that: it can be kicked on, stops in front of whoever is in its way, and goes off when the round ends. Another blast or fire does it at once
  readonly fuse?: { readonly lights?: string };
  // A trading stone: whoever stands next to it can trade places with the first squad in a straight line behind it, up to so many hexes from
  // it, friend or foe. Not with whoever defends or is steady
  readonly swaps?: number;
  // A doll: whoever stands next to it can prick it, and whoever is nearest to it, however far away, loses `harm`, friend or foe, past the
  // armour. Not whoever pricks. `leaves`: as for `yields`
  readonly pricks?: { readonly harm: number; readonly leaves?: string };
  // A totem: whoever stands next to it can win it for their side, and it becomes one of `turns`. As long as it is theirs (`side`),
  // everybody of that side up to `radius` hexes from it does `rallies` percent more damage. Missing side: it serves nobody yet
  readonly serves?: {
    readonly radius: number;
    readonly rallies: number;
    readonly side?: "attacker" | "defender";
    readonly turns: { readonly attacker: string; readonly defender: string };
  };
  // A snowball, together with `roll` and `rams`: whenever it has rolled and hit nothing, it becomes `into`, the next size, or stays as it is
  // if that is missing. Whatever it hits, also a wall, it falls apart on
  readonly swells?: { readonly into?: string };
  // Somebody who sleeps: whenever a blow hurts anybody up to `radius` hexes from it, it becomes `leaves`, once for each turn. With
  // `breath` it wakes up before that: everybody that near is hit, friend and foe, and the ground is on fire
  readonly dozes?: {
    readonly radius: number;
    readonly leaves: string;
    readonly breath?: { readonly attack: number; readonly burn: BurnDef };
  };
  // A cannon: whoever stands next to it can climb in, and it throws them straight on over itself and everything behind it, up to `reach`
  // hexes from it, or less far if there is no room. Everybody around where they land is hit with `attack`, friend and foe. `leaves`: as
  // for `fires`
  readonly hurls?: { readonly reach: number; readonly attack: number; readonly leaves: string };
  // A plant that bites: as soon as anybody stands next to it, friend or foe, it takes `harm` from them, past the armour, and becomes
  // `leaves`. Of several it is whoever has most health left. Whoever only passes by is safe
  readonly snaps?: { readonly harm: number; readonly leaves: string };
  // It still chews: whenever a round ends it becomes this, until it is hungry again
  readonly digests?: string;
  // A boxing glove on a spring: whoever stands next to the box can set it off. The first one behind it in a straight line, up to `reach`
  // hexes from it, is hit with `attack` and flies `force` hexes on, friend or foe. Whoever defends or is `steady` only takes the blow.
  // `leaves`: as for `fires`
  readonly punches?: {
    readonly reach: number;
    readonly attack: number;
    readonly force: number;
    readonly leaves: string;
  };
  // A scapegoat: a blow or a shot at whoever stands next to it lands on it instead, on either side, and it becomes `leaves`. Without
  // that it has had enough: it is gone, and butts them `butts` hexes away. Blasts and everything else still hurt them
  readonly spares?: { readonly leaves?: string; readonly butts?: number };
  // A cake stand: whoever stands next to it can throw one over it. The first one behind it in a straight line, up to `reach` hexes from it,
  // is stunned, friend or foe, unless they are `steady`. Nothing else happens to them. `leaves`: as for `fires`
  readonly pelts?: { readonly reach: number; readonly leaves: string };
  // A tub: whoever stands next to it can tip it over, and it is gone. The next `reach` hexes behind it turn into `to`, which is `slippery`,
  // and whoever stands there is washed along over it, friend and foe, unless they defend or are `steady`. Obstacles and higher ground stop it
  readonly spills?: { readonly reach: number; readonly to: string };
  // A rack with a boomerang: whoever stands next to it can throw it over the rack. It flies three times `side` hexes, a third of a turn
  // clockwise after each, and is back. Everybody on its way is hit with `attack`, friend and foe, nobody inside. The first obstacle on its
  // way is hit as by a blast and ends it, and so does higher ground
  readonly loops?: { readonly side: number; readonly attack: number };
  // A bed: whoever stands next to it hurt can lie down: it heals them by `heals`, and they lose their next turn. `leaves`: as for `fires`
  readonly naps?: { readonly heals: number; readonly leaves: string };
  // A fishing rod: whoever stands next to it can cast it over the rod. The first one in the next `reach` hexes, friend or foe, is pulled
  // straight up to it, over whatever lies there, unless they defend or are `steady`. `leaves`: as for `fires`
  readonly reels?: { readonly reach: number; readonly leaves: string };
  // Something hot to eat: for the next `attacks` of whoever takes it, each blow does `harm` more, past armour. `leaves`: as for `fires`
  readonly spices?: { readonly attacks: number; readonly harm: number; readonly leaves: string };
};

// By resource id, integers
export type Amounts = Readonly<Record<string, number>>;

// What a faction can do once in a battle, besides the turn of whoever gives it. shield: own squads that stand beside
// another own one. heal: all own ones. reload: all abilities of the own ones are ready. strike: enemies beside an own squad lose
// so much, past the armour. poison: enemies that are hurt. burn: the ground below all enemies. guard:
// all own ones defend until their next turn. repel: enemies beside an own squad are pushed away from it, so many hexes
export type OrderDef = { readonly id: string } & (
  | { readonly use: "shield" | "heal"; readonly amount: number }
  | { readonly use: "reload" | "guard" }
  | { readonly use: "repel"; readonly distance: number }
  | { readonly use: "strike"; readonly harm: number }
  | { readonly use: "poison"; readonly amount: number; readonly turns: number }
  | ({ readonly use: "burn" } & BurnDef)
);

// For whoever has cleared the field, one of several on offer. Text: "boon.<id>". shield: for everybody. heal: percent of full
// health, for everybody. revive: the strongest who has fallen comes back with so many percent. orders: so many more to give.
// item: for the squad whose turn it is, if it carries nothing yet
export type BoonDef = { readonly id: string } & (
  | { readonly use: "shield"; readonly amount: number }
  | { readonly use: "heal" | "revive"; readonly percent: number }
  | { readonly use: "orders"; readonly count: number }
  | { readonly use: "item"; readonly item: string }
);

export type FactionDef = {
  readonly id: string;
  // Only in battles that allow orders, and only one of them in each battle: the first, or the one that was chosen. Text: "order.<id>"
  readonly orders?: readonly OrderDef[];
  // Every hit that takes health brings 1 point, every enemy who is routed so many. With `full` of them the next attack strikes twice
  readonly morale?: { readonly full: number; readonly rout: number };
  // Nobody plays it: it only guards places, and is an enemy of everyone
  readonly neutral?: true;
  // Each city brings this every day, whatever is built in it
  readonly income?: Amounts;
  // Percent points off the price of everything it trades
  readonly trade?: number;
};

// A squad is one of these on the board (GAME_DESIGN §5, §6). All values are integers.
export type UnitDef = {
  readonly id: string;
  readonly health: number;
  readonly attack: number;
  readonly armour: number;
  // Movement points per turn, spent on the moveCost of the terrain
  readonly speed: number;
  // By terrain id: what this unit pays instead of the moveCost, e.g. a swimmer in water
  readonly moveCosts?: Readonly<Record<string, number>>;
  // Higher acts earlier
  readonly initiative: number;
  // Distance of the normal attack in hexes, 1 = only neighbours
  readonly range: number;
  // To recruit it in a city, missing = nothing. In a ladder also what it costs a squad to become this
  readonly cost?: Amounts;
  // Used up every day on the world map
  readonly upkeep?: Amounts;
  // With so much experience a squad can become one of these, in a city that has them to hire
  readonly evolves?: { readonly to: readonly string[]; readonly experience: number };
  // Nobody can shove it
  readonly steady?: true;
  // Percent more damage when it has less than half of its health, instead of the usual less
  readonly fury?: number;
  // Percent of the health that its attacks and answers take, which it gets itself
  readonly drains?: number;
  // Percent more damage for everybody who has fallen, on whichever side
  readonly fervour?: FervourDef;
  // Percent more damage with a normal attack on somebody who has none of their own beside them
  readonly preys?: number;
  // Before its attack it takes whatever protects or strengthens the target. After it, it runs up to so many hexes away, before
  // anybody can strike back
  readonly snatches?: number;
  // Burning ground does not hurt it, neither where it stands nor on its way
  readonly fireproof?: true;
  // The same, and over any that it gets to with its move it comes out of any other
  readonly firewalks?: true;
  // Gathers force: once so many of its turns have begun, its next attack does so much more damage, in percent. Then anew
  readonly charge?: ChargeDef;
  // How many times others have merged to become this. Shown as so many stars wherever it stands. Missing = never
  readonly tier?: number;
  // What becomes of the ground around it when it falls below half of its health
  readonly upheaval?: UpheavalDef;
  // What it announces with the end of a turn and does when its next one begins
  readonly omen?: OmenDef;
  // What sets it apart from the others that the same unit can become. Text: "talent.<id>", shared by many units
  readonly talent?: string;
  // One or two, more for those who have merged (GAME_DESIGN §6). Commands name them by position
  readonly abilities?: readonly UnitAbilityDef[];
};

export type FervourDef = { readonly each: number; readonly most: number };

export type ChargeDef = { readonly turns: number; readonly percent: number };

// Something a squad of a ladder can carry, one piece each. Values are added to those of the unit, negative ones make it
// weaker. Texts: "item.<id>"
export type ItemDef = {
  readonly id: string;
  readonly cost: Amounts;
  readonly health?: number;
  readonly attack?: number;
  readonly armour?: number;
  readonly speed?: number;
  readonly range?: number;
  readonly initiative?: number;
  // One more, besides those of the unit
  readonly ability?: UnitAbilityDef;
  // Only for whoever attacks from afar anyway
  readonly far?: true;
};

// A talent of the tree in a ladder. Those with the same `branch` are learned one after the other, in this order. Values are added
// to those of the unit. ability: whoever can do that already pauses one turn less after it instead. charge: whoever gathers force
// already gets the percent on top of it. Texts: "perk.<id>" and "branch.<branch>"
export type PerkDef = Omit<ItemDef, "far"> & {
  readonly branch: string;
  readonly charge?: ChargeDef;
  readonly steady?: true;
};

// A small gain for one level, as often as wanted. Texts: "growth.<id>". The id must not be that of a perk
export type GrowthDef = Omit<ItemDef, "cost" | "far" | "ability">;

// For the whole army, in every battle of a series and of the divisions after it. The values are for each squad and can be negative.
// shield: more at the beginning. reward: more for each victory. experience: percent more of it. features: on every board, on
// top of what it has, so for both sides. Texts: "heirloom.<id>" and "heirloom.<id>.info", which says what it does
export type HeirloomDef = Omit<ItemDef, "cost" | "far"> & {
  readonly steady?: true;
  readonly shield?: number;
  readonly reward?: Amounts;
  readonly experience?: number;
  readonly features?: readonly BoardFeatureDef[];
};

// Catalogue in core/battle/abilities.ts. range: 0 = only itself, missing = range of the normal attack
export type AbilityDef = { readonly range?: number } & (
  | { readonly use: "pull" | "push"; readonly distance: number }
  // Only terrain listed in `from` can be changed, for the rest of the battle
  | { readonly use: "changeTerrain"; readonly from: readonly string[]; readonly to: string }
  // Absorbs this much damage, stays until used up
  | { readonly use: "shield"; readonly amount: number }
  | { readonly use: "heal"; readonly amount: number }
  // Health lost at the start of each of the next `turns` turns
  | { readonly use: "poison"; readonly amount: number; readonly turns: number }
  // An enemy loses the next turn. Never twice in a row, and nobody who is `steady`. A unit needs `reload` for it
  | { readonly use: "stun" }
  // Somebody new on a free hex, one at a time, who goes again with the caller. fallen: instead one of the fallen of either side gets
  // up as this unit where it fell, each of them once, and stays
  | { readonly use: "summon"; readonly unit: string; readonly fallen?: true }
  // For both sides, until `rounds` more rounds are over: whoever stands up to `radius` hexes around the target reaches only neighbours
  | { readonly use: "darken"; readonly radius: number; readonly rounds: number }
  // An enemy runs up to so many hexes away, to where it is farthest from the user, and strikes nobody back in this round. Nobody
  // who is `steady`
  | { readonly use: "scare"; readonly distance: number }
  // For the next attacks of somebody else, each blow: so much harm past armour, or whoever is hit strikes nobody back in this round.
  // The later one replaces the other
  | { readonly use: "ignite"; readonly attacks: number; readonly harm: number }
  | { readonly use: "chill"; readonly attacks: number }
  // Hits friend and foe up to `radius` hexes around the target. `attack` replaces that of the unit.
  // The range has to be given and larger than the radius, because the user must stay outside
  | {
      readonly use: "blast";
      readonly range: number;
      readonly radius: number;
      readonly attack: number;
      readonly burn?: BurnDef;
    }
  // Enemies cannot enter the target and `spread` hexes to each side of it, in an arc around the user, until `rounds`
  // more rounds are over. Not where one of them stands
  | { readonly use: "barrier"; readonly spread: number; readonly rounds: number }
  // Free hexes in the same arc get this obstacle, which blocks both sides, until `rounds` more rounds are over. Best one that
  // `breaks`, and it must not roll
  | {
      readonly use: "raise";
      readonly obstacle: string;
      readonly spread: number;
      readonly rounds: number;
    }
  // Lies on free ground until an enemy comes onto it: that costs so much health, and they get no further
  | { readonly use: "trap"; readonly harm: number }
  // Another own squad: its next attack does so much more damage, in percent
  | { readonly use: "rouse"; readonly percent: number }
  // The next attacks and blasts that hit an own squad do nothing at all
  | { readonly use: "ward"; readonly hits: number }
);

// reload: own turns the ability pauses after each use, missing = none. Spells have their price instead
export type UnitAbilityDef = AbilityDef & { readonly reload?: number };

// An ability of the catalogue that costs spell power. Its range counts from the hero, like that of an ability.
export type SpellDef = AbilityDef & { readonly id: string; readonly cost: number };

// Fights on the board like a unit (GAME_DESIGN §5), so its id must not be the id of a unit
export type HeroDef = UnitDef & {
  // To hire them in a city as another hero. Missing = only there from the beginning, if a world starts with them
  readonly cost?: Amounts;
  readonly faction: string;
  // Spell power for a whole battle, it does not come back during one
  readonly power: number;
  // Movement points for one day on the world map, spent like speed in a battle
  readonly march: number;
  // How many hexes far the hero sees on the world map
  readonly sight: number;
  // One or two spell ids
  readonly spells: readonly string[];
};

// What the heroes of a faction can learn (GAME_DESIGN §5). In each path one after the other, in the order of the pack
export type SkillPath = "war" | "magic" | "world";
export type SkillDef = {
  readonly id: string;
  readonly faction: string;
  readonly path: SkillPath;
  // Every squad of the hero, themselves included, begins a battle with this shield
  readonly shield?: number;
  // Percent more experience for the squads
  readonly teach?: number;
  // Spell power for each battle
  readonly power?: number;
  // Percent of full health that hero and squads get back every morning, wherever they are
  readonly heal?: number;
  // Movement points for each day
  readonly march?: number;
  // Hexes that the hero sees further
  readonly sight?: number;
  // Every day
  readonly income?: Amounts;
};

// One string per row, one token per hex: legend letter + height 0–3, e.g. "s0 s0 c1".
// Every second row (index 1, 3, …) is drawn half a hex to the right.
export type MapDef = {
  readonly id: string;
  readonly legend: Readonly<Record<string, string>>;
  readonly rows: readonly string[];
  // For battles only. Positions from 0
  readonly obstacles?: readonly {
    readonly obstacle: string;
    readonly column: number;
    readonly row: number;
  }[];
};

// A place whose board is drawn anew for each battle (core/battle/board.ts), and shares its ids and texts with the maps.
// Turned half way around it is the same, so that neither side has the better ground. That needs an even number of rows.
export type BoardDef = {
  readonly id: string;
  readonly columns: number;
  readonly rows: number;
  // Everywhere else
  readonly ground: string;
  // By so many rows the second of a pair may lie elsewhere along its edge, so that the halves do not look alike. It is as far from the
  // armies as the first. Missing = the board is exactly the same when turned half around
  readonly loose?: number;
  // Drawn in this order: what needs most room comes first
  readonly features: readonly BoardFeatureDef[];
  // The hexes around the middle are a circle: whoever has more squads in it when a round ends gets a point, and with so
  // many the victory. Nothing else is put there. Missing = only routing everybody wins.
  // apart: three smaller ones instead, one in the middle and one towards each end of the line. Whoever holds more of them
  // gets the point. Needs ten rows
  readonly circle?: { readonly points: number; readonly apart?: true };
  readonly strikes?: StrikesDef;
  readonly rhythm?: RhythmDef;
  readonly wind?: WindDef;
  readonly mist?: MistDef;
  // Not together with captains: the strongest could be on their way
  readonly reserves?: ReservesDef;
  // The battle is lost as soon as the captain falls: the strongest of each side.
  // They begin with so much more shield. To be seen on the board only in three dimensions so far
  readonly captains?: { readonly shield: number };
  // Not together with a circle, captains or reserves: one way to win besides the usual one is enough. Such a place is not the same for
  // both sides any more, so it is not on offer where two people fight each other
  readonly task?: TaskDef;
};
// What else decides a battle on a drawn board, besides routing everybody (core/battle/task.ts)
export type TaskDef =
  // A guest comes with this side, and wins the battle for it on one of the hexes in the middle of the other edge. If the guest falls,
  // the battle is lost
  | { readonly kind: "escort"; readonly side: "attacker" | "defender"; readonly unit: string }
  // This side wins as soon as so many rounds are over and one of its squads still stands
  | { readonly kind: "hold"; readonly side: "attacker" | "defender"; readonly rounds: number }
  // This side wins as soon as the gate is gone. It stands at the edge behind the others, in a wall.
  // gate: an obstacle that `yields`
  | {
      readonly kind: "raze";
      readonly side: "attacker" | "defender";
      readonly gate: string;
      readonly wall: string;
    }
  // This side wins as soon as one of its squads brings this obstacle (`carried`) to the middle of its own edge. It stands in front of
  // the others
  | { readonly kind: "fetch"; readonly side: "attacker" | "defender"; readonly thing: string };
// After every so many rounds one terrain becomes the other everywhere on the board, and the other way round. Both have to be ground
// that everybody can stand on. Whoever stands where it hurts then pays at once
export type RhythmDef = { readonly every: number; readonly swap: readonly [string, string] };
// After every so many rounds a gust moves everybody `force` hexes, unless they defend, are `steady` or stand behind something.
// blows: the ways it takes, one after the other (0 = east, then on against the clock), each followed by its opposite, because the
// board is the same for both sides only when it is turned. Which of them comes first is a matter of chance
export type WindDef = { readonly every: number; readonly force: number; readonly blows: readonly number[] };
// The air is clear for so many rounds, then mist lies there for as many, and so on. While it does, no attack, ability or spell
// goes further than `sight` hexes, not even from high ground
export type MistDef = { readonly every: number; readonly sight: number };
// Of each side one of every `part` squads, the fastest, comes only when round `from` begins, in the middle of a long edge: the
// attackers at the one, the defenders at the other
export type ReservesDef = { readonly from: number; readonly part: number };
// Stones fall from the sky at the end of each round `from` … `until`: so many pairs of patches, from … to, each of so many
// hexes. They are announced when the round begins. harm: health it costs whoever is still there, a shield helps, armour does not.
// The ground turns into `to`, which everybody can stand on
export type StrikesDef = {
  readonly from: number;
  readonly until: number;
  readonly count: readonly [number, number];
  readonly size: readonly [number, number];
  readonly harm: number;
  readonly to: string;
};
// height: 1 = a hill, one level above everything else. Missing = level ground
export type BoardFeatureDef = {
  // Pairs, from … to: one for each side
  readonly count: readonly [number, number];
  // Hexes that hang together, from … to. Missing = one
  readonly size?: readonly [number, number];
  // Where it begins, counted from the edge of the side it belongs to: from 3, where nobody is deployed, to the middle.
  // No part of it is closer to an edge than the first number, but for a `stamp`, of which only the beginning counts
  readonly columns: readonly [number, number];
  // One hex in each row, across the way to the enemy. Missing = in any direction
  readonly upright?: true;
  // A straight line in any direction, with a free hex after each one
  readonly spaced?: true;
  // None of the same ground beside it, besides its own hexes. For seesaws, so that everybody sees which ends belong together
  readonly apart?: true;
} & (
  | {
      readonly terrain: string;
      readonly height?: 1;
      readonly obstacle?: undefined;
      // For currents: the terrain of the other half, which flows the other way
      readonly turned?: string;
      // An obstacle that stands where it begins, and in the other half where that one begins
      readonly carries?: string;
      readonly stamp?: undefined;
    }
  | {
      readonly obstacle: string;
      readonly terrain?: undefined;
      readonly height?: undefined;
      readonly turned?: undefined;
      readonly carries?: undefined;
      readonly stamp?: undefined;
    }
  | {
      // Hexes that always lie like this to each other, where chance would make nothing of them. `size` and what else says how they lie
      // does not matter then
      readonly stamp: readonly StampDef[];
      readonly terrain?: undefined;
      readonly obstacle?: undefined;
      readonly height?: undefined;
      readonly turned?: undefined;
      readonly carries?: undefined;
    }
);
// `at`: so many steps along q (to the right) and r (down to the right) from where the stamp begins. turned: what stands or lies there
// in the other half instead, for whatever has a direction
export type StampDef = {
  readonly at: readonly [number, number];
  readonly terrain?: string;
  readonly obstacle?: string;
  readonly height?: 1;
  readonly turned?: { readonly terrain?: string; readonly obstacle?: string };
};

// A kind of place on the world map that can be taken by entering it
export type OutpostDef = {
  readonly id: string;
  // For whoever holds it, every day
  readonly income: Amounts;
};

// Something to find on the world map (GAME_DESIGN §4.2). A hero who stands there picks one of two or three choices,
// then it is gone. Texts: "find.<id>", "find.<id>.text", and "find.<id>.<choice>" for the button
export type FindDef = { readonly id: string; readonly choices: readonly ChoiceDef[] };
// The player sees all of this before choosing
export type ChoiceDef = {
  readonly id: string;
  readonly cost?: Amounts;
  readonly give?: Amounts;
  // Percent of full health for hero and squads. `hurt` never takes the last point
  readonly heal?: number;
  readonly hurt?: number;
  // For hero and squads
  readonly experience?: number;
  // How many hexes around are explored
  readonly reveal?: number;
  // A squad that comes along: the unit for each faction
  readonly joins?: Readonly<Record<string, string>>;
};

// Something a city can have (GAME_DESIGN §4.5). It fills one of its slots for good
export type BuildingDef = {
  readonly id: string;
  readonly faction: string;
  readonly branch: "economy" | "military" | "lore";
  readonly cost: Amounts;
  // Mornings until it stands
  readonly days: number;
  // Another building that has to stand before
  readonly needs?: string;
  // Grows out of this building instead: needs it, fills no slot of its own, and only one can grow out of each
  readonly extends?: string;
  readonly income?: Amounts;
  // Units that can be hired here
  readonly recruits?: readonly string[];
  // Who defends the city because of this building, if not the first of those
  readonly militia?: string;
  // Percent of full health that whoever rests here gets back on top of the usual
  readonly heal?: number;
  // Hexes that the city sees further
  readonly sight?: number;
  // Movement points for every hero of the faction
  readonly march?: number;
};

// A world map to conquer (GAME_DESIGN §4). Written like the map of a battle, which it never is. Positions from 0.
export type WorldDef = MapDef & {
  // One for each faction that can be played here, in the order of their turns
  readonly starts: readonly WorldStartDef[];
  // What everyone begins with
  readonly purse: Amounts;
  // Whoever holds one holds the region around it
  readonly outposts: readonly { readonly outpost: string; readonly column: number; readonly row: number }[];
  // Free cities that belong to a neutral faction until somebody takes them. Guards on the same hex defend them
  readonly cities: readonly WorldCityDef[];
  // Whoever wants their hex has to beat them
  readonly guards: readonly WorldGuardDef[];
  // Where something can be found, also below guards
  readonly finds: readonly { readonly find: string; readonly column: number; readonly row: number }[];
  // The map for a battle, by the terrain it is fought for
  readonly grounds: Readonly<Record<string, string>>;
};
export type WorldCityDef = {
  // A neutral one
  readonly faction: string;
  readonly column: number;
  readonly row: number;
  readonly slots: number;
};
export type WorldGuardDef = {
  // A neutral one
  readonly faction: string;
  readonly column: number;
  readonly row: number;
  // Units by id, the strongest first: it stands for all of them on the map
  readonly squads: readonly string[];
  // For whoever beats them
  readonly reward?: Amounts;
  // They keep up with the attacker: others of their kinds join them until they have this percentage of the might of
  // that army. Missing = they stay as they are
  readonly match?: number;
};
// A world map that is drawn anew for every game, from a seed (core/world/draw.ts). Needs the text "world.<id>" like the
// hand-made ones
export type WorldRecipeDef = Pick<WorldDef, "id" | "purse" | "grounds"> & {
  readonly columns: number;
  readonly rows: number;
  // Where the starts can lie, in percent of columns and rows: one of these is chosen, and who gets which spot is a matter
  // of chance as well
  readonly layouts: readonly (readonly (readonly [number, number])[])[];
  // The ground from the lowest to the highest. `share`: how much of the map, compared with the others. Which of the
  // terrains lies where changes in wide patches
  readonly layers: readonly {
    readonly share: number;
    readonly height: number;
    readonly terrain: readonly string[];
  }[];
  readonly starts: readonly (Omit<WorldStartDef, "column" | "row"> & {
    // Below the city and around it
    readonly ground: string;
    readonly height: number;
    // Raises the land around, below 0 it sinks. Hills and hollows differ by up to 3000
    readonly lift: number;
  })[];
  // Each faction gets all of these. `way`: from their start, in hundredths of a day of their first hero
  readonly near: readonly (RecipePlace & { readonly way: readonly [number, number] })[];
  // About as far for everyone
  readonly middle: readonly RecipePlace[];
};
// One of the three, or only guards
export type RecipePlace = {
  readonly outpost?: string;
  readonly find?: string;
  readonly city?: Pick<WorldCityDef, "faction" | "slots">;
  readonly guard?: Omit<WorldGuardDef, "column" | "row">;
};
// Where the city of a faction stands. Its first hero waits there.
export type WorldStartDef = {
  readonly faction: string;
  readonly column: number;
  readonly row: number;
  // Of the city: how many buildings it can have, and those that stand already
  readonly slots: number;
  readonly buildings: readonly string[];
  readonly hero: string;
  // Units by id
  readonly squads: readonly string[];
};

// Needs the text "module.<name>": what this story calls it
export type ModuleDef = TerrainCycleDef | NeutralSpawnsDef | RitualDef;

// A second way to win: whoever holds enough of these outposts for long enough. Everyone hears of it and can stop it
export type RitualDef = {
  readonly module: "ritual";
  // Ids of outposts
  readonly outposts: readonly string[];
  readonly hold: number;
  // Mornings after the first one on which they are held
  readonly days: number;
};

// On a calendar everyone knows, low ground changes its terrain for some days and then changes back. Texts for the
// moments in which it does: "module.terrainCycle.begins" and "module.terrainCycle.ends"
export type TerrainCycleDef = {
  readonly module: "terrainCycle";
  // The day on which it happens for the first time, and how many days lie between two beginnings
  readonly first: number;
  readonly every: number;
  readonly days: number;
  // It reaches all ground up to this height. One level more after every `rise` times, up to `most`; missing = never
  readonly height: number;
  readonly rise?: number;
  readonly most?: number;
  // What becomes of each terrain, by id. Others stay as they are
  readonly to: Readonly<Record<string, string>>;
  // Percent of full health lost each morning by whoever stands there outside of an own city, never the last point.
  // Units with own moveCosts for the new terrain are at home there and lose nothing
  readonly harm: number;
};

// Whenever the terrain cycle ends, something to find lies on the ground it has changed, partly with neutral guards on
// it. What nobody has fetched is gone when the next cycle begins. Text for the morning: "module.neutralSpawns.appear"
export type NeutralSpawnsDef = {
  readonly module: "neutralSpawns";
  // How many places each time, and how many of them are guarded
  readonly count: number;
  readonly guarded: number;
  // Ids, one of them by chance for each place
  readonly finds: readonly string[];
  // A neutral one
  readonly faction: string;
  // The first time guards are the first of these, then the second …, at last always the last one. Units by id, the
  // strongest first
  readonly armies: readonly (readonly string[])[];
  // For whoever beats the guards
  readonly reward?: Amounts;
};

// A battle that can be chosen on its own: who stands where on which map. Positions as in the rows of the map, from 0.
export type BattleDef = {
  readonly id: string;
  readonly map: string;
  // Teaches one thing. Stands in the list of practice battles, in the order of the pack, and needs the text
  // "battle.<id>.lesson"
  readonly practice?: boolean;
  // To be won by the attackers in the first round, while the defenders only strike back, and without luck. Stands in the list of
  // puzzles instead. scripts/agent/puzzles.mjs says whether it can be solved. Needs the text "battle.<id>.lesson" as well
  readonly puzzle?: boolean;
  // Explains the game while it is played, step by step. Nothing has to be done: every step can be passed over, and the whole
  // battle left. In no list, but offered to whoever is new. The first one of a pack counts
  readonly guide?: readonly GuideStepDef[];
  // As in BoardDef
  readonly captains?: { readonly shield: number };
  readonly rhythm?: RhythmDef;
  readonly wind?: WindDef;
  readonly mist?: MistDef;
  // Not together with captains or a circle: one way to win besides the usual one is enough
  readonly task?: BattleTaskDef;
  // As in BoardDef, but around these hexes: each with its neighbours is a circle
  readonly circle?: {
    readonly points: number;
    readonly at: readonly { readonly column: number; readonly row: number }[];
  };
  // Of the defenders, by position from 0: they fight for the attackers as soon as this round begins, from the second on
  readonly turncoats?: { readonly round: number; readonly squads: readonly number[] };
  readonly attacker: BattleSideDef;
  readonly defender: BattleSideDef;
};
// What else decides a battle, besides routing everybody (core/battle/task.ts). Of either side
export type BattleTaskDef =
  // A guest comes with this side, as the last of its squads, and wins the battle for it on one of these hexes. If the guest falls, the
  // battle is lost
  | {
      readonly kind: "escort";
      readonly side: "attacker" | "defender";
      readonly to: readonly { readonly column: number; readonly row: number }[];
    }
  // This side wins as soon as so many rounds are over and one of its squads still stands
  | { readonly kind: "hold"; readonly side: "attacker" | "defender"; readonly rounds: number }
  // This side wins as soon as one of the obstacles that stand here is gone, whoever has done it
  | {
      readonly kind: "raze";
      readonly side: "attacker" | "defender";
      readonly at: readonly { readonly column: number; readonly row: number }[];
    }
  // This side wins as soon as one of its squads brings the only obstacle of the map that is `carried` to one of these hexes
  | {
      readonly kind: "fetch";
      readonly side: "attacker" | "defender";
      readonly to: readonly { readonly column: number; readonly row: number }[];
    };
// Needs the text "battle.<battle>.step.<id>"
export type GuideStepDef = {
  readonly id: string;
  // The command that shows the player has understood. Missing: there is only something to read
  readonly until?: "moveSquad" | "attack" | "useAbility" | "hitObstacle" | "endTurn";
  // Fields that light up meanwhile
  readonly at?: readonly { readonly column: number; readonly row: number }[];
};
export type BattleSideDef = {
  readonly faction: string;
  // Units and heroes by id
  // health: missing = unhurt. sunk: turns it has spent in quicksand already, where it begins (TerrainDef.sinks)
  readonly squads: readonly {
    readonly unit: string;
    readonly column: number;
    readonly row: number;
    readonly health?: number;
    readonly sunk?: number;
    // Only in a campaign (CampaignDef.people)
    readonly who?: string;
  }[];
};

// Battles one after the other, each harder than the last, without a world map (GAME_DESIGN §6). The player leads one of
// the armies and meets the others.
export type LadderDef = {
  readonly id: string;
  // Units of each faction by role: the same position is the same role everywhere
  readonly armies: Readonly<Record<string, readonly string[]>>;
  // victory: for each squad that is still standing after one. defeat: for everyone after one, and for whoever has fallen in a
  // victory, so that nobody gets stuck. deeds: what a squad gets on top of it after a victory
  readonly experience: { readonly victory: number; readonly defeat: number; readonly deeds?: LadderDeedsDef };
  // By faction: who leads it in battles with `boss`. Nobody can recruit them
  readonly bosses?: Readonly<Record<string, string>>;
  // Squads at most
  readonly limit: number;
  // What the player has at the beginning, and what a defeat brings, so that nobody gets stuck. Prices: `cost` of a unit
  readonly start: Amounts;
  readonly consolation: Amounts;
  // How hard the next battle shall be, chosen before each. The first one is the usual
  readonly challenges: readonly LadderChallengeDef[];
  readonly steps: readonly LadderStepDef[];
  // Percent of what a squad has cost so far that comes back when it is let go. Missing = everybody stays
  readonly refund?: number;
  // How two squads become one, and what. Missing = they never do
  readonly merges?: readonly LadderMergeDef[];
  // Roles that can only be recruited after so many victories, counted over all games. They join from battle `from` on
  // (1 = the first), besides the roles of the step. Enemies may have them at any time
  readonly unlocks?: readonly LadderUnlockDef[];
  // What can be bought for the squads, each piece once, from battle `from` on (1 = the first)
  readonly gear?: readonly { readonly item: string; readonly from: number }[];
  // The enemies train until they are a match for the army of the player. Needs `levels`. Missing = they come as the step says
  readonly balance?: LadderBalanceDef;
  // What squads on the highest rank go on learning. Missing = nothing
  readonly levels?: LadderLevelsDef;
  // From which level on squads learn from the `perks` of the story, and how many each at most. The points are a resource like
  // any other. Needs `levels`. Text "perks.from": where the points come from. Missing = they never do
  readonly perks?: { readonly level: number; readonly most: number };
  // The player takes one of `offers` heirlooms of the story before each of these battles (1 = the first) and at the beginning of each
  // division, `most` in all. Each once. Missing = none
  readonly heirlooms?: { readonly from: readonly number[]; readonly offers: number; readonly most: number };
  // By faction: proper names for the squads, the same in every language. Squads keep the position, so add only at the end.
  // At least `limit` of them. With names squads also remember their deeds. Missing = squads are only what they are
  readonly names?: Readonly<Record<string, readonly string[]>>;
  // Goals that a battle can fulfil, each once. They bring nothing else. Text: "badge.<id>". Missing = none
  readonly badges?: readonly BadgeDef[];
  // What an army may call itself once it has done so much in all its battles together. Text: "title.<id>". Missing = nothing
  readonly titles?: readonly LadderTitleDef[];
  // Another place and another faction for the next battle, to choose from battle `from` on and in every division, but not where
  // a boss is waiting. maps: with room for all enemies. Missing = one way only
  readonly ways?: { readonly from: number; readonly maps: readonly string[] };
  // What the player can stake something on before a battle. Missing = nothing
  readonly wagers?: LadderWagersDef;
  // What comes after the last battle, again and again with the same army. Missing = nothing
  readonly division?: LadderDivisionDef;
  // From this round on the edge of every board changes, ring by ring. Missing = never
  readonly closing?: ClosingDef;
  // What is different in all battles of a division, a law for each one in turn. They can be chosen in free battles too.
  // Text: "law.<id>" and "law.<id>.info". Missing = every division is like the others
  readonly laws?: readonly LadderLawDef[];
  // One of the laws holds in a single battle, in so many of 100, from battle `from` on (1 = the first) and in every division, there
  // besides the law of the division. Not where a boss is waiting. Missing = never
  readonly twists?: { readonly from: number; readonly chance: number };
  // How the enemies fight, for so many of 100 battles, from battle `from` on and in every division. Not where a boss is waiting.
  // Missing = they always come as the step says
  readonly doctrines?: {
    readonly from: number;
    readonly chance: number;
    readonly kinds: readonly LadderDoctrineDef[];
  };
  // Put on the board of a battle on top of its own things, from battle `from` on (1 = the first) and in every division, in so
  // many of 100 battles. features: obstacles with `loot`, for the purse of whoever wins the battle. Missing = never
  readonly treasure?: {
    readonly from: number;
    readonly chance: number;
    readonly features: readonly BoardFeatureDef[];
  };
  // One battle against wave after wave, with an army for the budget of `custom`. The next one comes when the last one is beaten, and
  // after `every` rounds in any case. rest: health for everybody who has cleared the field. first, more: what the first wave
  // costs, and each further one more. boss: every so many waves a leader comes too. places: one of them by chance. Needs `custom`
  // and `bosses`. Missing = none
  readonly onslaught?: {
    readonly waves: number;
    readonly every: number;
    readonly rest: number;
    readonly first: Amounts;
    readonly more: Amounts;
    readonly boss: number;
    // Boons to choose one from after each cleared wave, drawn from all of the story. Missing = none
    readonly boons?: number;
    readonly places: readonly string[];
  };
  // Factions can give their orders, once in each battle, from battle `from` on (1 = the first), in every division and in free
  // battles. Needs an order for every faction. From battle `choice` on the player chooses among those of the
  // faction, and the enemies can come with any of theirs. Missing = never
  readonly orders?: { readonly from: number; readonly choice: number };
  // Battles outside of the ladder, by size: any faction against any other, everywhere the ladder leads. Missing = none
  readonly free?: readonly LadderFreeDef[];
  // A puzzle for each day, a week after the other, from Monday (easy) to Sunday (hard), as in `core/puzzleCode.ts` without the last
  // part. Made by scripts/build/daily-puzzles.mjs. Missing = none
  readonly riddles?: readonly string[];
  // One more size: the player puts the army together, up to `limit` squads for this budget. It begins with `squads`. Prices: `cost`
  // of the units, all ranks before included, so every unit of the armies needs one. Needs `free`. Text: "free.<id>"
  readonly custom?: Pick<LadderFreeDef, "id" | "squads"> & { readonly budget: Amounts };
};
// best: for whoever has done the most damage. routed, helped: for each time. Never more than `most` in all
export type LadderDeedsDef = {
  readonly best: number;
  readonly routed: number;
  readonly helped: number;
  readonly most: number;
};
// Enemies shoved into a chasm, routed by the ground; hits warded off; leaders routed; the most enemies hit by a blast in one turn; the
// strongest blow
export type LadderTitleDef = {
  readonly id: string;
  readonly of: "chasm" | "ground" | "warded" | "leaders" | "blast" | "blow";
  readonly count: number;
};
// The catalogue of goals (core/ladderBadges.ts), all of them within one battle
export type BadgeDef = {
  readonly id: string;
  // How hard it is, 3 = the hardest. Its medal shows it. Missing = 1
  readonly grade?: 1 | 2 | 3;
  readonly goal: // Enemies: shoved into a chasm; hit by what goes off in one turn; hurt by one lever; routed by the ground; routed by
  // one squad
    | { readonly of: "chasm" | "blast" | "lever" | "ground" | "routed"; readonly count: number }
    // Ward off so many hits; so many points with one blow; win with somebody of this tier (`UnitDef.tier`)
    | { readonly of: "warded" | "blow" | "tier"; readonly count: number }
    // Rout a leader, win by points
    | { readonly of: "leader" | "circle" }
    // Win without losing anybody, or by the end of a round, against at least so many
    | { readonly of: "unhurt"; readonly foes: number }
    | { readonly of: "fast"; readonly rounds: number; readonly foes: number }
    // Win against so many more
    | { readonly of: "outnumbered"; readonly by: number }
    // Win the last battle of the series (0) or of this division
    | { readonly of: "finish"; readonly division: number };
};
// Offered from battle `from` on (1 = the first), so many at once, drawn from those that the board and the enemies allow. The
// prize is all that comes back, so more than the stake. Without "outnumbered", "tier" and "finish"
export type LadderWagersDef = {
  readonly from: number;
  readonly offers: number;
  readonly stake: Amounts;
  readonly goals: readonly LadderWagerDef[];
};
export type LadderWagerDef = BadgeDef & { readonly prize: Amounts };
// When the round `from` begins, the outermost ring of the board turns into `to`, with each further round the next one,
// up to the middle. `to` has `harm`, and everybody can stand on it. rage: percent that every attack, every answer and
// `to` itself do on top, so much more with each round from there on. Missing = none
export type ClosingDef = { readonly from: number; readonly to: string; readonly rage?: number };
// Both sides come with these, each with its own units, and with their leaders if `boss`. Text: "free.<id>"
export type LadderFreeDef = {
  readonly id: string;
  readonly squads: LadderStepDef["foes"];
  readonly boss?: true;
};
// At least one of them, always for both sides. shield: more at the beginning, for everybody. closing: instead of that of the
// ladder. features: put on every board after its own, as far as there is room
export type LadderLawDef = {
  readonly id: string;
  readonly shield?: number;
  /** So many more orders for each side, wherever there are any. */
  readonly orders?: number;
  /** Everybody begins without so many percent of their health. */
  readonly wounds?: number;
  /** Nobody can use an ability in their first turns, so many. */
  readonly silence?: number;
  readonly closing?: ClosingDef;
  // Not on boards that have stones of their own
  readonly strikes?: StrikesDef;
  // Not on boards that have a wind of their own
  readonly wind?: WindDef;
  // Not on boards that have mist of their own
  readonly mist?: MistDef;
  // Not on boards with captains or with reserves of their own
  readonly reserves?: ReservesDef;
  // Not on boards that have a rhythm of their own. The ground for it comes with `features`
  readonly rhythm?: RhythmDef;
  // Not on boards with captains of their own, with a circle or with reserves
  readonly captains?: { readonly shield: number };
  readonly features?: readonly BoardFeatureDef[];
};
// Roles instead of those of the step, in turn and from the highest rank down: as many enemies, but another plan. Text:
// "doctrine.<id>" and "doctrine.<id>.info", which says what helps against it. features: what the plan needs on the board, on
// top of its own things and in pairs like those
export type LadderDoctrineDef = {
  readonly id: string;
  readonly roles: readonly number[];
  readonly features?: readonly BoardFeatureDef[];
  // A quarter of the army for something else. numbers: they come a rank lower, and as many beginners with them. ranks: the lowest
  // quarter stays at home, and twice as many of the others come a rank higher
  readonly trade?: "numbers" | "ranks";
  // They come with the roles of the player's own army, whoever has the highest rank first. `roles` then does not matter
  readonly mirror?: true;
};
// Two squads of different roles become one of `role` on the rank `to`. A role that nobody can recruit is there for this only. If it
// can be recruited, that has to be open first
export type LadderMergeDef = {
  readonly role: number;
  readonly to: number;
  // Both have one of these roles and are at least on the rank `from`
  readonly of: readonly number[];
  readonly from: number;
  // One of the two has one of these. Missing = it does not matter who
  readonly with?: readonly number[];
  // Not before this battle (1 = the first). Missing = from the first on
  readonly battle?: number;
  readonly cost: Amounts;
};
// Each level comes by itself with so much experience, `more` with every one before it, up to `most`. It brings so much more shield
// at the beginning of each battle, and one of the `growths` of the story
export type LadderLevelsDef = {
  readonly experience: number;
  readonly more: number;
  readonly shield: number;
  readonly most: number;
};
// level: how many levels the enemies are higher with each division, the first one included. They have no upper limit.
// raised: percent of them that come one rank higher, with each division after the first
export type LadderDivisionDef = {
  readonly level: number;
  readonly raised: number;
  readonly steps: readonly LadderStepDef[];
  // For each division, the last entry for all after it: who has merged among the enemies. Each is one of these roles by chance and
  // takes the place of the one with the lowest rank. Missing = nobody
  readonly merged?: readonly (readonly (readonly number[])[])[];
};
// In every division, and before that from battle `from` on (1 = the first). percent: how strong the enemies are to be, measured by the army of
// the player. After each victory `victory` more, after each defeat `defeat` less, from `least` to `highest` on top of it. most: the highest level that
// they reach. each: between two people the weaker side hands out so many trainings
// to each of its squads at most. times: how many `growths` one of those is worth
export type LadderBalanceDef = {
  readonly from: number;
  readonly percent: number;
  readonly victory: number;
  readonly defeat: number;
  readonly least: number;
  readonly highest: number;
  readonly most: number;
  readonly each: number;
  readonly times: number;
};
export type LadderUnlockDef = { readonly role: number; readonly wins: number; readonly from: number };
// raised: percent of the enemies that come one rank higher, the lowest first, rounded down. Where that is nobody, only
// the usual one is offered. reward: percent of that of the step
export type LadderChallengeDef = { readonly id: string; readonly raised: number; readonly reward: number };
export type LadderStepDef = {
  // A map or a board
  readonly map: string;
  // It can be at one of these instead: drawn for each game and each division, and none of them twice while there are others.
  // Missing = always there
  readonly others?: readonly string[];
  // Roles that can be recruited from this battle on
  readonly joins: readonly number[];
  // For the victory
  readonly reward: Amounts;
  // The leader of the enemies comes too, besides `foes`. Needs `bosses`
  readonly boss?: true;
  // rank: 1 = as in `armies`, 2 = what that evolves into, …
  readonly foes: readonly { readonly role: number; readonly rank: number }[];
};

// Keys: "story.name", "<kind>.<id>", e.g. "terrain.sand". English is required, it stands in for missing languages.
export type TextTable = Readonly<Record<string, string>>;
export type StoryTexts = { readonly en: TextTable; readonly [language: string]: TextTable };

export type StoryLook = {
  readonly theme: Theme;
  // Look key → file in the pack's look/ folder. A key without a file gets a neutral token.
  readonly assets: Readonly<Record<string, string>>;
  // By look key, e.g. "unit.archer". Without one the squad is a neutral token.
  readonly figures?: Readonly<Record<string, FigureDef>>;
  // With them battles are shown in three dimensions. Then every unit and every obstacle needs a model
  readonly models?: ModelsLook;
  // Without them battles are silent
  readonly sounds?: SoundsLook;
  // Without it there is no music
  readonly music?: MusicLook;
};

// Colours as "#rrggbb": CSS and Phaser both read them
export type Colour = `#${string}`;
// What menus need. Buttons write `surface` on `accent`. `highlight` marks whose turn it is: unlike any faction or ground,
// always with a line in `text` around it.
export type ThemeBasics = {
  readonly font: string;
  readonly colours: Readonly<
    Record<"background" | "surface" | "text" | "muted" | "accent" | "highlight", Colour>
  >;
};
// What the ground is made of. Catalogue in view/textures.ts, the names also in scripts/lib/story-checks.mjs. Waves move
export type GroundTexture =
  "ripples" | "waves" | "cracks" | "plates" | "branches" | "stones" | "reeds" | "barbs";
export type TerrainLook = {
  readonly fill: Colour;
  // Edges, contour lines and the dark strokes of the texture
  readonly line: Colour;
  // Missing = smooth
  readonly texture?: GroundTexture;
  // The rest only in three dimensions. Mirrors the sky
  readonly shiny?: true;
  // What it looks like from close by. Missing = grains and blotches
  readonly surface?: Surface;
  // A second colour, in wide patches that run over several hexes. Missing = a little of `line`
  readonly other?: Colour;
  // Small things on it. Missing = those of the texture
  readonly grows?: readonly Growth[];
  // Colours of flowers and crystals
  readonly bloom?: readonly Colour[];
};
// Catalogue in view3d/surfaces.ts
export type Surface =
  | "plain"
  | "blades"
  | "clumps"
  | "slabs"
  | "cobbles"
  | "crust"
  | "embers"
  | "floes"
  | "drifted"
  | "soft"
  | "boards"
  | "mesh";
// Catalogue in view3d/growth.ts
export type Growth =
  | "reeds"
  | "tufts"
  | "flowers"
  | "stones"
  | "pebbles"
  | "barbs"
  | "branches"
  | "bushes"
  | "mounds"
  | "crystals";
export type Theme = ThemeBasics & {
  // By terrain id and faction id
  readonly terrain: Readonly<Record<string, TerrainLook>>;
  // `away`: what the enemy wears instead if both sides of a battle are of this people. As unlike `colour` as possible. `like`: the
  // people that its members are of, if it is no people of its own
  readonly factions: Readonly<
    Record<
      string,
      {
        readonly colour: Colour;
        readonly away?: Colour;
        readonly like?: string;
        // A sign, drawn around the middle with 9 to each side. Missing: that of `like`, or none
        readonly crest?: string;
      }
    >
  >;
  // By id of the resource: a sign for prices, drawn in 24 × 24. Missing: its name
  readonly resources?: Readonly<Record<string, { readonly colour: Colour; readonly path: string }>>;
};

export type CampaignEntry = Pick<StoryIndexEntry, "id" | "name" | "intro">;

// stories/index.json: enough for a menu, without loading a story
export type StoryIndexEntry = {
  readonly id: string;
  readonly version: string;
  // By language
  readonly name: Readonly<Record<string, string>>;
  readonly intro: Readonly<Record<string, string>>;
  readonly theme: ThemeBasics;
  // Stories told in battles, each with a card of its own
  readonly campaigns?: readonly CampaignEntry[];
  // Folder of story.json and its files, relative to stories/. Contains a hash, so it can be cached for good.
  readonly path: string;
};
