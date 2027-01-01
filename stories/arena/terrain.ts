import type { ObstacleDef, TerrainDef } from "../../src/story/types.ts";
import { armies } from "./factions/units.ts";

/** Its place in each army. */
const CHAMPION = 4;

// Each kind of ground comes with a slow one that gives a little cover
export const terrain = [
  { id: "grass", moveCost: 1 },
  { id: "mud", moveCost: 2 },
  { id: "flagstone", moveCost: 1 },
  { id: "rubble", moveCost: 2, cover: 25 },
  { id: "ash", moveCost: 1 },
  { id: "cinders", moveCost: 2 },
  { id: "sand", moveCost: 1 },
  { id: "dunes", moveCost: 2, cover: 25 },
  // Slow, because whoever crosses it on foot takes care where to step
  { id: "spikes", moveCost: 2, harm: 8 },
  // Spikes that are down: a lever brings them up, and lets those that are up down
  { id: "grate", moveCost: 1 },
  { id: "snow", moveCost: 1 },
  { id: "drifts", moveCost: 2, cover: 25 },
  // Whoever is shoved onto it slides on, over the edge if there is one
  { id: "ice", moveCost: 1, slippery: true, melts: "shallows" },
  // Only from a tub. As slippery as ice, and it stays that way
  { id: "soap", moveCost: 1, slippery: true },
  // Only from a keg of it. As slippery as ice, until the smallest fire turns all of it into one
  { id: "oil", moveCost: 1, slippery: true, burns: { to: "ash", harm: 7, rounds: 1 } },
  // Nothing burns in it, lightning strikes everybody who stands in the same water, and fire turns it into steam: no place to shoot from
  { id: "shallows", moveCost: 1, wet: true, steams: true },
  // Dries up as soon as it has helped somebody: whoever comes first, or needs it most?
  { id: "spring", moveCost: 1, wet: true, steams: true, mends: { amount: 10, to: "moss" } },
  { id: "moss", moveCost: 1 },
  // One gift each, a colour for each kind: worth a detour, but only one step out of the way of an enemy
  { id: "rune-shield", moveCost: 1, grants: { use: "shield", amount: 12, to: "dead-rune" } },
  { id: "rune-might", moveCost: 1, grants: { use: "rouse", percent: 100, to: "dead-rune" } },
  { id: "rune-ward", moveCost: 1, grants: { use: "ward", hits: 1, to: "dead-rune" } },
  { id: "dead-rune", moveCost: 1, spent: true },
  // Where every blow counts for more, on either side: strike from it, or wait until somebody has to stand in it
  { id: "red-sand", moveCost: 1, fierce: 30 },
  // On the hills
  { id: "heath", moveCost: 1 },
  { id: "thicket", moveCost: 2, cover: 25 },
  // Takes one place after the other, but only on grass: stone paths stay free, and a fire clears all of it at once
  {
    ...{ id: "brambles", moveCost: 2, harm: 5, spreads: { every: 2, onto: "grass" } },
    burns: { to: "ash", harm: 5, rounds: 1 },
  },
  // Over a chasm, and rotten: they carry whoever ends a turn there once, and the next one falls
  { id: "planks", moveCost: 1, gives: "splinters" },
  { id: "splinters", moveCost: 1, gives: "abyss" },
  // Two kinds, so that everybody sees which belong together
  { id: "moon-gate", moveCost: 1, leads: true },
  { id: "sun-gate", moveCost: 1, leads: true },
  // Four ways, so that a river can wind. Whoever ends a turn in it is taken along: closer to the enemy, or over an edge
  { id: "stream-east", moveCost: 1, wet: true, steams: true, flows: { to: 0, distance: 2 } },
  { id: "stream-west", moveCost: 1, wet: true, steams: true, flows: { to: 3, distance: 2 } },
  { id: "stream-up", moveCost: 1, wet: true, steams: true, flows: { to: 1, distance: 2 } },
  { id: "stream-down", moveCost: 1, wet: true, steams: true, flows: { to: 4, distance: 2 } },
  // Dry until a dam breaks. The arrows say already where the water will go
  { id: "bed-up", moveCost: 1, fills: "stream-up" },
  { id: "bed-down", moveCost: 1, fills: "stream-down" },
  // They show where a cart will go. Whoever stands on them is in its way
  { id: "cart-rails", moveCost: 1, guides: true },
  // Two hexes with one plank over them. Three hexes are over anybody's head, and into any hole behind them
  { id: "swing-board", moveCost: 1, tosses: 3 },
  // Quiet, or it comes down. Less than a blow, but for everybody in its way at once, and out of the snow it is a long walk
  {
    id: "snowfield-down",
    moveCost: 1,
    slips: { to: 5, distance: 3, harm: 6, leaves: "snow", buries: "drifts" },
  },
  {
    id: "snowfield-up",
    moveCost: 1,
    slips: { to: 2, distance: 3, harm: 6, leaves: "snow", buries: "drifts" },
  },
  // Over a chasm, and only two ropes hold it: a short cut for whoever trusts everybody near its posts
  { id: "rope-bridge", moveCost: 1, hangs: "abyss" },
  // One round still, one round boiling, then it throws. Only one hex, but nobody can defend against it, and the round is theirs to use
  { id: "geyser-east", moveCost: 1, spouts: { to: 0, next: "geyser-east-hot" } },
  { id: "geyser-east-hot", moveCost: 1, spouts: { to: 0, next: "geyser-east", blows: true } },
  { id: "geyser-west", moveCost: 1, spouts: { to: 3, next: "geyser-west-hot" } },
  { id: "geyser-west-hot", moveCost: 1, spouts: { to: 3, next: "geyser-west", blows: true } },
  // Three turns, and it swallows whoever is still there. Nobody walks more slowly at first: it is wide that makes it dangerous
  { id: "quicksand", moveCost: 1, sinks: 2 },
  // Where a stone has come down: slow, but whoever crouches in it is harder to hit
  { id: "crater", moveCost: 2, cover: 25 },
  // Where the arena closes in (`closing` in arenas.ts)
  { id: "lava", moveCost: 1, harm: 7 },
  // Only around a leader who is nearly beaten (factions/bosses.ts)
  { id: "webs", moveCost: 3 },
  { id: "graves", moveCost: 1, harm: 5 },
  { id: "abyss", moveCost: null, chasm: true },
  { id: "deep-water", moveCost: null, chasm: true },
  { id: "raft-east", moveCost: 1, floats: { to: 0, distance: 2, over: "deep-water", back: "raft-west" } },
  { id: "raft-west", moveCost: 1, floats: { to: 3, distance: 2, over: "deep-water", back: "raft-east" } },
] satisfies TerrainDef[];

/** What a totem becomes when either side wins it. */
const totems = { attacker: "totem-left", defender: "totem-right" };

export const obstacles = [
  { id: "barrel", roll: 4, blast: { radius: 1, attack: 14, burn: { harm: 5, rounds: 1 } } },
  // As much as a keg, but only in three turns, and neither armour nor a shield helps. So the healers have something to do
  { id: "cauldron", roll: 3, blast: { radius: 1, attack: 0, poison: { amount: 4, turns: 3 } } },
  // Less than a keg on dry ground, where nobody would want it. In water it reaches a whole pond
  { id: "storm-jar", roll: 4, blast: { radius: 1, attack: 12, shocks: true } },
  // Hurts nobody, but whoever stands in it reaches no further than their neighbours: archers have to move
  { id: "smoke-pot", roll: 4, blast: { radius: 1, attack: 0, smokes: 1 } },
  // Reverses the order. Slow peoples want it turned, quick ones want it back
  { id: "hourglass", sands: { leaves: "hourglass-turned" } },
  { id: "hourglass-turned", sands: { leaves: "hourglass", backwards: true } },
  // Nobody is hurt by it. It fetches an archer out of the last row, and puts whoever has touched it there instead
  { id: "swap-stone", swaps: 6 },
  // As much as a weak blow, but at anybody on the board: first somebody has to be the nearest one. Two needles each
  { id: "voodoo-doll", pricks: { harm: 8, leaves: "voodoo-doll-worn" } },
  { id: "voodoo-doll-worn", pricks: { harm: 8 } },
  // A little less than a banner and further, and only for those who have won it
  { id: "totem", serves: { radius: 2, rallies: 20, turns: totems } },
  { id: "totem-left", serves: { radius: 2, rallies: 20, side: "attacker", turns: totems } },
  { id: "totem-right", serves: { radius: 2, rallies: 20, side: "defender", turns: totems } },
  // Harder and wider than a keg, but not before the round is over: whoever has had their turn cannot get away any more
  { id: "bomb", roll: 4, blast: { radius: 2, attack: 16 }, fuse: { lights: "bomb-lit" } },
  { id: "bomb-lit", roll: 4, blast: { radius: 2, attack: 16 }, fuse: {} },
  // It hardly hurts. What counts is the ice it leaves: a slide towards whatever lies behind it, and it puts out every fire
  { id: "frost-pot", roll: 4, blast: { radius: 1, attack: 7, to: "ice" } },
  // It hurts nobody until somebody brings fire: then it is worse than any keg, and nobody has to be hit for it
  { id: "oil-keg", roll: 4, blast: { radius: 1, attack: 0, to: "oil" } },
  // Less than a blow from close by, half as much again as one from five hexes away. It stays, so both sides want it on their side
  { id: "boulder", roll: 5, rams: { attack: 5, gains: 3, force: 1 } },
  // Less than a boulder as long as it is small, more once it has been rolled twice, and then it is gone. Whoever makes it bigger spends
  // a turn on it and leaves it closer to the others
  {
    ...{ id: "snowball", roll: 4, breaks: true },
    ...{ rams: { attack: 5, gains: 1, force: 1 }, swells: { into: "snowball-large" } },
  },
  {
    ...{ id: "snowball-large", roll: 5, breaks: true },
    ...{ rams: { attack: 9, gains: 2, force: 1 }, swells: { into: "snowball-giant" } },
  },
  {
    ...{ id: "snowball-giant", roll: 6, breaks: true },
    ...{ rams: { attack: 13, gains: 2, force: 2 }, swells: {} },
  },
  // As much as a weak keg, but as wide as a bomb. Nobody can put it out or push it away: what counts is whose hit is the third one, and
  // archers can do that from outside
  { id: "dragon-asleep", dozes: { radius: 2, leaves: "dragon-restless" } },
  { id: "dragon-restless", dozes: { radius: 2, leaves: "dragon-waking" } },
  {
    id: "dragon-waking",
    dozes: { radius: 2, leaves: "dragon-asleep", breath: { attack: 12, burn: { harm: 5, rounds: 1 } } },
  },
  // A little less than a keg, and whoever climbs in stands among the enemies afterwards. Two charges each
  { id: "circus-cannon", hurls: { reach: 5, attack: 10, leaves: "circus-cannon-last" } },
  { id: "circus-cannon-last", hurls: { reach: 5, attack: 10, leaves: "circus-cannon-empty" } },
  { id: "circus-cannon-empty" },
  // As much as a blow. Whoever feeds it opens the way for all the others, for this round and the next. Fire makes an end of it
  { id: "snapjaw", snaps: { harm: 9, leaves: "snapjaw-full" }, burns: { harm: 5, rounds: 1 } },
  { id: "snapjaw-full", digests: "snapjaw-peckish", burns: { harm: 5, rounds: 1 } },
  { id: "snapjaw-peckish", digests: "snapjaw", burns: { harm: 5, rounds: 1 } },
  // No more than a scratch, but nobody else pushes that far. Twice, and then it is only a box
  { id: "jack-box", punches: { reach: 2, attack: 9, force: 4, leaves: "jack-box-last" } },
  { id: "jack-box-last", punches: { reach: 2, attack: 9, force: 4, leaves: "jack-box-sprung" } },
  { id: "jack-box-sprung" },
  // Two blows for nothing are a lot, so the second one costs the place beside it as well
  { id: "scapegoat", spares: { leaves: "scapegoat-cross" } },
  { id: "scapegoat-cross", spares: { butts: 2 } },
  // A turn for a turn, so it pays off against somebody strong. Three cakes, and the last one is a race
  { id: "cake-stand", pelts: { reach: 4, leaves: "cake-stand-two" } },
  { id: "cake-stand-two", pelts: { reach: 4, leaves: "cake-stand-one" } },
  { id: "cake-stand-one", pelts: { reach: 4, leaves: "cake-stand-empty" } },
  { id: "cake-stand-empty" },
  // Once, but for everybody in the line, and the soap stays: afterwards every push goes further there
  { id: "wash-tub", spills: { reach: 3, to: "soap" } },
  // A weak blow, but at everybody on its way, as often as somebody gives their turn for it, and nobody can strike back
  { id: "boomerang-rack", loops: { side: 3, attack: 9 } },
  // Half as much again as a healer gives, for a whole turn in which anybody can come along. Two can sleep in it, then the springs are out
  { id: "camp-bed", naps: { heals: 14, leaves: "camp-bed-rumpled" } },
  { id: "camp-bed-rumpled", naps: { heals: 14, leaves: "camp-bed-broken" } },
  { id: "camp-bed-broken" },
  // It fetches one archer, or drops one knight into whatever lies between. Two casts, for both sides
  { id: "fishing-rod", reels: { reach: 6, leaves: "fishing-rod-worn" } },
  { id: "fishing-rod-worn", reels: { reach: 6, leaves: "fishing-rod-snapped" } },
  { id: "fishing-rod-snapped" },
  // Three times five past any armour for one turn: a lot against iron, little against whoever falls with one blow anyway
  { id: "chilli-pot", spices: { attacks: 3, harm: 5, leaves: "chilli-pot-low" } },
  { id: "chilli-pot-low", spices: { attacks: 3, harm: 5, leaves: "chilli-pot-empty" } },
  { id: "chilli-pot-empty" },
  { id: "wall", shelter: 50 },
  // All that is made of wood burns down, and whoever stands beside it has to leave
  { id: "palisade", shelter: 50, burns: { harm: 5, rounds: 1 } },
  { id: "crates", breaks: true, burns: { harm: 5, rounds: 1 } },
  // Three blows, or one keg. Only where a battle is about it
  { id: "oak-gate", yields: { leaves: "oak-gate-cracked" } },
  { id: "oak-gate-cracked", yields: { leaves: "oak-gate-splintered" } },
  { id: "oak-gate-splintered", yields: {} },
  // Nobody breaks it and nobody hides behind it: it is there to be fetched
  { id: "clan-colours", carried: true },
  { id: "pillar", shelter: 25 },
  // Not on any board: dwarves raise it between enemies and their friends (factions/units.ts), and a round later it crumbles
  { id: "rocks", shelter: 50, breaks: true },
  // As much as a blow, and nobody needs to stand on the right side of a chasm for it
  { id: "thorn-post", crash: 9, burns: { harm: 5, rounds: 1 } },
  // Over everybody's head and back: it hurts nobody, but what lies behind whoever shoves counts now as well
  { id: "spring-cap", bounces: 3 },
  // As much as a keg, on two hexes in a line. Two of them with a hex between are a trap for whoever stands there
  { id: "loose-column", shelter: 25, topples: { reach: 2, attack: 14 } },
  // Two turns each. Only one hex, but for everybody around at once: into the spikes, out of a row, or oneself out of reach
  { id: "turntable", spins: { leaves: "turntable-last" } },
  { id: "turntable-last", spins: { leaves: "turntable-stuck" } },
  { id: "turntable-stuck" },
  // Once in a battle, for all beds at once. A keg does it from afar
  { id: "river-dam", holds: true },
  // Once, and the way across is gone with it. Whoever cuts has to stand beside it, where the enemy comes from as well
  { id: "bridge-post", tethers: true },
  { id: "sun-lamp-east", shines: { to: 0, harm: 5 } },
  { id: "sun-lamp-west", shines: { to: 3, harm: 5 } },
  { id: "mirror-up", mirrors: { axis: 1, next: "mirror-down" } },
  { id: "mirror-down", mirrors: { axis: 5, next: "mirror-up" } },
  // Less than a blow from close by, but for everybody on the rails, and off them again. It stays, and goes back the same way
  { id: "mine-cart", rides: { attack: 6, gains: 2 } },
  // Less than poison in one turn, but it does not end by itself: a way through water does it, or somebody else who is nearer when one falls
  { id: "beehive", swarms: 3 },
  { id: "spike-lever", lever: ["grate", "spikes"] },
  // Two bolts each, a little more than a blow for everybody in the line. Made of wood: a burning keg takes it from both
  { id: "ballista", fires: { reach: 5, attack: 13, leaves: "ballista-last" }, burns: { harm: 5, rounds: 1 } },
  {
    ...{ id: "ballista-last", burns: { harm: 5, rounds: 1 } },
    fires: { reach: 5, attack: 13, leaves: "ballista-empty" },
  },
  { id: "ballista-empty", burns: { harm: 5, rounds: 1 } },
  // As much as a blow from the flank. Cloth and wood: whoever cannot get there burns it down
  { id: "war-banner", rallies: 25, burns: { harm: 5, rounds: 1 } },
  // Half of what a spring gives, but every turn: worth holding, and worth burning down
  { id: "heal-tree", shelter: 25, soothes: 5, burns: { harm: 5, rounds: 1 } },
  // Two strokes each. It hurts nobody by itself: what counts is what lies behind those around it
  { id: "gong", booms: { radius: 2, force: 2, leaves: "gong-last" } },
  { id: "gong-last", booms: { radius: 2, force: 2, leaves: "gong-cracked" } },
  { id: "gong-cracked" },
  // Two calls each. It brings enemies into reach, over spikes and holes, or into a heap for a keg
  { id: "lodestone", booms: { radius: 3, force: 2, leaves: "lodestone-last", pulls: true } },
  { id: "lodestone-last", booms: { radius: 3, force: 2, leaves: "lodestone-spent", pulls: true } },
  { id: "lodestone-spent" },
  // Champions, so that a turn without a blow is worth it, but hurt and only from the next round on
  {
    id: "cage",
    captive: {
      units: Object.fromEntries(
        Object.entries(armies).map(([faction, roles]) => [faction, roles[CHAMPION] ?? ""]),
      ),
      health: 60,
    },
  },
  // Only where the tournament puts them (`treasure` in arenas.ts)
  { id: "chest", loot: { gems: 2 } },
] satisfies ObstacleDef[];
