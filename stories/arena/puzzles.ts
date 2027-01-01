// Puzzles: to be won in a single round, without luck and without a turn of the enemy. Found with
// `npm run puzzles -- --find <map>`, which also says whether all of them can still be solved after a rule or a unit has changed.
// From easy to hard.
import type { BattleDef, MapDef } from "../../src/story/types.ts";

/** Several puzzles share the ground and differ in what stands on it. */
const grounds = {
  edge: {
    legend: { f: "flagstone", x: "abyss", r: "rubble" },
    rows: [
      "f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 r0 f0 f0 f0 x0 f0",
      "f0 f0 f0 f0 f0 f0 x0 f0",
      "f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 r0 f0 x0 f0 f0 r0 f0",
      "f0 f0 f0 f0 f0 f0 x0 x0",
    ],
  },
  ice: {
    legend: { s: "snow", i: "ice", x: "abyss" },
    rows: [
      "s0 s0 s0 i0 i0 i0 s0 s0",
      "s0 s0 i0 i0 i0 i0 i0 x0",
      "s0 s0 s0 i0 i0 i0 i0 s0",
      "s0 s0 i0 i0 i0 i0 i0 s0",
      "s0 s0 s0 i0 i0 i0 x0 x0",
      "s0 s0 s0 s0 i0 s0 s0 s0",
    ],
  },
  lever: {
    legend: { d: "sand", r: "grate", p: "spikes" },
    rows: [
      "d0 d0 d0 d0 r0 r0 d0 d0",
      "d0 d0 d0 r0 r0 r0 r0 d0",
      "d0 d0 d0 d0 r0 d0 r0 d0",
      "d0 d0 d0 r0 r0 d0 d0 d0",
      "d0 d0 d0 d0 p0 p0 r0 d0",
      "d0 d0 d0 d0 d0 p0 d0 d0",
    ],
  },
  gates: {
    legend: { g: "moss", m: "moon-gate", x: "abyss", t: "thicket" },
    rows: [
      "g0 g0 g0 g0 x0 g0 g0 g0",
      "g0 g0 m0 g0 x0 g0 m0 g0",
      "g0 g0 g0 g0 x0 g0 g0 g0",
      "g0 g0 g0 g0 x0 g0 g0 x0",
      "g0 t0 g0 g0 g0 g0 t0 g0",
      "g0 g0 g0 g0 x0 g0 g0 g0",
    ],
  },
  // Whoever is shoved into the water does not stay where the shove ends
  river: {
    legend: { g: "moss", d: "stream-down", e: "stream-east", u: "stream-up", x: "abyss", t: "thicket" },
    rows: [
      "g0 g0 g0 x0 d0 g0 g0 g0",
      "g0 g0 g0 g0 d0 g0 u0 g0",
      "g0 e0 e0 g0 d0 g0 u0 g0",
      "g0 g0 g0 g0 d0 g0 u0 g0",
      "g0 t0 g0 g0 x0 g0 g0 g0",
      "g0 g0 g0 g0 g0 e0 e0 x0",
    ],
  },
  // The first one cracks it, the next one falls
  boards: {
    legend: { f: "flagstone", p: "planks", s: "splinters", x: "abyss", r: "rubble" },
    rows: [
      "f0 f0 f0 p0 s0 f0 f0 f0",
      "f0 f0 p0 p0 s0 s0 f0 f0",
      "f0 r0 f0 f0 f0 p0 p0 f0",
      "f0 f0 f0 s0 x0 f0 s0 f0",
      "f0 f0 r0 p0 s0 f0 f0 f0",
      "f0 f0 f0 f0 f0 p0 s0 f0",
    ],
  },
  powder: {
    legend: { a: "ash", c: "cinders" },
    rows: [
      "a0 a0 a0 a0 a0 a0 a0 a0",
      "a0 a0 c0 a0 a0 c0 a0 a0",
      "a0 a0 a0 a0 a0 a0 a0 a0",
      "a0 a0 a0 a0 c0 a0 a0 a0",
      "a0 c0 a0 a0 a0 a0 a0 a0",
      "a0 a0 a0 a0 a0 a0 a0 a0",
    ],
  },
  // Two pairs of gates: which one leads where it helps?
  doors: {
    legend: { g: "moss", m: "moon-gate", s: "sun-gate", x: "abyss", t: "thicket" },
    rows: [
      "g0 s0 g0 g0 x0 g0 g0 g0",
      "g0 g0 g0 x0 x0 g0 m0 g0",
      "g0 g0 m0 g0 x0 g0 g0 x0",
      "g0 g0 g0 g0 x0 x0 g0 g0",
      "g0 t0 g0 g0 g0 x0 s0 g0",
      "g0 g0 g0 g0 t0 g0 g0 g0",
    ],
  },
  // Over the ice into the water, and with the water over the edge
  floes: {
    legend: { s: "snow", i: "ice", d: "stream-down", e: "stream-east", x: "abyss", r: "drifts" },
    rows: [
      "s0 s0 s0 i0 i0 d0 s0 s0",
      "s0 s0 i0 i0 i0 d0 i0 s0",
      "s0 r0 s0 i0 d0 i0 i0 s0",
      "s0 s0 s0 i0 d0 i0 i0 x0",
      "s0 s0 i0 i0 x0 s0 r0 s0",
      "s0 s0 s0 e0 e0 x0 s0 s0",
    ],
  },
  // Spikes that rise where a gate lets people out
  cellar: {
    legend: { d: "sand", r: "grate", p: "spikes", m: "moon-gate", x: "abyss" },
    rows: [
      "d0 d0 d0 d0 r0 r0 d0 d0",
      "d0 m0 d0 r0 r0 d0 r0 d0",
      "d0 d0 d0 d0 p0 r0 m0 r0",
      "d0 d0 d0 r0 r0 d0 r0 d0",
      "d0 d0 d0 d0 x0 p0 r0 d0",
      "d0 d0 d0 d0 x0 d0 d0 d0",
    ],
  },
  // Ways to stand in a line, and a chasm that a bolt flies over
  range: {
    legend: { f: "flagstone", x: "abyss", r: "rubble", p: "spikes" },
    rows: [
      "f0 f0 f0 f0 f0 p0 f0 f0",
      "f0 f0 r0 f0 f0 f0 f0 x0",
      "f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 p0",
      "f0 r0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 p0 f0 x0 f0",
    ],
  },
  // Narrow ground between two chasms: whoever flies far falls
  terrace: {
    legend: { f: "flagstone", x: "abyss", r: "rubble", p: "spikes" },
    rows: [
      "f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 x0",
      "f0 r0 f0 f0 f0 f0 f0 x0",
      "f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 x0 f0 f0 p0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0",
    ],
  },
  // Open, with little to hide behind
  parade: {
    legend: { h: "heath", t: "thicket", x: "abyss" },
    rows: [
      "h0 h0 h0 h0 h0 t0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 t0 h0 h0 h0 h0 h0 x0",
      "h0 h0 h0 h0 h0 h0 t0 h0",
      "h0 h0 h0 x0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0",
    ],
  },
  // All that hangs together burns at once, and somebody stands in it
  hedges: {
    legend: { g: "grass", b: "brambles", f: "flagstone", x: "abyss" },
    rows: [
      "g0 g0 g0 g0 b0 b0 g0 g0",
      "g0 g0 g0 b0 b0 g0 g0 f0",
      "g0 g0 f0 f0 g0 g0 b0 b0",
      "g0 g0 f0 g0 g0 x0 b0 g0",
      "g0 g0 g0 b0 b0 g0 g0 g0",
      "g0 g0 g0 g0 b0 g0 f0 x0",
    ],
  },
  // Webs in the way: not everybody gets everywhere
  den: {
    legend: { f: "flagstone", w: "webs", x: "abyss", r: "rubble" },
    rows: [
      "f0 f0 f0 f0 w0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 w0 f0",
      "f0 r0 f0 w0 f0 f0 f0 x0",
      "f0 f0 f0 f0 f0 w0 f0 f0",
      "f0 f0 w0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 r0 f0",
    ],
  },
  // Long lines for whatever rolls, and an edge at the end of some of them
  quarry: {
    legend: { d: "sand", x: "abyss", r: "rubble" },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 x0",
      "d0 d0 r0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 x0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 x0",
      "d0 r0 d0 d0 x0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  },
  // Whoever stands on the red sand takes more, and gives more
  pit: {
    legend: { d: "sand", e: "red-sand", x: "abyss", r: "rubble" },
    rows: [
      "d0 d0 d0 e0 e0 d0 d0 d0",
      "d0 d0 r0 d0 e0 e0 d0 x0",
      "d0 d0 d0 e0 e0 d0 d0 d0",
      "d0 d0 d0 d0 e0 e0 r0 d0",
      "d0 d0 d0 e0 d0 d0 e0 d0",
      "d0 r0 d0 d0 d0 x0 d0 d0",
    ],
  },
  // Two ponds: lightning finds everybody in the same one
  ponds: {
    legend: { g: "moss", a: "shallows", x: "abyss", t: "thicket" },
    rows: [
      "g0 g0 g0 g0 a0 a0 g0 g0",
      "g0 g0 g0 a0 a0 a0 g0 x0",
      "g0 t0 g0 g0 g0 a0 g0 g0",
      "g0 g0 g0 g0 g0 g0 a0 a0",
      "g0 g0 g0 a0 g0 a0 a0 g0",
      "g0 g0 a0 a0 g0 g0 g0 g0",
    ],
  },
  // Holes and spikes one hex away from wherever a wheel can stand
  wheelyard: {
    legend: { f: "flagstone", x: "abyss", p: "spikes" },
    rows: [
      "f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 p0 f0",
      "f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 p0 f0 f0 f0 f0 x0",
      "f0 f0 f0 f0 x0 f0 f0 f0",
    ],
  },
  // Dry beds: they end where nobody wants to be carried to
  valley: {
    legend: { g: "moss", d: "bed-down", u: "bed-up", x: "abyss" },
    rows: [
      "g0 g0 g0 g0 d0 g0 x0 g0",
      "g0 g0 g0 d0 d0 g0 u0 g0",
      "g0 g0 g0 d0 d0 g0 u0 g0",
      "g0 g0 g0 d0 d0 g0 u0 g0",
      "g0 g0 g0 x0 x0 g0 u0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0",
    ],
  },
  // One track with a bend at each end of the straight, and a hole ahead of both
  mineyard: {
    legend: { m: "moss", r: "cart-rails", x: "abyss" },
    rows: [
      "m0 m0 m0 m0 m0 m0 r0 m0",
      "m0 m0 m0 m0 m0 m0 r0 m0",
      "m0 x0 r0 r0 r0 r0 r0 x0",
      "m0 r0 m0 m0 m0 m0 m0 m0",
      "m0 r0 m0 m0 x0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0",
    ],
  },
  // Three seesaws that point in different directions
  fairground: {
    legend: { g: "grass", w: "swing-board", x: "abyss", p: "spikes" },
    rows: [
      "g0 g0 g0 g0 g0 x0 g0 g0",
      "g0 g0 w0 w0 g0 g0 x0 g0",
      "g0 g0 g0 g0 g0 w0 g0 g0",
      "g0 g0 g0 g0 g0 w0 g0 g0",
      "g0 w0 w0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 x0 p0 g0 g0",
    ],
  },
  // Two bridges side by side, and one post can hold both
  canyon: {
    legend: { h: "heath", b: "rope-bridge", x: "abyss" },
    rows: [
      "h0 h0 h0 x0 x0 h0 h0 h0",
      "h0 h0 h0 x0 x0 h0 h0 h0",
      "h0 h0 h0 b0 b0 h0 h0 h0",
      "h0 h0 h0 x0 x0 h0 h0 h0",
      "h0 h0 h0 b0 b0 h0 h0 h0",
      "h0 h0 h0 h0 x0 h0 h0 h0",
    ],
  },
  // A slope, and crevasses where the snow would take somebody
  piste: {
    legend: { s: "snow", d: "snowfield-down", x: "abyss" },
    rows: [
      "s0 s0 d0 d0 d0 s0 s0 s0",
      "s0 s0 d0 d0 d0 s0 s0 s0",
      "s0 s0 s0 s0 s0 s0 s0 s0",
      "s0 s0 s0 s0 s0 x0 s0 s0",
      "s0 s0 s0 x0 s0 s0 x0 s0",
      "s0 s0 s0 s0 s0 x0 s0 s0",
    ],
  },
  gallery: {
    legend: { f: "flagstone", x: "abyss", p: "spikes" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 p0",
      "f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 x0 f0 f0 f0 f0 f0",
    ],
  },
  // Dry stone between holes: ice makes a way into them
  icehouse: {
    legend: { f: "flagstone", x: "abyss", i: "ice", p: "spikes" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 x0",
      "f0 f0 f0 f0 i0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 p0 x0",
      "f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 i0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0",
    ],
  },
  // Holes and spikes on the way to wherever a stone may stand
  lodestones: {
    legend: { h: "heath", x: "abyss", p: "spikes", t: "thicket" },
    rows: [
      "h0 h0 h0 h0 h0 p0 h0 h0",
      "h0 h0 t0 h0 h0 h0 x0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 x0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 p0 h0",
      "h0 t0 h0 h0 h0 h0 h0 h0",
    ],
  },
  // Holes behind whoever shoves: that is where a mushroom throws people
  glade: {
    legend: { g: "moss", x: "abyss", t: "thicket" },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 x0 g0 g0 g0 g0 g0",
      "g0 g0 g0 x0 g0 g0 g0 g0",
      "g0 g0 x0 g0 g0 t0 g0 g0",
      "g0 g0 g0 x0 g0 g0 g0 x0",
      "g0 g0 g0 g0 g0 g0 g0 g0",
    ],
  },
  // Open lines for whatever falls over, and a few holes for whoever steps aside
  colonnade: {
    legend: { f: "flagstone", x: "abyss", r: "rubble" },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 x0",
      "f0 r0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 r0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0",
    ],
  },
  // Firm ground beside everything that swallows somebody, and holes for whoever is thrown
  mire: {
    legend: { d: "sand", y: "quicksand", x: "abyss" },
    rows: [
      "d0 d0 d0 d0 d0 d0 x0 d0",
      "d0 y0 y0 d0 d0 d0 d0 d0",
      "d0 y0 y0 d0 x0 d0 d0 d0",
      "d0 d0 y0 y0 d0 d0 d0 x0",
      "d0 d0 d0 y0 d0 x0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  },
} satisfies Readonly<Record<string, Pick<MapDef, "legend" | "rows">>>;

const obstacle = (id: string, column: number, row: number) => ({ obstacle: id, column, row });
const at = (unit: string, column: number, row: number) => ({ unit, column, row });
/** Has been in quicksand for so long that only a friend can help. */
const stuck = (unit: string, column: number, row: number) => ({ unit, column, row, sunk: 2 });
const hurt = (unit: string, column: number, row: number, health: number) => ({ unit, column, row, health });

export const puzzleMaps = [
  {
    id: "riddle-brink-place",
    ...grounds.edge,
    obstacles: [obstacle("barrel", 4, 1), obstacle("thorn-post", 3, 2)],
  },
  {
    id: "riddle-slide-place",
    ...grounds.ice,
    obstacles: [obstacle("thorn-post", 5, 0), obstacle("barrel", 4, 0)],
  },
  {
    id: "riddle-gate-place",
    ...grounds.gates,
    obstacles: [obstacle("barrel", 2, 3), obstacle("thorn-post", 5, 3)],
  },
  {
    id: "riddle-grate-place",
    ...grounds.lever,
    obstacles: [obstacle("spike-lever", 3, 3), obstacle("barrel", 5, 0)],
  },
  {
    id: "riddle-fuse-place",
    ...grounds.powder,
    obstacles: [
      obstacle("barrel", 5, 1),
      obstacle("barrel", 5, 3),
      obstacle("barrel", 3, 1),
      obstacle("wall", 3, 2),
    ],
  },
  {
    id: "riddle-hexes-place",
    ...grounds.edge,
    obstacles: [obstacle("barrel", 5, 2), obstacle("thorn-post", 5, 5)],
  },
  {
    id: "riddle-hooks-place",
    ...grounds.lever,
    obstacles: [obstacle("spike-lever", 4, 5), obstacle("barrel", 2, 0)],
  },
  {
    id: "riddle-thaw-place",
    ...grounds.ice,
    obstacles: [obstacle("thorn-post", 2, 2), obstacle("barrel", 4, 4)],
  },
  {
    id: "riddle-guards-place",
    ...grounds.lever,
    obstacles: [obstacle("spike-lever", 4, 3), obstacle("barrel", 2, 4)],
  },
  {
    id: "riddle-ambush-place",
    ...grounds.gates,
    obstacles: [obstacle("barrel", 6, 1), obstacle("thorn-post", 5, 5)],
  },
  {
    id: "riddle-bones-place",
    ...grounds.powder,
    obstacles: [
      obstacle("barrel", 3, 5),
      obstacle("barrel", 3, 0),
      obstacle("barrel", 2, 3),
      obstacle("wall", 3, 3),
    ],
  },
  {
    id: "riddle-friend-place",
    ...grounds.powder,
    obstacles: [
      obstacle("barrel", 2, 4),
      obstacle("barrel", 3, 3),
      obstacle("barrel", 5, 1),
      obstacle("wall", 5, 5),
    ],
  },
  {
    id: "riddle-cracks-place",
    ...grounds.boards,
    obstacles: [obstacle("barrel", 5, 0), obstacle("thorn-post", 6, 4)],
  },
  {
    id: "riddle-ferry-place",
    ...grounds.river,
    obstacles: [obstacle("thorn-post", 6, 2), obstacle("barrel", 4, 5)],
  },
  {
    id: "riddle-planks-place",
    ...grounds.boards,
    obstacles: [obstacle("barrel", 3, 3), obstacle("thorn-post", 6, 0)],
  },
  {
    id: "riddle-farewell-place",
    ...grounds.river,
    obstacles: [obstacle("thorn-post", 2, 5), obstacle("barrel", 6, 4)],
  },
  {
    id: "riddle-flasks-place",
    ...grounds.boards,
    obstacles: [obstacle("barrel", 6, 3), obstacle("thorn-post", 3, 1)],
  },
  {
    id: "riddle-driftwood-place",
    ...grounds.river,
    obstacles: [obstacle("thorn-post", 6, 5), obstacle("barrel", 5, 4)],
  },
  {
    id: "riddle-floe-place",
    ...grounds.floes,
    obstacles: [obstacle("barrel", 4, 2), obstacle("thorn-post", 5, 3)],
  },
  {
    id: "riddle-twogates-place",
    ...grounds.doors,
    obstacles: [obstacle("barrel", 5, 1), obstacle("thorn-post", 2, 0)],
  },
  {
    id: "riddle-cellar-place",
    ...grounds.cellar,
    obstacles: [obstacle("spike-lever", 5, 2), obstacle("barrel", 5, 0)],
  },
  {
    id: "riddle-meltwater-place",
    ...grounds.floes,
    obstacles: [obstacle("barrel", 3, 0), obstacle("thorn-post", 2, 3)],
  },
  {
    id: "riddle-backdoor-place",
    ...grounds.cellar,
    obstacles: [obstacle("spike-lever", 2, 5), obstacle("barrel", 5, 3)],
  },
  {
    id: "riddle-threshold-place",
    ...grounds.doors,
    obstacles: [obstacle("barrel", 3, 0), obstacle("thorn-post", 5, 5)],
  },
  {
    id: "riddle-bolt-place",
    ...grounds.range,
    obstacles: [obstacle("ballista", 4, 4), obstacle("barrel", 4, 3)],
  },
  {
    id: "riddle-recoil-place",
    ...grounds.range,
    obstacles: [obstacle("ballista", 4, 0), obstacle("barrel", 3, 3)],
  },
  {
    id: "riddle-embers-place",
    ...grounds.hedges,
    obstacles: [obstacle("barrel", 4, 4), obstacle("ballista-last", 6, 5)],
  },
  {
    id: "riddle-volley-place",
    ...grounds.range,
    obstacles: [obstacle("ballista", 2, 3), obstacle("barrel", 6, 3)],
  },
  {
    id: "riddle-tinderbox-place",
    ...grounds.hedges,
    obstacles: [obstacle("barrel", 3, 1), obstacle("ballista-last", 4, 2)],
  },
  {
    id: "riddle-blaze-place",
    ...grounds.hedges,
    obstacles: [obstacle("barrel", 2, 5), obstacle("ballista-last", 2, 4)],
  },
  {
    id: "riddle-gongside-place",
    ...grounds.terrace,
    obstacles: [obstacle("gong", 2, 2), obstacle("barrel", 3, 5)],
  },
  {
    id: "riddle-colours-place",
    ...grounds.parade,
    obstacles: [obstacle("war-banner", 3, 5), obstacle("gong-last", 2, 4)],
  },
  {
    id: "riddle-strokes-place",
    ...grounds.terrace,
    obstacles: [obstacle("gong-last", 3, 5), obstacle("gong-last", 4, 2)],
  },
  {
    id: "riddle-leg-up-place",
    ...grounds.parade,
    obstacles: [obstacle("war-banner", 5, 5), obstacle("gong-last", 3, 2)],
  },
  {
    id: "riddle-encore-place",
    ...grounds.terrace,
    obstacles: [obstacle("gong", 5, 4), obstacle("barrel", 2, 2)],
  },
  {
    id: "riddle-spark-place",
    ...grounds.parade,
    obstacles: [obstacle("war-banner", 4, 1), obstacle("barrel", 2, 2)],
  },
  {
    id: "riddle-gap-place",
    ...grounds.boards,
    obstacles: [obstacle("gong-last", 6, 4), obstacle("ballista-last", 2, 2)],
  },
  {
    id: "riddle-undertow-place",
    ...grounds.river,
    obstacles: [obstacle("gong-last", 2, 4), obstacle("barrel", 4, 3)],
  },
  {
    id: "riddle-trapdoor-place",
    ...grounds.boards,
    obstacles: [obstacle("gong-last", 5, 3), obstacle("ballista-last", 6, 1)],
  },
  {
    id: "riddle-duet-place",
    ...grounds.range,
    obstacles: [obstacle("ballista-last", 3, 4), obstacle("gong-last", 3, 2)],
  },
  {
    id: "riddle-swing-place",
    ...grounds.den,
    obstacles: [obstacle("gong-last", 4, 2), obstacle("thorn-post", 2, 5)],
  },
  {
    id: "riddle-larder-place",
    ...grounds.den,
    obstacles: [obstacle("barrel", 3, 1), obstacle("barrel", 5, 4)],
  },
  {
    id: "riddle-rallying-place",
    ...grounds.range,
    obstacles: [obstacle("ballista", 4, 4), obstacle("barrel", 3, 4)],
  },
  {
    id: "riddle-downstream-place",
    ...grounds.river,
    obstacles: [obstacle("gong-last", 5, 4), obstacle("barrel", 5, 1)],
  },
  {
    id: "riddle-skittles-place",
    ...grounds.quarry,
    obstacles: [obstacle("boulder", 2, 2), obstacle("barrel", 5, 3)],
  },
  {
    id: "riddle-nudge-place",
    ...grounds.quarry,
    obstacles: [obstacle("boulder", 5, 4), obstacle("thorn-post", 6, 4)],
  },
  {
    id: "riddle-millstones-place",
    ...grounds.quarry,
    obstacles: [obstacle("boulder", 5, 4), obstacle("boulder", 3, 3)],
  },
  {
    id: "riddle-hot-cold-place",
    ...grounds.ice,
    obstacles: [obstacle("boulder", 3, 4), obstacle("thorn-post", 3, 5)],
  },
  {
    id: "riddle-curling-place",
    ...grounds.ice,
    obstacles: [obstacle("boulder", 2, 2), obstacle("thorn-post", 2, 0)],
  },
  {
    id: "riddle-rockslide-place",
    ...grounds.quarry,
    obstacles: [obstacle("boulder", 5, 5), obstacle("ballista-last", 2, 1)],
  },
  { id: "riddle-red-edge-place", ...grounds.pit, obstacles: [obstacle("boulder", 5, 2)] },
  {
    id: "riddle-splash-place",
    ...grounds.ponds,
    obstacles: [obstacle("storm-jar", 4, 4), obstacle("barrel", 2, 1)],
  },
  { id: "riddle-red-carpet-place", ...grounds.pit, obstacles: [obstacle("boulder", 3, 1)] },
  {
    id: "riddle-red-hot-place",
    ...grounds.pit,
    obstacles: [obstacle("barrel", 2, 4), obstacle("thorn-post", 4, 3)],
  },
  {
    id: "riddle-thunderclap-place",
    ...grounds.ponds,
    obstacles: [obstacle("storm-jar", 5, 2), obstacle("boulder", 3, 2)],
  },
  { id: "riddle-two-ponds-place", ...grounds.ponds, obstacles: [obstacle("storm-jar", 4, 4)] },
  {
    id: "riddle-cold-shower-place",
    ...grounds.icehouse,
    obstacles: [obstacle("frost-pot", 4, 5), obstacle("barrel", 6, 2)],
  },
  {
    id: "riddle-keg-meets-pot-place",
    ...grounds.icehouse,
    obstacles: [obstacle("frost-pot", 6, 0), obstacle("barrel", 3, 1)],
  },
  {
    id: "riddle-second-blast-place",
    ...grounds.icehouse,
    obstacles: [obstacle("frost-pot", 2, 4), obstacle("barrel", 3, 1)],
  },
  { id: "riddle-tug-of-war-place", ...grounds.lodestones, obstacles: [obstacle("lodestone", 5, 5)] },
  { id: "riddle-drawn-in-place", ...grounds.lodestones, obstacles: [obstacle("lodestone", 2, 3)] },
  { id: "riddle-one-stone-place", ...grounds.lodestones, obstacles: [obstacle("lodestone", 2, 3)] },
  // What only one faction can do
  {
    id: "riddle-back-door-place",
    ...grounds.powder,
    obstacles: [
      obstacle("barrel", 3, 2),
      obstacle("barrel", 3, 3),
      obstacle("barrel", 6, 0),
      obstacle("wall", 3, 4),
    ],
  },
  {
    id: "riddle-warm-welcome-place",
    ...grounds.hedges,
    obstacles: [obstacle("barrel", 5, 5), obstacle("ballista-last", 2, 0)],
  },
  {
    id: "riddle-cold-feet-place",
    ...grounds.lever,
    obstacles: [obstacle("spike-lever", 3, 1), obstacle("barrel", 5, 4)],
  },
  {
    id: "riddle-stage-fright-place",
    ...grounds.lever,
    obstacles: [obstacle("spike-lever", 2, 5), obstacle("barrel", 2, 2)],
  },
  { id: "riddle-wrong-turn-place", ...grounds.lodestones, obstacles: [obstacle("lodestone", 4, 2)] },
  { id: "riddle-panic-place", ...grounds.lodestones, obstacles: [obstacle("lodestone", 3, 3)] },
  { id: "riddle-undertow-call-place", ...grounds.river, obstacles: [obstacle("lodestone", 4, 2)] },
  { id: "riddle-house-call-place", ...grounds.cellar, obstacles: [obstacle("gong", 3, 1)] },
  { id: "riddle-round-trip-place", ...grounds.doors, obstacles: [obstacle("lodestone", 6, 2)] },
  { id: "riddle-revolving-door-place", ...grounds.doors, obstacles: [obstacle("lodestone", 2, 1)] },
  {
    id: "riddle-return-flight-place",
    ...grounds.glade,
    obstacles: [obstacle("spring-cap", 5, 5), obstacle("spring-cap", 4, 4), obstacle("spring-cap", 4, 0)],
  },
  {
    id: "riddle-boomerang-place",
    ...grounds.glade,
    obstacles: [obstacle("spring-cap", 6, 5), obstacle("spring-cap", 2, 2), obstacle("spring-cap", 5, 4)],
  },
  {
    id: "riddle-special-delivery-place",
    ...grounds.glade,
    obstacles: [obstacle("spring-cap", 6, 2), obstacle("spring-cap", 6, 5), obstacle("spring-cap", 4, 5)],
  },
  {
    id: "riddle-chain-reaction-place",
    ...grounds.colonnade,
    obstacles: [
      obstacle("loose-column", 4, 1),
      obstacle("loose-column", 5, 4),
      obstacle("loose-column", 2, 1),
    ],
  },
  {
    id: "riddle-timber-place",
    ...grounds.colonnade,
    obstacles: [
      obstacle("loose-column", 2, 4),
      obstacle("loose-column", 4, 4),
      obstacle("loose-column", 5, 5),
    ],
  },
  {
    id: "riddle-last-support-place",
    ...grounds.colonnade,
    obstacles: [
      obstacle("loose-column", 6, 0),
      obstacle("loose-column", 3, 4),
      obstacle("loose-column", 2, 0),
    ],
  },
  {
    id: "riddle-carousel-place",
    ...grounds.wheelyard,
    obstacles: [obstacle("turntable", 3, 1), obstacle("barrel", 6, 4)],
  },
  {
    id: "riddle-musical-chairs-place",
    ...grounds.wheelyard,
    obstacles: [obstacle("turntable", 5, 0), obstacle("turntable", 5, 1)],
  },
  {
    id: "riddle-two-wheels-place",
    ...grounds.wheelyard,
    obstacles: [obstacle("turntable", 3, 5), obstacle("turntable", 5, 2)],
  },
  {
    id: "riddle-wildfire-place",
    ...grounds.edge,
    obstacles: [obstacle("oil-keg", 5, 2), obstacle("barrel", 4, 2)],
  },
  {
    id: "riddle-oil-trail-place",
    ...grounds.wheelyard,
    obstacles: [obstacle("oil-keg", 2, 2), obstacle("oil-keg", 6, 2), obstacle("barrel", 6, 5)],
  },
  {
    id: "riddle-oil-change-place",
    ...grounds.wheelyard,
    obstacles: [obstacle("oil-keg", 5, 2), obstacle("oil-keg", 5, 5), obstacle("barrel", 3, 1)],
  },
  {
    id: "riddle-high-water-place",
    ...grounds.valley,
    obstacles: [obstacle("river-dam", 6, 4), obstacle("barrel", 6, 2)],
  },
  {
    id: "riddle-washed-away-place",
    ...grounds.valley,
    obstacles: [obstacle("river-dam", 4, 3), obstacle("barrel", 6, 2)],
  },
  { id: "riddle-sluice-place", ...grounds.valley, obstacles: [obstacle("river-dam", 5, 2)] },
  { id: "riddle-boarding-place", ...grounds.mineyard, obstacles: [obstacle("mine-cart", 2, 2)] },
  { id: "riddle-timetable-place", ...grounds.mineyard, obstacles: [obstacle("mine-cart", 1, 3)] },
  {
    id: "riddle-express-place",
    ...grounds.mineyard,
    obstacles: [obstacle("mine-cart", 1, 4), obstacle("barrel", 3, 1)],
  },
  { id: "riddle-counterweight-place", ...grounds.fairground, obstacles: [obstacle("boulder", 6, 3)] },
  { id: "riddle-launch-place", ...grounds.fairground, obstacles: [obstacle("boulder", 2, 1)] },
  { id: "riddle-ups-and-downs-place", ...grounds.fairground, obstacles: [obstacle("boulder", 6, 5)] },
  { id: "riddle-last-crossing-place", ...grounds.canyon, obstacles: [obstacle("bridge-post", 2, 3)] },
  {
    id: "riddle-burnt-bridges-place",
    ...grounds.canyon,
    obstacles: [obstacle("bridge-post", 2, 1), obstacle("barrel", 2, 2)],
  },
  {
    id: "riddle-loose-ends-place",
    ...grounds.canyon,
    obstacles: [obstacle("bridge-post", 2, 3), obstacle("boulder", 2, 4)],
  },
  { id: "riddle-quiet-please-place", ...grounds.piste, obstacles: [obstacle("gong", 3, 2)] },
  { id: "riddle-black-run-place", ...grounds.piste, obstacles: [obstacle("barrel", 2, 1)] },
  {
    id: "riddle-snowball-place",
    ...grounds.piste,
    obstacles: [obstacle("gong", 6, 5), obstacle("boulder", 3, 0)],
  },
  {
    id: "riddle-bright-idea-place",
    ...grounds.gallery,
    obstacles: [obstacle("sun-lamp-east", 0, 1), obstacle("mirror-up", 3, 1), obstacle("mirror-down", 4, 3)],
  },
  {
    id: "riddle-spotlight-place",
    ...grounds.gallery,
    obstacles: [obstacle("sun-lamp-east", 0, 3), obstacle("mirror-down", 3, 3), obstacle("mirror-up", 4, 1)],
  },
  {
    id: "riddle-hall-of-lights-place",
    ...grounds.gallery,
    obstacles: [
      obstacle("sun-lamp-east", 0, 1),
      obstacle("sun-lamp-west", 7, 4),
      obstacle("mirror-up", 3, 1),
      obstacle("mirror-up", 4, 4),
    ],
  },
  {
    id: "riddle-pull-me-out-place",
    ...grounds.mire,
    obstacles: [obstacle("barrel", 5, 3), obstacle("thorn-post", 2, 5)],
  },
  {
    id: "riddle-all-for-one-place",
    ...grounds.mire,
    obstacles: [obstacle("barrel", 2, 1), obstacle("thorn-post", 5, 5)],
  },
  {
    id: "riddle-nick-of-time-place",
    ...grounds.mire,
    obstacles: [obstacle("barrel", 3, 4), obstacle("thorn-post", 2, 3)],
  },
  // Three with a gate: two blows are not enough, and nobody asks for the enemies
  {
    id: "riddle-cold-delivery-place",
    ...grounds.ice,
    obstacles: [obstacle("barrel", 3, 3), obstacle("oak-gate", 6, 0)],
  },
  {
    id: "riddle-relay-place",
    ...grounds.gallery,
    obstacles: [obstacle("barrel", 2, 4), obstacle("oak-gate", 6, 0)],
  },
  {
    id: "riddle-kind-regards-place",
    ...grounds.gallery,
    obstacles: [obstacle("barrel", 4, 4), obstacle("oak-gate", 7, 5)],
  },
  // Trading stones: somebody is in the wrong place, and it is not always an enemy
  {
    id: "riddle-changing-places-place",
    ...grounds.gates,
    obstacles: [obstacle("swap-stone", 3, 3), obstacle("barrel", 6, 3)],
  },
  {
    id: "riddle-one-each-place",
    ...grounds.edge,
    obstacles: [obstacle("swap-stone", 2, 0), obstacle("swap-stone", 3, 1)],
  },
  {
    id: "riddle-fetched-out-place",
    ...grounds.pit,
    obstacles: [obstacle("swap-stone", 4, 2), obstacle("swap-stone", 3, 3)],
  },
  {
    id: "riddle-frying-pan-place",
    ...grounds.den,
    obstacles: [obstacle("swap-stone", 5, 1), obstacle("swap-stone", 3, 4)],
  },
  // Dolls: who is the nearest one? And a totem: a blow for one is a stronger blow for all
  {
    id: "riddle-long-arm-place",
    ...grounds.edge,
    obstacles: [obstacle("voodoo-doll", 5, 4), obstacle("voodoo-doll", 2, 2)],
  },
  {
    id: "riddle-make-room-place",
    ...grounds.edge,
    obstacles: [obstacle("voodoo-doll", 5, 2), obstacle("voodoo-doll", 4, 2)],
  },
  {
    id: "riddle-front-row-place",
    ...grounds.gates,
    obstacles: [obstacle("voodoo-doll", 2, 2), obstacle("voodoo-doll", 6, 4)],
  },
  {
    id: "riddle-borrowed-strength-place",
    ...grounds.pit,
    obstacles: [obstacle("totem", 3, 1)],
  },
  // A cannon carries somebody to where nobody expects them, and a plant bites whoever is shoved to it
  { id: "riddle-over-the-fence-place", ...grounds.gates, obstacles: [obstacle("circus-cannon", 3, 1)] },
  { id: "riddle-express-delivery-place", ...grounds.gates, obstacles: [obstacle("circus-cannon", 5, 3)] },
  { id: "riddle-grand-entrance-place", ...grounds.gates, obstacles: [obstacle("circus-cannon", 2, 3)] },
  { id: "riddle-weeds-place", ...grounds.edge, obstacles: [obstacle("snapjaw", 5, 4)] },
  { id: "riddle-side-salad-place", ...grounds.edge, obstacles: [obstacle("snapjaw", 6, 3)] },
  // Dragons: who hits, and who still stands there then? And snowballs, which need a run-up and somebody at the end of it
  { id: "riddle-wake-up-call-place", ...grounds.edge, obstacles: [obstacle("dragon-waking", 5, 1)] },
  { id: "riddle-morning-grouch-place", ...grounds.edge, obstacles: [obstacle("dragon-waking", 5, 2)] },
  { id: "riddle-knock-twice-place", ...grounds.gates, obstacles: [obstacle("dragon-restless", 5, 0)] },
  {
    id: "riddle-fire-and-ice-place",
    ...grounds.piste,
    obstacles: [obstacle("snowball-large", 3, 3), obstacle("snowball", 3, 1)],
  },
  {
    id: "riddle-caught-cold-place",
    ...grounds.piste,
    obstacles: [obstacle("snowball-large", 3, 2), obstacle("snowball", 4, 4)],
  },
  // Boxes: who stands on the other side? And a goat that is cross already: whoever is hit beside it is butted away
  { id: "riddle-handle-with-care-place", ...grounds.gates, obstacles: [obstacle("jack-box", 3, 2)] },
  { id: "riddle-left-right-place", ...grounds.gates, obstacles: [obstacle("jack-box", 2, 3)] },
  { id: "riddle-do-not-open-place", ...grounds.edge, obstacles: [obstacle("jack-box", 2, 1)] },
  { id: "riddle-last-straw-place", ...grounds.gates, obstacles: [obstacle("scapegoat-cross", 6, 5)] },
  { id: "riddle-no-kidding-place", ...grounds.piste, obstacles: [obstacle("scapegoat-cross", 4, 1)] },
  // Tubs: who stands in the line behind one, and where does the soap end? None with cakes: they only count in the enemy's turn
  { id: "riddle-one-wash-place", ...grounds.edge, obstacles: [obstacle("wash-tub", 4, 2)] },
  {
    id: "riddle-clean-sweep-place",
    ...grounds.edge,
    obstacles: [obstacle("wash-tub", 5, 5), obstacle("wash-tub", 3, 1)],
  },
  {
    id: "riddle-double-rinse-place",
    ...grounds.edge,
    obstacles: [obstacle("wash-tub", 5, 1), obstacle("wash-tub", 5, 2)],
  },
  { id: "riddle-slippery-slope-place", ...grounds.piste, obstacles: [obstacle("wash-tub", 2, 3)] },
  { id: "riddle-soft-soap-place", ...grounds.piste, obstacles: [obstacle("wash-tub", 3, 3)] },
  // Boomerangs: from which side, so that the triangle goes where they stand? None with beds: who sleeps does not win a turn
  { id: "riddle-into-the-loop-place", ...grounds.edge, obstacles: [obstacle("boomerang-rack", 4, 3)] },
  { id: "riddle-there-and-back-place", ...grounds.edge, obstacles: [obstacle("boomerang-rack", 4, 2)] },
  { id: "riddle-around-the-corner-place", ...grounds.gates, obstacles: [obstacle("boomerang-rack", 2, 5)] },
  { id: "riddle-flying-visit-place", ...grounds.gates, obstacles: [obstacle("boomerang-rack", 2, 1)] },
  {
    id: "riddle-scenic-flight-place",
    ...grounds.edge,
    obstacles: [obstacle("boomerang-rack", 4, 1), obstacle("barrel", 4, 3)],
  },
  // Rods: who stands in one line with them, and what lies between? None with pots: what burns next turn is too late
  {
    id: "riddle-small-fry-place",
    ...grounds.edge,
    obstacles: [obstacle("fishing-rod", 2, 3), obstacle("fishing-rod-worn", 2, 4)],
  },
  { id: "riddle-off-the-hook-place", ...grounds.edge, obstacles: [obstacle("fishing-rod", 3, 2)] },
  { id: "riddle-big-fish-place", ...grounds.edge, obstacles: [obstacle("fishing-rod", 4, 2)] },
  { id: "riddle-ice-fishing-place", ...grounds.piste, obstacles: [obstacle("fishing-rod", 4, 5)] },
  { id: "riddle-hook-line-place", ...grounds.edge, obstacles: [obstacle("fishing-rod", 2, 4)] },
] satisfies MapDef[];

export const puzzles = [
  {
    ...{ id: "riddle-brink", map: "riddle-brink-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.knifer", 2, 0), at("darkelves.witch", 2, 2)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.grenadier", 7, 0, 9), at("humans.swordsman", 5, 5)],
    },
  },
  {
    ...{ id: "riddle-slide", map: "riddle-slide-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 1, 4), at("demons.tormentor", 2, 0)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.bombardier", 6, 1, 7), at("dwarves.marksman", 4, 4)],
    },
  },
  {
    ...{ id: "riddle-gate", map: "riddle-gate-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.lich", 3, 4), at("necromancers.caller", 3, 0)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.runesmith", 7, 1, 6), hurt("dwarves.bombardier", 5, 2, 10)],
    },
  },
  {
    ...{ id: "riddle-grate", map: "riddle-grate-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.boneguard", 1, 5), at("necromancers.plague", 1, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.axeman", 7, 0, 5),
        hurt("dwarves.axeman", 6, 4, 8),
        hurt("dwarves.hammerer", 7, 1, 5),
      ],
    },
  },
  {
    ...{ id: "riddle-fuse", map: "riddle-fuse-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.spitter", 0, 3), at("demons.tormentor", 1, 2)] },
    defender: { faction: "orcs", squads: [hurt("orcs.shaman", 5, 2, 13), hurt("orcs.hurler", 7, 0, 5)] },
  },
  {
    ...{ id: "riddle-hexes", map: "riddle-hexes-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 1, 3), at("darkelves.weaver", 2, 1)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.hurler", 5, 0, 13), hurt("orcs.brewer", 6, 0, 13), at("orcs.berserker", 4, 3)],
    },
  },
  {
    ...{ id: "riddle-hooks", map: "riddle-hooks-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.hookman", 1, 2), at("dwarves.hookman", 1, 3)] },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.caller", 5, 0, 21), hurt("necromancers.caller", 3, 1, 21)],
    },
  },
  {
    ...{ id: "riddle-thaw", map: "riddle-thaw-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.shaman", 2, 5), at("orcs.basher", 2, 3)] },
    defender: {
      faction: "darkelves",
      squads: [
        at("darkelves.assassin", 5, 4),
        hurt("darkelves.blade", 6, 2, 12),
        hurt("darkelves.weaver", 6, 0, 13),
      ],
    },
  },
  {
    ...{ id: "riddle-guards", map: "riddle-guards-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 1), at("humans.priest", 1, 5), at("humans.guard", 1, 0)],
    },
    defender: {
      faction: "demons",
      squads: [hurt("demons.bloodpriest", 7, 0, 13), hurt("demons.tormentor", 4, 1, 13)],
    },
  },
  {
    ...{ id: "riddle-ambush", map: "riddle-ambush-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.warlock", 0, 1), at("demons.tormentor", 2, 1), at("demons.spitter", 3, 1)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.assassin", 7, 1, 21), at("darkelves.blade", 7, 2)],
    },
  },
  {
    ...{ id: "riddle-bones", map: "riddle-bones-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 0, 0),
        at("necromancers.lich", 1, 4),
        at("necromancers.boneguard", 2, 0),
      ],
    },
    defender: {
      faction: "demons",
      squads: [
        hurt("demons.horned", 6, 0, 6),
        hurt("demons.bloodpriest", 4, 2, 13),
        hurt("demons.tormentor", 4, 0, 21),
      ],
    },
  },
  {
    ...{ id: "riddle-friend", map: "riddle-friend-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.hookman", 1, 0), at("dwarves.bombardier", 0, 0), at("dwarves.axeman", 2, 5)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.berserker", 7, 3, 13), hurt("orcs.basher", 7, 2, 24)] },
  },
  // These six have a river and rotten planks, and begin with an easy one again
  {
    ...{ id: "riddle-cracks", map: "riddle-cracks-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.bombardier", 0, 5), at("dwarves.hookman", 2, 5)] },
    defender: { faction: "demons", squads: [at("demons.lasher", 7, 2), hurt("demons.spitter", 3, 2, 9)] },
  },
  {
    ...{ id: "riddle-ferry", map: "riddle-ferry-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.warden", 1, 5), at("darkelves.witch", 2, 0)] },
    defender: { faction: "demons", squads: [hurt("demons.fiend", 7, 0, 7), at("demons.warlock", 5, 2)] },
  },
  {
    ...{ id: "riddle-planks", map: "riddle-planks-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 2, 0), at("darkelves.warden", 0, 5)] },
    defender: { faction: "orcs", squads: [at("orcs.shaman", 5, 5), at("orcs.hunter", 6, 4)] },
  },
  {
    ...{ id: "riddle-farewell", map: "riddle-farewell-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 3, 5),
        at("necromancers.caller", 2, 4),
        at("necromancers.boneguard", 2, 1),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [
        at("darkelves.blade", 6, 5),
        hurt("darkelves.witch", 7, 2, 7),
        hurt("darkelves.knifer", 4, 1, 8),
      ],
    },
  },
  {
    ...{ id: "riddle-flasks", map: "riddle-flasks-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.plague", 1, 3), at("necromancers.plague", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.lancer", 7, 4, 18),
        hurt("humans.swordsman", 7, 5, 5),
        hurt("humans.grenadier", 5, 3, 20),
      ],
    },
  },
  {
    ...{ id: "riddle-driftwood", map: "riddle-driftwood-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.spitter", 1, 2), at("demons.tormentor", 3, 1)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.hurler", 6, 2, 8), hurt("orcs.basher", 7, 0, 7), at("orcs.basher", 5, 5)],
    },
  },
  // Six more with two pairs of gates, water under ice and a lever behind a gate, and again from easy to hard
  {
    ...{ id: "riddle-floe", map: "riddle-floe-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.spitter", 0, 3), at("demons.tormentor", 3, 3)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.marksman", 5, 4, 7), hurt("dwarves.hookman", 7, 1, 13)],
    },
  },
  {
    ...{ id: "riddle-twogates", map: "riddle-twogates-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.plague", 1, 4),
        at("necromancers.boneguard", 0, 0),
        at("necromancers.boneguard", 1, 2),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.knifer", 7, 3, 7),
        hurt("darkelves.weaver", 7, 4, 15),
        at("darkelves.nighthunter", 4, 4),
      ],
    },
  },
  {
    ...{ id: "riddle-cellar", map: "riddle-cellar-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.warden", 2, 5), at("darkelves.witch", 2, 1)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.berserker", 4, 1, 8), hurt("orcs.thrower", 4, 3, 8), at("orcs.brawler", 5, 5)],
    },
  },
  {
    ...{ id: "riddle-meltwater", map: "riddle-meltwater-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.grenadier", 3, 3), at("humans.guard", 3, 5), at("humans.guard", 2, 1)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.thrower", 4, 2, 16), at("orcs.hurler", 3, 4)] },
  },
  {
    ...{ id: "riddle-backdoor", map: "riddle-backdoor-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.shieldbearer", 3, 4), at("dwarves.bombardier", 1, 0)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.brawler", 7, 4, 22), hurt("orcs.berserker", 7, 3, 22)] },
  },
  {
    ...{ id: "riddle-threshold", map: "riddle-threshold-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.shaman", 0, 2), at("orcs.brewer", 0, 5), at("orcs.basher", 0, 4)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.skeleton", 7, 1, 5),
        at("necromancers.reaper", 6, 2),
        hurt("necromancers.plague", 3, 2, 7),
      ],
    },
  },
  // Six more with ballistas and brambles, and again from easy to hard
  {
    ...{ id: "riddle-bolt", map: "riddle-bolt-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.caller", 1, 0), at("necromancers.wraith", 1, 1)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.witch", 7, 4, 12), at("darkelves.nighthunter", 5, 4)],
    },
  },
  {
    ...{ id: "riddle-recoil", map: "riddle-recoil-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.warden", 1, 0), at("darkelves.witch", 3, 2)] },
    defender: { faction: "humans", squads: [at("humans.guard", 4, 5), hurt("humans.swordsman", 5, 0, 10)] },
  },
  {
    ...{ id: "riddle-embers", map: "riddle-embers-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 0, 5), at("darkelves.witch", 1, 3)] },
    defender: {
      faction: "demons",
      squads: [hurt("demons.tormentor", 5, 4, 13), hurt("demons.imp", 7, 3, 7)],
    },
  },
  {
    ...{ id: "riddle-volley", map: "riddle-volley-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 0, 3), at("darkelves.warden", 2, 4)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.hurler", 7, 4, 13), hurt("orcs.basher", 3, 2, 11), hurt("orcs.brewer", 4, 0, 12)],
    },
  },
  {
    ...{ id: "riddle-tinderbox", map: "riddle-tinderbox-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 0, 4), at("humans.guard", 1, 2), at("humans.priest", 2, 3)],
    },
    defender: {
      faction: "demons",
      squads: [hurt("demons.warlock", 7, 4, 5), hurt("demons.spitter", 4, 0, 13)],
    },
  },
  {
    ...{ id: "riddle-blaze", map: "riddle-blaze-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 0, 4), at("demons.horned", 1, 1), at("demons.horned", 3, 4)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hookman", 6, 1, 6), hurt("dwarves.shieldbearer", 5, 5, 10)],
    },
  },
  // Six more with gongs and war banners, and again from easy to hard
  {
    ...{ id: "riddle-gongside", map: "riddle-gongside-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 0, 2), at("darkelves.weaver", 1, 3)] },
    defender: { faction: "humans", squads: [hurt("humans.priest", 5, 1, 7), at("humans.lancer", 3, 1)] },
  },
  {
    ...{ id: "riddle-colours", map: "riddle-colours-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.crossbow", 3, 3), at("humans.guard", 3, 2)] },
    defender: { faction: "orcs", squads: [at("orcs.basher", 6, 2), hurt("orcs.brawler", 6, 1, 10)] },
  },
  {
    ...{ id: "riddle-strokes", map: "riddle-strokes-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 2, 0),
        at("dwarves.shieldbearer", 2, 5),
        at("dwarves.hookman", 1, 3),
      ],
    },
    defender: { faction: "darkelves", squads: [at("darkelves.blade", 4, 5), at("darkelves.warden", 5, 1)] },
  },
  {
    ...{ id: "riddle-leg-up", map: "riddle-leg-up-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 0, 3),
        at("necromancers.boneguard", 3, 1),
        at("necromancers.caller", 2, 3),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.archer", 7, 3, 9), hurt("darkelves.archer", 6, 5, 10)],
    },
  },
  {
    ...{ id: "riddle-encore", map: "riddle-encore-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 1), at("orcs.shaman", 1, 1), at("orcs.brewer", 3, 5)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.axeman", 7, 5, 11),
        hurt("dwarves.hammerer", 6, 3, 11),
        hurt("dwarves.axeman", 4, 4, 32),
      ],
    },
  },
  {
    ...{ id: "riddle-spark", map: "riddle-spark-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.bloodpriest", 1, 2), at("demons.spitter", 3, 3)] },
    defender: { faction: "orcs", squads: [hurt("orcs.shaman", 6, 3, 17), hurt("orcs.basher", 6, 1, 20)] },
  },
  {
    ...{ id: "riddle-gap", map: "riddle-gap-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 1, 5), at("humans.grenadier", 1, 0), at("humans.guard", 3, 3)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.cannoneer", 5, 0, 7),
        hurt("dwarves.hammerer", 3, 1, 6),
        hurt("dwarves.cannoneer", 6, 2, 11),
      ],
    },
  },
  {
    ...{ id: "riddle-undertow", map: "riddle-undertow-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.caller", 0, 1),
        at("necromancers.boneguard", 0, 2),
        at("necromancers.boneguard", 3, 1),
      ],
    },
    defender: { faction: "dwarves", squads: [at("dwarves.shieldbearer", 7, 4), at("dwarves.hookman", 3, 4)] },
  },
  {
    ...{ id: "riddle-trapdoor", map: "riddle-trapdoor-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 1, 1), at("darkelves.warden", 2, 3)] },
    defender: { faction: "humans", squads: [at("humans.crossbow", 4, 1), hurt("humans.priest", 6, 3, 7)] },
  },
  {
    ...{ id: "riddle-duet", map: "riddle-duet-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 0, 1), at("darkelves.weaver", 2, 5)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hookman", 4, 4, 18), hurt("dwarves.hookman", 7, 4, 10)],
    },
  },
  {
    ...{ id: "riddle-swing", map: "riddle-swing-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.weaver", 0, 1), at("darkelves.warden", 3, 3), at("darkelves.weaver", 1, 5)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.bombardier", 4, 3), hurt("dwarves.shieldbearer", 3, 4, 14)],
    },
  },
  {
    ...{ id: "riddle-larder", map: "riddle-larder-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.horned", 1, 0), at("demons.bloodpriest", 0, 5), at("demons.spitter", 1, 5)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.shieldbearer", 7, 3, 5),
        hurt("dwarves.axeman", 6, 1, 11),
        hurt("dwarves.marksman", 5, 5, 12),
      ],
    },
  },
  // Somebody has to be roused in both, and the one who is roused comes later than the herald
  {
    ...{ id: "riddle-rallying", map: "riddle-rallying-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.herald", 0, 2),
        at("necromancers.plague", 3, 1),
        at("necromancers.boneguard", 3, 3),
      ],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.berserker", 7, 5, 7), hurt("orcs.brawler", 7, 4, 23)] },
  },
  {
    ...{ id: "riddle-downstream", map: "riddle-downstream-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.herald", 0, 1), at("humans.guard", 3, 1), at("humans.priest", 2, 1)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.blade", 7, 2, 12),
        hurt("darkelves.nighthunter", 6, 3, 14),
        hurt("darkelves.nighthunter", 7, 0, 16),
      ],
    },
  },
  // Boulders: the longer the run-up, the harder the blow
  {
    ...{ id: "riddle-nudge", map: "riddle-nudge-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.runesmith", 1, 5), at("dwarves.bombardier", 3, 3)] },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.plague", 7, 1, 9),
        hurt("necromancers.lich", 6, 3, 9),
        hurt("necromancers.wraith", 6, 2, 16),
      ],
    },
  },
  {
    ...{ id: "riddle-rockslide", map: "riddle-rockslide-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 0, 4), at("orcs.shaman", 3, 2), at("orcs.basher", 2, 4)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.blade", 7, 4, 5),
        hurt("darkelves.nighthunter", 7, 5, 8),
        hurt("darkelves.assassin", 3, 0, 11),
      ],
    },
  },
  {
    ...{ id: "riddle-hot-cold", map: "riddle-hot-cold-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.spitter", 3, 0), at("demons.spitter", 0, 5)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.basher", 4, 1, 7), hurt("orcs.thrower", 5, 4, 22), hurt("orcs.brawler", 5, 3, 8)],
    },
  },
  {
    ...{ id: "riddle-skittles", map: "riddle-skittles-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.brawler", 1, 2), at("orcs.hunter", 0, 1)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.bombardier", 4, 2, 25), hurt("dwarves.hammerer", 4, 3, 11)],
    },
  },
  {
    ...{ id: "riddle-millstones", map: "riddle-millstones-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.hookman", 0, 3), at("dwarves.bombardier", 1, 3)] },
    defender: { faction: "darkelves", squads: [at("darkelves.blade", 5, 3), at("darkelves.warden", 6, 3)] },
  },
  {
    ...{ id: "riddle-curling", map: "riddle-curling-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 1, 4),
        at("dwarves.shieldbearer", 1, 0),
        at("dwarves.hookman", 0, 2),
      ],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.hurler", 7, 2, 16), hurt("orcs.hunter", 3, 4, 17)] },
  },
  // Red sand, and lightning in the ponds
  {
    ...{ id: "riddle-red-edge", map: "riddle-red-edge-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 1), at("orcs.shaman", 2, 4), at("orcs.brewer", 0, 1)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.skeleton", 5, 3, 8),
        hurt("necromancers.archer", 6, 1, 20),
        hurt("necromancers.boneguard", 3, 3, 6),
      ],
    },
  },
  {
    ...{ id: "riddle-splash", map: "riddle-splash-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 0, 3), at("demons.spitter", 1, 3)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.shieldbearer", 6, 3, 10), hurt("dwarves.hookman", 5, 1, 11)],
    },
  },
  {
    ...{ id: "riddle-red-carpet", map: "riddle-red-carpet-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 2, 5), at("demons.horned", 1, 0)] },
    defender: { faction: "humans", squads: [hurt("humans.lancer", 4, 4, 7), hurt("humans.guard", 4, 3, 5)] },
  },
  {
    ...{ id: "riddle-red-hot", map: "riddle-red-hot-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.hunter", 2, 0), at("orcs.shaman", 3, 5)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.marksman", 6, 0, 10), hurt("dwarves.runesmith", 4, 1, 15)],
    },
  },
  {
    ...{ id: "riddle-thunderclap", map: "riddle-thunderclap-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.hookman", 3, 5), at("dwarves.shieldbearer", 2, 3)] },
    defender: { faction: "demons", squads: [hurt("demons.imp", 4, 0, 10), hurt("demons.fiend", 6, 1, 10)] },
  },
  {
    ...{ id: "riddle-two-ponds", map: "riddle-two-ponds-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 2, 3), at("demons.spitter", 0, 2)] },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.boneguard", 6, 4, 5),
        hurt("necromancers.reaper", 6, 1, 10),
        hurt("necromancers.boneguard", 6, 0, 8),
      ],
    },
  },
  // Ice where there was none, and stones that draw everybody closer
  {
    ...{ id: "riddle-cold-shower", map: "riddle-cold-shower-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 1, 1), at("demons.bloodpriest", 3, 5)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.runesmith", 6, 5, 5), hurt("dwarves.runesmith", 4, 2, 24)],
    },
  },
  {
    ...{ id: "riddle-keg-meets-pot", map: "riddle-keg-meets-pot-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 2, 4), at("demons.tormentor", 1, 1)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.crossbow", 7, 1, 13), hurt("humans.champion", 3, 5, 6)],
    },
  },
  {
    ...{ id: "riddle-second-blast", map: "riddle-second-blast-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.bombardier", 1, 4), at("dwarves.runesmith", 0, 0)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.swordsman", 5, 1, 18), hurt("humans.grenadier", 4, 3, 9)],
    },
  },
  {
    ...{ id: "riddle-tug-of-war", map: "riddle-tug-of-war-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 3, 4), at("demons.tormentor", 0, 3)] },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.reaper", 4, 2, 36),
        hurt("necromancers.skeleton", 6, 2, 8),
        hurt("necromancers.caller", 7, 4, 21),
      ],
    },
  },
  {
    ...{ id: "riddle-drawn-in", map: "riddle-drawn-in-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 0, 5), at("orcs.shaman", 2, 2), at("orcs.basher", 3, 5)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.lancer", 5, 3, 26),
        hurt("humans.guard", 5, 5, 5),
        hurt("humans.priest", 5, 4, 20),
      ],
    },
  },
  {
    ...{ id: "riddle-one-stone", map: "riddle-one-stone-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 0, 2), at("orcs.basher", 1, 0), at("orcs.shaman", 0, 3)],
    },
    defender: {
      faction: "demons",
      squads: [
        hurt("demons.tormentor", 4, 4, 8),
        hurt("demons.imp", 5, 3, 28),
        hurt("demons.fiend", 4, 0, 36),
      ],
    },
  },
  // Doors of fire, and enemies who run away by themselves
  {
    ...{ id: "riddle-back-door", map: "riddle-back-door-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.fiend", 0, 5), at("demons.lasher", 3, 0), at("demons.fiend", 2, 3)],
    },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.archer", 7, 0, 20), hurt("necromancers.boneguard", 7, 2, 10)],
    },
  },
  {
    ...{ id: "riddle-warm-welcome", map: "riddle-warm-welcome-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.fiend", 0, 0), at("demons.lasher", 0, 5), at("demons.warlock", 1, 5)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.witch", 7, 4, 10),
        hurt("darkelves.weaver", 4, 4, 16),
        hurt("darkelves.nighthunter", 4, 5, 14),
      ],
    },
  },
  {
    ...{ id: "riddle-cold-feet", map: "riddle-cold-feet-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.shaman.2", 0, 2), at("orcs.basher", 3, 3), at("orcs.brewer", 1, 1)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.archer", 5, 2, 19), hurt("darkelves.archer", 6, 3, 13)],
    },
  },
  {
    ...{ id: "riddle-stage-fright", map: "riddle-stage-fright-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.shaman.2", 1, 3), at("orcs.brewer", 2, 1)] },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.boneguard", 4, 4, 8),
        hurt("necromancers.caller", 3, 1, 13),
        hurt("necromancers.lich", 3, 0, 13),
      ],
    },
  },
  {
    ...{ id: "riddle-wrong-turn", map: "riddle-wrong-turn-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.shaman.2", 1, 5), at("orcs.shaman", 1, 1)] },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.blade", 5, 5, 27),
        hurt("darkelves.assassin", 5, 3, 34),
        hurt("darkelves.archer", 5, 2, 8),
      ],
    },
  },
  {
    ...{ id: "riddle-panic", map: "riddle-panic-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.shaman.2", 0, 2), at("orcs.brewer", 1, 3), at("orcs.brewer", 2, 5)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.lich", 6, 2, 18),
        hurt("necromancers.skeleton", 4, 4, 30),
        hurt("necromancers.archer", 4, 0, 7),
      ],
    },
  },
  // The water, the gates and the gong, each with a stone or a friend that helps
  {
    ...{ id: "riddle-undertow-call", map: "riddle-undertow-call-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.warlock", 1, 1), at("demons.tormentor", 2, 0)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.lancer", 7, 2, 25), hurt("humans.swordsman", 4, 5, 28)],
    },
  },
  {
    ...{ id: "riddle-house-call", map: "riddle-house-call-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 3, 3), at("humans.priest", 3, 0), at("humans.archmage", 3, 5)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.basher", 4, 2, 8), hurt("orcs.shaman", 7, 3, 15)] },
  },
  {
    ...{ id: "riddle-round-trip", map: "riddle-round-trip-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.plague", 0, 1), at("necromancers.plague", 1, 4)],
    },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.hunter", 3, 3, 28), hurt("orcs.thrower", 6, 5, 7), hurt("orcs.thrower", 7, 4, 7)],
    },
  },
  {
    ...{ id: "riddle-revolving-door", map: "riddle-revolving-door-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 2), at("orcs.basher", 2, 3), at("orcs.shaman", 1, 1)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.wraith", 5, 2, 25),
        hurt("necromancers.reaper", 6, 1, 7),
        hurt("necromancers.caller", 5, 0, 23),
      ],
    },
  },
  // Mushrooms: what lies behind whoever shoves? None of the three can be solved without a flight
  {
    ...{ id: "riddle-return-flight", map: "riddle-return-flight-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.nighthunter", 1, 4), at("darkelves.witch", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [hurt("humans.guard", 7, 5, 8), hurt("humans.crossbow", 3, 1, 20)],
    },
  },
  {
    ...{ id: "riddle-boomerang", map: "riddle-boomerang-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 0, 2), at("demons.horned", 2, 0)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hammerer", 6, 4, 29), hurt("dwarves.bombardier", 4, 2, 28)],
    },
  },
  {
    ...{ id: "riddle-special-delivery", map: "riddle-special-delivery-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 2, 5),
        at("necromancers.plague", 1, 1),
        at("necromancers.boneguard", 1, 5),
      ],
    },
    defender: {
      faction: "humans",
      squads: [hurt("humans.lancer", 4, 4, 6), hurt("humans.champion", 3, 5, 12)],
    },
  },
  // Columns: none of the three can be solved without tipping one over
  {
    ...{ id: "riddle-chain-reaction", map: "riddle-chain-reaction-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 1, 3), at("demons.horned", 0, 0), at("demons.warlock", 1, 5)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.brewer", 7, 2, 30), hurt("orcs.basher", 6, 1, 21)] },
  },
  {
    ...{ id: "riddle-timber", map: "riddle-timber-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.bombardier", 0, 2), at("dwarves.bombardier", 3, 4)],
    },
    defender: {
      faction: "demons",
      squads: [
        hurt("demons.spitter", 6, 1, 9),
        hurt("demons.warlock", 3, 3, 13),
        hurt("demons.spitter", 7, 0, 9),
      ],
    },
  },
  {
    ...{ id: "riddle-last-support", map: "riddle-last-support-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.basher", 1, 3), at("orcs.shaman", 3, 5)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.cannoneer", 5, 4, 12), hurt("dwarves.shieldbearer", 3, 3, 41)],
    },
  },
  // Turntables, oil and dams, three each: none of them can be solved without
  {
    ...{ id: "riddle-carousel", map: "riddle-carousel-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.spitter", 2, 2), at("demons.tormentor", 1, 3)] },
    defender: { faction: "orcs", squads: [hurt("orcs.hurler", 5, 0, 22), hurt("orcs.berserker", 3, 0, 36)] },
  },
  {
    ...{ id: "riddle-musical-chairs", map: "riddle-musical-chairs-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 3), at("orcs.brewer", 2, 5), at("orcs.shaman", 3, 4)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.archer", 6, 2, 10),
        hurt("darkelves.witch", 6, 0, 8),
        hurt("darkelves.archer", 6, 4, 7),
      ],
    },
  },
  {
    ...{ id: "riddle-two-wheels", map: "riddle-two-wheels-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 0, 2),
        at("necromancers.plague", 2, 2),
        at("necromancers.boneguard", 3, 1),
      ],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.shieldbearer", 5, 0, 41), hurt("dwarves.hammerer", 4, 4, 29)],
    },
  },
  {
    ...{ id: "riddle-wildfire", map: "riddle-wildfire-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 1, 5), at("darkelves.weaver", 1, 1)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.cannoneer", 6, 4, 6), hurt("dwarves.runesmith", 3, 2, 12)],
    },
  },
  {
    ...{ id: "riddle-oil-trail", map: "riddle-oil-trail-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.caller", 2, 0),
        at("necromancers.plague", 1, 0),
        at("necromancers.plague", 1, 3),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.archer", 7, 5, 13), hurt("darkelves.warden", 7, 1, 11)],
    },
  },
  {
    ...{ id: "riddle-oil-change", map: "riddle-oil-change-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.hurler", 3, 0), at("orcs.shaman", 2, 2)] },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.archer", 4, 1, 13),
        hurt("darkelves.archer", 4, 3, 13),
        hurt("darkelves.archer", 5, 0, 6),
      ],
    },
  },
  {
    ...{ id: "riddle-high-water", map: "riddle-high-water-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 2, 1), at("orcs.shaman", 3, 2), at("orcs.basher", 1, 4)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hammerer", 4, 1, 29), hurt("dwarves.axeman", 7, 4, 11)],
    },
  },
  {
    ...{ id: "riddle-washed-away", map: "riddle-washed-away-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.guard", 3, 1), at("humans.grenadier", 2, 2)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.brewer", 7, 2, 7), hurt("orcs.shaman", 5, 5, 8), hurt("orcs.thrower", 3, 3, 24)],
    },
  },
  {
    ...{ id: "riddle-sluice", map: "riddle-sluice-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 1, 2), at("darkelves.witch", 2, 2)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.cannoneer", 4, 2, 23), hurt("dwarves.bombardier", 4, 3, 28)],
    },
  },
  // Carts and seesaws, three each. None with bees: they only sting in the enemy's turn, which a puzzle does not have
  {
    ...{ id: "riddle-boarding", map: "riddle-boarding-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 4), at("orcs.basher", 0, 4), at("orcs.shaman", 1, 5)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.bombardier", 6, 3, 6), hurt("dwarves.axeman", 5, 4, 11)],
    },
  },
  {
    ...{ id: "riddle-timetable", map: "riddle-timetable-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 1, 1), at("humans.grenadier", 0, 1), at("humans.guard", 0, 2)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.reaper", 5, 1, 21),
        hurt("necromancers.reaper", 7, 1, 7),
        hurt("necromancers.archer", 7, 0, 8),
      ],
    },
  },
  {
    ...{ id: "riddle-express", map: "riddle-express-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.hunter", 2, 0), at("orcs.basher", 0, 4)] },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.runesmith", 5, 2, 27),
        hurt("dwarves.cannoneer", 7, 1, 12),
        hurt("dwarves.marksman", 6, 0, 24),
      ],
    },
  },
  {
    ...{ id: "riddle-counterweight", map: "riddle-counterweight-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.runesmith", 2, 4), at("dwarves.bombardier", 3, 3)] },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.archer", 7, 3, 9),
        hurt("darkelves.blade", 6, 4, 8),
        hurt("darkelves.weaver", 3, 1, 21),
      ],
    },
  },
  {
    ...{ id: "riddle-launch", map: "riddle-launch-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.boneguard", 1, 1), at("necromancers.plague", 3, 5)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.witch", 5, 2, 22), hurt("darkelves.witch", 6, 3, 7)],
    },
  },
  {
    ...{ id: "riddle-ups-and-downs", map: "riddle-ups-and-downs-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.nighthunter", 1, 1), at("darkelves.weaver", 0, 2)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.reaper", 7, 1, 10),
        hurt("necromancers.boneguard", 3, 0, 4),
        hurt("necromancers.lich", 3, 1, 18),
      ],
    },
  },
  // Bridges, avalanches and light, three each. None with rafts: they only drift once a round is over, which a puzzle never sees
  {
    ...{ id: "riddle-last-crossing", map: "riddle-last-crossing-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 0, 4), at("demons.horned", 0, 0)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.runesmith", 3, 2, 27), hurt("dwarves.bombardier", 3, 5, 28)],
    },
  },
  {
    ...{ id: "riddle-burnt-bridges", map: "riddle-burnt-bridges-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 1, 5), at("darkelves.witch", 0, 1)] },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.lich", 4, 4, 18),
        hurt("necromancers.boneguard", 3, 2, 35),
        hurt("necromancers.reaper", 4, 2, 37),
      ],
    },
  },
  {
    ...{ id: "riddle-loose-ends", map: "riddle-loose-ends-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 0, 1), at("demons.horned", 0, 5)] },
    defender: {
      faction: "dwarves",
      squads: [
        hurt("dwarves.bombardier", 3, 2, 28),
        hurt("dwarves.bombardier", 5, 3, 28),
        hurt("dwarves.runesmith", 4, 2, 27),
      ],
    },
  },
  {
    ...{ id: "riddle-quiet-please", map: "riddle-quiet-please-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.grenadier", 1, 1), at("humans.guard", 0, 1)] },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.nighthunter", 6, 5, 9),
        hurt("darkelves.assassin", 6, 3, 7),
        hurt("darkelves.warden", 3, 1, 31),
      ],
    },
  },
  {
    ...{ id: "riddle-black-run", map: "riddle-black-run-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.bloodpriest", 2, 2), at("demons.horned", 1, 1)] },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.lich", 5, 0, 13), hurt("necromancers.wraith", 4, 1, 25)],
    },
  },
  {
    ...{ id: "riddle-snowball", map: "riddle-snowball-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.hammerer", 2, 5), at("dwarves.bombardier", 1, 4)] },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.boneguard", 7, 4, 6), hurt("necromancers.plague", 4, 3, 25)],
    },
  },
  {
    ...{ id: "riddle-bright-idea", map: "riddle-bright-idea-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.bloodpriest", 3, 5), at("demons.horned", 1, 1), at("demons.spitter", 0, 5)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.champion", 5, 3, 11),
        hurt("humans.archmage", 7, 2, 7),
        hurt("humans.swordsman", 7, 4, 7),
      ],
    },
  },
  {
    ...{ id: "riddle-spotlight", map: "riddle-spotlight-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.shieldbearer", 3, 5), at("dwarves.hammerer", 3, 4)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.reaper", 6, 1, 5),
        hurt("necromancers.archer", 7, 3, 9),
        hurt("necromancers.skeleton", 4, 2, 5),
      ],
    },
  },
  {
    ...{ id: "riddle-hall-of-lights", map: "riddle-hall-of-lights-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 1, 4), at("orcs.brewer", 3, 2), at("orcs.brewer", 2, 1)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.witch", 6, 0, 7),
        hurt("darkelves.warden", 7, 2, 5),
        hurt("darkelves.weaver", 5, 5, 5),
      ],
    },
  },
  {
    ...{ id: "riddle-pull-me-out", map: "riddle-pull-me-out-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [stuck("orcs.brewer", 2, 3), at("orcs.brawler", 0, 5), at("orcs.hunter", 2, 2)],
    },
    defender: {
      faction: "demons",
      squads: [hurt("demons.imp", 4, 3, 19), hurt("demons.imp", 6, 4, 12)],
    },
  },
  {
    ...{ id: "riddle-all-for-one", map: "riddle-all-for-one-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [stuck("humans.swordsman", 3, 3), at("humans.crossbow", 1, 3), at("humans.guard", 3, 4)],
    },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.boneguard", 7, 1, 6), hurt("necromancers.skeleton", 5, 1, 30)],
    },
  },
  {
    ...{ id: "riddle-nick-of-time", map: "riddle-nick-of-time-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        stuck("necromancers.plague", 1, 2),
        at("necromancers.caller", 2, 5),
        at("necromancers.caller", 0, 2),
      ],
    },
    defender: {
      faction: "demons",
      squads: [
        hurt("demons.bloodpriest", 7, 4, 7),
        hurt("demons.horned", 6, 1, 6),
        hurt("demons.warlock", 6, 4, 7),
      ],
    },
  },
  {
    ...{ id: "riddle-cold-delivery", map: "riddle-cold-delivery-place", puzzle: true },
    task: { kind: "raze", side: "attacker", at: [{ column: 6, row: 0 }] },
    attacker: { faction: "dwarves", squads: [at("dwarves.hammerer", 1, 2), at("dwarves.hammerer", 2, 5)] },
    defender: {
      faction: "necromancers",
      squads: [at("necromancers.boneguard", 5, 2), at("necromancers.archer", 5, 5)],
    },
  },
  {
    ...{ id: "riddle-relay", map: "riddle-relay-place", puzzle: true },
    task: { kind: "raze", side: "attacker", at: [{ column: 6, row: 0 }] },
    attacker: { faction: "orcs", squads: [at("orcs.hunter", 2, 0), at("orcs.shaman", 2, 3)] },
    defender: { faction: "dwarves", squads: [at("dwarves.marksman", 4, 3), at("dwarves.runesmith", 4, 1)] },
  },
  {
    ...{ id: "riddle-kind-regards", map: "riddle-kind-regards-place", puzzle: true },
    task: { kind: "raze", side: "attacker", at: [{ column: 7, row: 5 }] },
    attacker: { faction: "humans", squads: [at("humans.priest", 1, 2), at("humans.swordsman", 3, 5)] },
    defender: {
      faction: "orcs",
      squads: [at("orcs.hurler", 4, 2), at("orcs.brewer", 5, 0), at("orcs.berserker", 7, 2)],
    },
  },
  {
    ...{ id: "riddle-changing-places", map: "riddle-changing-places-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.plague", 2, 4),
        at("necromancers.plague", 3, 0),
        at("necromancers.boneguard", 2, 0),
      ],
    },
    defender: {
      faction: "humans",
      squads: [hurt("humans.champion", 7, 4, 35), hurt("humans.grenadier", 5, 0, 7)],
    },
  },
  {
    ...{ id: "riddle-one-each", map: "riddle-one-each-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 1, 3), at("demons.bloodpriest", 1, 0), at("demons.horned", 0, 4)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.weaver", 7, 1, 8), hurt("darkelves.assassin", 5, 1, 34)],
    },
  },
  {
    ...{ id: "riddle-fetched-out", map: "riddle-fetched-out-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 1, 0), at("orcs.shaman", 2, 3), at("orcs.basher", 0, 0)],
    },
    defender: {
      faction: "demons",
      squads: [hurt("demons.tormentor", 4, 3, 12), hurt("demons.bloodpriest", 5, 2, 7)],
    },
  },
  {
    ...{ id: "riddle-frying-pan", map: "riddle-frying-pan-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.bloodpriest", 1, 4), at("demons.horned", 0, 2), at("demons.spitter", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [hurt("humans.archmage", 6, 4, 17), hurt("humans.grenadier", 6, 2, 8)],
    },
  },
  {
    ...{ id: "riddle-long-arm", map: "riddle-long-arm-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 2, 4), at("demons.bloodpriest", 1, 5), at("demons.horned", 1, 1)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.bombardier", 7, 4, 8), hurt("dwarves.hammerer", 6, 0, 29)],
    },
  },
  {
    ...{ id: "riddle-make-room", map: "riddle-make-room-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 1, 5), at("darkelves.weaver", 1, 1)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.cannoneer", 6, 4, 8), hurt("dwarves.runesmith", 3, 2, 27)],
    },
  },
  {
    ...{ id: "riddle-front-row", map: "riddle-front-row-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.grenadier", 3, 1), at("humans.guard", 2, 3)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.brewer", 5, 3, 16), hurt("orcs.brawler", 7, 4, 8), hurt("orcs.thrower", 6, 2, 8)],
    },
  },
  {
    ...{ id: "riddle-borrowed-strength", map: "riddle-borrowed-strength-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 0, 1), at("orcs.brewer", 1, 0), at("orcs.shaman", 3, 4)],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.nighthunter", 5, 1, 11), hurt("darkelves.archer", 4, 0, 16)],
    },
  },
  {
    ...{ id: "riddle-over-the-fence", map: "riddle-over-the-fence-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 3, 3), at("orcs.shaman", 1, 4), at("orcs.basher", 3, 0)],
    },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.wraith", 7, 2, 9), hurt("necromancers.boneguard", 4, 4, 35)],
    },
  },
  {
    ...{ id: "riddle-express-delivery", map: "riddle-express-delivery-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 3, 3), at("demons.bloodpriest", 2, 4)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.priest", 7, 0, 9),
        hurt("humans.lancer", 7, 2, 8),
        hurt("humans.crossbow", 7, 4, 20),
      ],
    },
  },
  {
    ...{ id: "riddle-grand-entrance", map: "riddle-grand-entrance-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.tormentor", 1, 1), at("demons.spitter", 2, 5)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.grenadier", 7, 2, 9), hurt("humans.priest", 3, 3, 20)],
    },
  },
  {
    ...{ id: "riddle-weeds", map: "riddle-weeds-place", puzzle: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 1, 4), at("humans.archmage", 1, 2), at("humans.guard", 0, 0)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.lich", 4, 2, 18),
        hurt("necromancers.wraith", 7, 3, 10),
        hurt("necromancers.caller", 3, 1, 9),
      ],
    },
  },
  {
    ...{ id: "riddle-side-salad", map: "riddle-side-salad-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.grenadier", 3, 1), at("humans.archmage", 2, 4)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.thrower", 6, 4, 9), hurt("orcs.thrower", 4, 4, 12), hurt("orcs.brewer", 3, 0, 8)],
    },
  },
  {
    ...{ id: "riddle-wake-up-call", map: "riddle-wake-up-call-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.weaver", 0, 0), at("darkelves.warden", 0, 5), at("darkelves.witch", 1, 4)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.basher", 7, 1, 10), hurt("orcs.hurler", 4, 4, 22)] },
  },
  {
    ...{ id: "riddle-morning-grouch", map: "riddle-morning-grouch-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 1, 5), at("darkelves.weaver", 1, 1)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.cannoneer", 4, 2, 23), hurt("dwarves.runesmith", 6, 4, 11)],
    },
  },
  {
    ...{ id: "riddle-knock-twice", map: "riddle-knock-twice-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 1, 1), at("orcs.shaman", 2, 1), at("orcs.basher", 1, 3)],
    },
    defender: {
      faction: "demons",
      squads: [
        hurt("demons.tormentor", 6, 0, 11),
        hurt("demons.lasher", 7, 0, 19),
        hurt("demons.horned", 3, 0, 19),
      ],
    },
  },
  {
    ...{ id: "riddle-fire-and-ice", map: "riddle-fire-and-ice-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.bloodpriest", 1, 3), at("demons.spitter", 2, 4)] },
    defender: {
      faction: "humans",
      squads: [hurt("humans.archmage", 7, 4, 8), hurt("humans.priest", 4, 3, 9)],
    },
  },
  {
    ...{ id: "riddle-caught-cold", map: "riddle-caught-cold-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.witch", 1, 3), at("darkelves.warden", 3, 0)] },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hookman", 7, 4, 7), hurt("dwarves.hammerer", 4, 0, 8)],
    },
  },
  {
    ...{ id: "riddle-handle-with-care", map: "riddle-handle-with-care-place", puzzle: true },
    attacker: { faction: "orcs", squads: [at("orcs.brawler", 3, 3), at("orcs.shaman", 1, 2)] },
    defender: {
      faction: "demons",
      squads: [hurt("demons.spitter", 5, 1, 10), hurt("demons.horned", 3, 1, 42)],
    },
  },
  {
    ...{ id: "riddle-left-right", map: "riddle-left-right-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.lich", 1, 3), at("necromancers.boneguard", 0, 5)],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.shaman", 3, 2, 20), hurt("orcs.basher", 3, 3, 41)] },
  },
  {
    ...{ id: "riddle-do-not-open", map: "riddle-do-not-open-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.fiend", 2, 5), at("demons.lasher", 3, 1)] },
    defender: { faction: "orcs", squads: [hurt("orcs.shaman", 5, 2, 13), hurt("orcs.thrower", 3, 2, 24)] },
  },
  {
    ...{ id: "riddle-last-straw", map: "riddle-last-straw-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 3, 4), at("orcs.shaman", 2, 3), at("orcs.brewer", 3, 2)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.archer", 7, 1, 7),
        hurt("darkelves.blade", 7, 4, 27),
        hurt("darkelves.weaver", 5, 5, 7),
      ],
    },
  },
  {
    ...{ id: "riddle-no-kidding", map: "riddle-no-kidding-place", puzzle: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.runesmith", 2, 0), at("dwarves.shieldbearer", 2, 4)],
    },
    defender: {
      faction: "humans",
      squads: [hurt("humans.swordsman", 4, 2, 28), hurt("humans.grenadier", 6, 0, 6)],
    },
  },
  {
    ...{ id: "riddle-one-wash", map: "riddle-one-wash-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 1, 5),
        at("necromancers.archer", 2, 2),
        at("necromancers.caller", 0, 1),
      ],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.champion", 7, 0, 6),
        hurt("humans.champion", 5, 2, 35),
        hurt("humans.archmage", 6, 0, 8),
      ],
    },
  },
  {
    ...{ id: "riddle-clean-sweep", map: "riddle-clean-sweep-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.bloodpriest", 1, 1), at("demons.horned", 1, 0), at("demons.spitter", 0, 1)],
    },
    defender: {
      faction: "orcs",
      squads: [
        hurt("orcs.berserker", 5, 3, 15),
        hurt("orcs.berserker", 6, 3, 8),
        hurt("orcs.berserker", 5, 1, 36),
      ],
    },
  },
  {
    ...{ id: "riddle-double-rinse", map: "riddle-double-rinse-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.warden", 3, 0), at("darkelves.nighthunter", 3, 1), at("darkelves.witch", 3, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [hurt("dwarves.hammerer", 6, 3, 29), hurt("dwarves.axeman", 4, 2, 37)],
    },
  },
  {
    ...{ id: "riddle-slippery-slope", map: "riddle-slippery-slope-place", puzzle: true },
    attacker: { faction: "dwarves", squads: [at("dwarves.marksman", 0, 3), at("dwarves.hookman", 0, 4)] },
    defender: {
      faction: "demons",
      squads: [hurt("demons.warlock", 4, 2, 19), hurt("demons.tormentor", 4, 3, 23)],
    },
  },
  {
    ...{ id: "riddle-soft-soap", map: "riddle-soft-soap-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 1, 2), at("demons.bloodpriest", 2, 0)] },
    defender: {
      faction: "necromancers",
      squads: [hurt("necromancers.lich", 4, 0, 8), hurt("necromancers.skeleton", 4, 3, 30)],
    },
  },
  {
    ...{ id: "riddle-into-the-loop", map: "riddle-into-the-loop-place", puzzle: true },
    attacker: { faction: "demons", squads: [at("demons.horned", 2, 4), at("demons.tormentor", 1, 1)] },
    defender: { faction: "orcs", squads: [hurt("orcs.hurler", 5, 2, 8), hurt("orcs.hunter", 7, 4, 8)] },
  },
  {
    ...{ id: "riddle-there-and-back", map: "riddle-there-and-back-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.plague", 1, 3), at("necromancers.plague", 0, 1)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.guard", 5, 2, 5),
        hurt("humans.grenadier", 4, 3, 16),
        hurt("humans.swordsman", 5, 5, 14),
      ],
    },
  },
  {
    ...{ id: "riddle-around-the-corner", map: "riddle-around-the-corner-place", puzzle: true },
    attacker: { faction: "humans", squads: [at("humans.crossbow", 0, 4), at("humans.grenadier", 0, 3)] },
    defender: {
      faction: "orcs",
      squads: [hurt("orcs.hunter", 5, 5, 16), hurt("orcs.berserker", 7, 4, 8), hurt("orcs.shaman", 3, 5, 8)],
    },
  },
  {
    ...{ id: "riddle-flying-visit", map: "riddle-flying-visit-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.lich", 0, 4),
        at("necromancers.plague", 1, 5),
        at("necromancers.caller", 2, 2),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [hurt("darkelves.knifer", 5, 2, 18), hurt("darkelves.warden", 5, 1, 12)],
    },
  },
  {
    ...{ id: "riddle-scenic-flight", map: "riddle-scenic-flight-place", puzzle: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.caller", 1, 1),
        at("necromancers.archer", 1, 5),
        at("necromancers.boneguard", 1, 2),
      ],
    },
    defender: { faction: "orcs", squads: [hurt("orcs.brawler", 7, 1, 16), hurt("orcs.berserker", 6, 0, 13)] },
  },
  {
    ...{ id: "riddle-small-fry", map: "riddle-small-fry-place", puzzle: true },
    attacker: { faction: "darkelves", squads: [at("darkelves.weaver", 1, 0), at("darkelves.weaver", 1, 1)] },
    defender: { faction: "orcs", squads: [hurt("orcs.shaman", 6, 3, 20), hurt("orcs.basher", 7, 2, 6)] },
  },
  {
    ...{ id: "riddle-off-the-hook", map: "riddle-off-the-hook-place", puzzle: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.tormentor", 1, 0), at("demons.bloodpriest", 0, 4), at("demons.horned", 1, 5)],
    },
    defender: {
      faction: "darkelves",
      squads: [
        hurt("darkelves.witch", 7, 2, 22),
        hurt("darkelves.nighthunter", 5, 5, 15),
        hurt("darkelves.witch", 6, 3, 22),
      ],
    },
  },
  {
    ...{ id: "riddle-big-fish", map: "riddle-big-fish-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.weaver", 0, 3), at("darkelves.witch", 1, 2), at("darkelves.witch", 1, 0)],
    },
    defender: {
      faction: "demons",
      squads: [hurt("demons.bloodpriest", 7, 2, 26), hurt("demons.horned", 6, 3, 42)],
    },
  },
  {
    ...{ id: "riddle-ice-fishing", map: "riddle-ice-fishing-place", puzzle: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brewer", 0, 1), at("orcs.basher", 1, 3), at("orcs.shaman", 3, 3)],
    },
    defender: {
      faction: "humans",
      squads: [
        hurt("humans.grenadier", 4, 2, 8),
        hurt("humans.crossbow", 6, 5, 20),
        hurt("humans.champion", 7, 4, 4),
      ],
    },
  },
  {
    ...{ id: "riddle-hook-line", map: "riddle-hook-line-place", puzzle: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.witch", 0, 0), at("darkelves.witch", 1, 3), at("darkelves.weaver", 0, 5)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        hurt("necromancers.reaper", 7, 4, 37),
        hurt("necromancers.lich", 5, 2, 18),
        hurt("necromancers.boneguard", 4, 2, 35),
      ],
    },
  },
] satisfies BattleDef[];
