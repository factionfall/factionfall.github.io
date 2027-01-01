// The training ground: small battles, always the same, each about one thing that wins them. The enemies begin
// at the easiest level. Measured with scripts/agent/lessons.mjs.
import type { BattleDef, MapDef } from "../../src/story/types.ts";

const legend = { g: "grass", s: "snow", i: "ice", x: "abyss", f: "flagstone", h: "heath", m: "moss" };
const more = { d: "sand", p: "spikes", r: "grate", u: "dunes", o: "moon-gate", w: "stream-up" };
const latest = { b: "brambles", k: "planks", t: "thicket" };
const rare = { w: "webs", q: "spring" };
const runes = { m: "rune-might", v: "rune-ward", c: "crater" };
const red = { d: "sand", e: "red-sand" };
const pond = { g: "moss", a: "shallows" };
const river = { b: "bed-down" };
const heights = { b: "rope-bridge", d: "snowfield-down" };
const lake = { y: "deep-water", j: "raft-east" };
const works = { r: "cart-rails", w: "swing-board" };

export const maps = [
  // The tutorial. A barrel in the middle of whoever comes, and two holes that leave a way between them
  {
    id: "first-yard",
    legend: { g: legend.g, x: legend.x },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 x0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 x0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [{ obstacle: "barrel", column: 6, row: 2 }],
  },
  {
    id: "drill-yard",
    legend: { g: legend.g },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [
      { obstacle: "barrel", column: 4, row: 2 },
      { obstacle: "barrel", column: 5, row: 4 },
      { obstacle: "crates", column: 3, row: 0 },
    ],
  },
  // A narrow way between two holes
  {
    id: "drill-ledge",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
    ],
  },
  {
    id: "drill-ice",
    legend: { s: legend.s, i: legend.i, x: legend.x },
    rows: [
      "s0 s0 s0 s0 i0 i0 s0 s0 s0",
      "s0 s0 s0 i0 i0 i0 i0 x0 s0",
      "s0 s0 s0 i0 i0 i0 i0 i0 x0",
      "s0 s0 s0 i0 i0 i0 i0 x0 s0",
      "s0 s0 s0 i0 i0 i0 i0 i0 s0",
      "s0 s0 s0 s0 i0 i0 s0 s0 s0",
    ],
  },
  {
    id: "drill-lever",
    legend: { d: more.d, r: more.r },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 r0 r0 r0 r0 d0",
      "d0 d0 d0 d0 r0 r0 r0 r0 d0",
      "d0 d0 d0 d0 r0 r0 r0 r0 d0",
      "d0 d0 d0 d0 r0 r0 r0 r0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [{ obstacle: "spike-lever", column: 2, row: 1 }],
  },
  {
    id: "drill-hill",
    legend: { m: legend.m, h: legend.h },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 h1 h1 m0 m0 m0 m0 m0 m0",
      "m0 m0 h1 h1 h1 m0 m0 m0 m0 m0",
      "m0 m0 h1 h1 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
  },
  // Spikes in front of whoever shoots
  {
    id: "drill-hook",
    legend: { d: more.d, p: more.p, u: more.u },
    rows: [
      "d0 d0 d0 d0 d0 p0 d0 d0 d0",
      "d0 d0 d0 d0 p0 p0 d0 d0 d0",
      "d0 d0 d0 d0 p0 p0 d0 d0 d0",
      "d0 d0 d0 d0 p0 p0 d0 d0 d0",
      "d0 d0 d0 d0 d0 p0 d0 d0 d0",
      "d0 u0 u0 d0 d0 d0 d0 d0 d0",
    ],
  },
  // The long way around the chasm, and the short one through it
  {
    id: "drill-gates",
    legend: { f: legend.f, x: legend.x, o: more.o },
    rows: [
      "f0 f0 f0 f0 x0 x0 f0 f0 f0",
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 o0 f0 x0 x0 f0 o0 f0",
      "f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
  },
  // It flows up, and over the edge there
  {
    id: "drill-river",
    legend: { g: legend.g, x: legend.x, w: more.w },
    rows: [
      "g0 g0 g0 g0 g0 x0 x0 g0 g0",
      "g0 g0 g0 g0 x0 x0 g0 g0 g0",
      "g0 g0 g0 g0 w0 w0 g0 g0 g0",
      "g0 g0 g0 w0 w0 g0 g0 g0 g0",
      "g0 g0 g0 w0 w0 g0 g0 g0 g0",
      "g0 g0 w0 w0 g0 g0 g0 g0 g0",
    ],
  },
  {
    id: "drill-posts",
    legend: { d: more.d, u: more.u },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 u0 u0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "thorn-post", column: 5, row: 1 },
      { obstacle: "thorn-post", column: 5, row: 2 },
      { obstacle: "thorn-post", column: 5, row: 3 },
      { obstacle: "thorn-post", column: 5, row: 4 },
    ],
  },
  {
    id: "drill-throne",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "wall", column: 5, row: 2 },
      { obstacle: "wall", column: 5, row: 3 },
    ],
  },
  // The wind blows up here, over the edge
  {
    id: "drill-ridge",
    legend: { h: legend.h, x: legend.x },
    rows: [
      "h0 h0 h0 x0 x0 x0 x0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
    ],
    obstacles: [{ obstacle: "pillar", column: 2, row: 3 }],
  },
  // Spikes that rise and sink across the whole way
  {
    id: "drill-clock",
    legend: { f: legend.f, r: more.r },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 r0 r0 r0 f0 f0 f0",
      "f0 f0 f0 r0 r0 r0 f0 f0 f0",
      "f0 f0 f0 r0 r0 r0 f0 f0 f0",
      "f0 f0 f0 r0 r0 r0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
  },
  // A river across the way with a hole at one end, and it runs away from it for two rounds
  {
    id: "drill-tide",
    legend: { m: legend.m, w: more.w, x: legend.x },
    rows: [
      "m0 m0 m0 m0 w0 m0 m0 m0 m0",
      "m0 m0 m0 m0 w0 m0 m0 m0 m0",
      "m0 m0 m0 m0 w0 w0 m0 m0 m0",
      "m0 m0 m0 m0 w0 m0 m0 m0 m0",
      "m0 m0 m0 x0 w0 m0 m0 m0 m0",
      "m0 m0 m0 x0 x0 m0 m0 m0 m0",
    ],
  },
  // Four hexes from each mushroom back to the hole: that is where somebody comes down
  {
    id: "drill-caps",
    legend: { m: legend.m, x: legend.x },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 x0 m0 m0 m0 m0 m0 m0",
      "m0 m0 x0 m0 m0 m0 m0 m0 m0",
      "m0 m0 x0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
    obstacles: [
      { obstacle: "spring-cap", column: 6, row: 1 },
      { obstacle: "spring-cap", column: 6, row: 2 },
      { obstacle: "spring-cap", column: 6, row: 3 },
    ],
  },
  // Two rows, and whoever comes has to walk between them
  {
    id: "drill-columns",
    legend: { m: legend.m },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
    obstacles: [3, 5, 7].flatMap((column) => [
      { obstacle: "loose-column", column, row: 1 },
      { obstacle: "loose-column", column, row: 3 },
    ]),
  },
  // They stand around the oil already, and the powder is within reach
  {
    id: "drill-oil",
    legend: { f: legend.f },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0"),
    obstacles: [
      { obstacle: "oil-keg", column: 5, row: 2 },
      { obstacle: "oil-keg", column: 7, row: 3 },
      { obstacle: "barrel", column: 5, row: 1 },
    ],
  },
  // The cannons stand in the pond, with a keg at their feet
  {
    id: "drill-steam",
    legend: { g: pond.g, a: pond.a },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 a0 a0 g0 g0",
      "g0 g0 g0 g0 g0 g0 a0 a0 a0 a0 g0",
      "g0 g0 g0 g0 g0 g0 g0 a0 a0 a0 g0",
      "g0 g0 g0 g0 g0 g0 a0 a0 a0 a0 g0",
      "g0 g0 g0 g0 g0 g0 g0 a0 a0 g0 g0",
    ],
    obstacles: [
      { obstacle: "barrel", column: 7, row: 1 },
      { obstacle: "barrel", column: 7, row: 3 },
    ],
  },
  // One hex on, clockwise, is a hole for whoever stands on the far side
  {
    id: "drill-wheels",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [{ obstacle: "turntable", column: 4, row: 2 }],
  },
  // The only way leads through the bed, and at its end is a hole
  {
    id: "drill-valley",
    legend: { m: legend.m, x: legend.x, b: river.b },
    rows: [
      "m0 m0 m0 m0 b0 b0 m0 m0 m0 m0",
      "m0 m0 m0 m0 b0 b0 m0 m0 m0 m0",
      "m0 m0 m0 m0 b0 b0 m0 m0 m0 m0",
      "m0 m0 m0 m0 b0 b0 m0 m0 m0 m0",
      "m0 m0 m0 m0 x0 x0 m0 m0 m0 m0",
    ],
    obstacles: [{ obstacle: "river-dam", column: 2, row: 2 }],
  },
  // Between the holes there is only the track, and where it bends another one lies straight ahead
  {
    id: "drill-track",
    legend: { m: legend.m, x: legend.x, r: works.r },
    rows: [
      "m0 m0 m0 m0 x0 x0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 x0 x0 m0 m0 m0 m0 m0",
      "m0 m0 m0 r0 r0 r0 r0 x0 m0 m0 m0",
      "m0 m0 m0 m0 x0 x0 r0 m0 m0 m0 m0",
      "m0 m0 m0 m0 x0 x0 m0 m0 m0 m0 m0",
    ],
    obstacles: [{ obstacle: "mine-cart", column: 3, row: 2 }],
  },
  // Two seesaws are the only bridges, and three hexes behind each is a hole
  {
    id: "drill-planks",
    legend: { g: legend.g, x: legend.x, w: works.w },
    rows: [
      "g0 g0 g0 g0 x0 x0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 w0 w0 g0 g0 x0 g0 g0",
      "g0 g0 g0 g0 x0 x0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 w0 w0 g0 g0 x0 g0 g0",
      "g0 g0 g0 g0 x0 x0 g0 g0 g0 g0 g0",
    ],
  },
  // They come past the hives, and the pond is on this side
  {
    id: "drill-hives",
    legend: { g: legend.g, a: pond.a },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 a0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 a0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 a0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [
      { obstacle: "beehive", column: 7, row: 1 },
      { obstacle: "beehive", column: 6, row: 2 },
      { obstacle: "beehive", column: 7, row: 3 },
    ],
  },
  // The only way leads over the bridge, and the post is on this side
  {
    id: "drill-ropes",
    legend: { h: legend.h, x: legend.x, b: heights.b },
    rows: [
      "h0 h0 h0 h0 x0 x0 h0 h0",
      "h0 h0 h0 h0 x0 x0 h0 h0",
      "h0 h0 h0 h0 b0 b0 h0 h0",
      "h0 h0 h0 h0 x0 x0 h0 h0",
      "h0 h0 h0 h0 x0 x0 h0 h0",
    ],
    obstacles: [{ obstacle: "bridge-post", column: 3, row: 3 }],
  },
  // They come along below the slope, and behind them it goes down
  {
    id: "drill-slope",
    legend: { s: legend.s, x: legend.x, d: heights.d },
    rows: [
      "s0 s0 s0 d0 d0 d0 d0 x0 x0 x0 x0",
      "s0 s0 s0 d0 d0 d0 d0 s0 s0 s0 s0",
      "s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0",
      "s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0",
      "x0 x0 x0 x0 x0 x0 x0 x0 x0 x0 x0",
    ],
    obstacles: [{ obstacle: "gong", column: 2, row: 1 }],
  },
  // Nobody gets to the other shore on foot
  {
    id: "drill-ferry",
    legend: { g: legend.g, y: lake.y, j: lake.j },
    rows: [
      "g0 g0 g0 y0 y0 y0 y0 g0 g0 g0",
      "g0 g0 g0 j0 j0 y0 y0 g0 g0 g0",
      "g0 g0 g0 j0 j0 y0 y0 g0 g0 g0",
      "g0 g0 g0 j0 j0 y0 y0 g0 g0 g0",
      "g0 g0 g0 y0 y0 y0 y0 g0 g0 g0",
    ],
  },
  // Four hexes wide: whoever is slow does not get through without help
  {
    id: "drill-quicksand",
    legend: { d: "sand", y: "quicksand" },
    rows: [
      "d0 d0 d0 y0 y0 y0 y0 d0 d0 d0",
      "d0 d0 d0 y0 y0 y0 y0 d0 d0 d0",
      "d0 d0 d0 y0 y0 y0 y0 d0 d0 d0",
      "d0 d0 d0 y0 y0 y0 y0 d0 d0 d0",
      "d0 d0 d0 y0 y0 y0 y0 d0 d0 d0",
    ],
  },
  // Nobody climbs up there. Those at the foot of it take turns: one boils while the others are still
  {
    id: "drill-geyser",
    legend: { g: legend.g, v: "geyser-east", h: "geyser-east-hot" },
    rows: [
      "g0 g0 g0 g0 g2 g2 g2 g2 g2",
      "g0 g0 g0 v0 g2 g2 g2 g2 g2",
      "g0 g0 g0 h0 g2 g2 g2 g2 g2",
      "g0 g0 g0 v0 g2 g2 g2 g2 g2",
      "g0 g0 g0 g0 g2 g2 g2 g2 g2",
    ],
  },
  // The light goes up and away, until somebody turns the mirror
  {
    id: "drill-lamp",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "x0 x0 x0 x0 x0 x0 x0 x0 x0 x0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0 f0",
      "x0 x0 x0 x0 x0 x0 x0 x0 x0 x0",
    ],
    obstacles: [
      { obstacle: "sun-lamp-east", column: 0, row: 1 },
      { obstacle: "mirror-up", column: 2, row: 1 },
      { obstacle: "mirror-down", column: 3, row: 2 },
    ],
  },
  // The pots lie on this side, those who should stand in the smoke on the other: a push sends them over
  {
    id: "drill-smoke",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "smoke-pot", column: 3, row: 1 },
      { obstacle: "smoke-pot", column: 3, row: 2 },
      { obstacle: "smoke-pot", column: 3, row: 3 },
    ],
  },
  // The slow ones are closer to the glass
  {
    id: "drill-hours",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [{ obstacle: "hourglass", column: 2, row: 2 }],
  },
  // No way over to the others but one
  {
    id: "drill-swap",
    legend: { f: legend.f, x: "abyss" },
    rows: [
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "swap-stone", column: 3, row: 1 },
      { obstacle: "swap-stone", column: 3, row: 3 },
    ],
  },
  // Far enough apart that a push brings them right to the others
  {
    id: "drill-bomb",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "bomb", column: 3, row: 1 },
      { obstacle: "bomb", column: 3, row: 3 },
    ],
  },
  // Whoever steps up to the edge is nearest to a doll, on both sides
  {
    id: "drill-doll",
    legend: { f: legend.f, x: "abyss" },
    rows: [
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "voodoo-doll", column: 3, row: 1 },
      { obstacle: "voodoo-doll", column: 3, row: 3 },
    ],
  },
  // Room enough to make one bigger before they are there
  {
    id: "drill-snowball",
    legend: { s: legend.s },
    rows: Array.from({ length: 5 }, () => "s0 s0 s0 s0 s0 s0 s0 s0 s0 s0 s0"),
    obstacles: [
      { obstacle: "snowball", column: 2, row: 1 },
      { obstacle: "snowball", column: 2, row: 3 },
    ],
  },
  // It lies where they come from, and out of reach of whoever stays where they are
  {
    id: "drill-dragon",
    legend: { a: "ash" },
    rows: Array.from({ length: 5 }, () => "a0 a0 a0 a0 a0 a0 a0 a0 a0 a0 a0"),
    obstacles: [{ obstacle: "dragon-asleep", column: 7, row: 2 }],
  },
  // No way across, except through the air
  {
    id: "drill-cannon",
    legend: { d: "sand", x: "abyss" },
    rows: Array.from({ length: 5 }, () => "d0 d0 d0 d0 x0 x0 d0 d0 d0 d0"),
    obstacles: [
      { obstacle: "circus-cannon", column: 2, row: 1 },
      { obstacle: "circus-cannon", column: 2, row: 3 },
    ],
  },
  // The gap between them is the shortest way, and both can reach into it
  {
    id: "drill-snapjaw",
    legend: { g: legend.g },
    rows: Array.from({ length: 5 }, () => "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0"),
    obstacles: [
      { obstacle: "snapjaw", column: 5, row: 1 },
      { obstacle: "snapjaw", column: 5, row: 3 },
    ],
  },
  // They stand with their backs to it
  {
    id: "drill-jack",
    legend: { f: legend.f, x: "abyss" },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 x0 x0 f0"),
    obstacles: [
      { obstacle: "jack-box", column: 4, row: 1 },
      { obstacle: "jack-box", column: 4, row: 3 },
    ],
  },
  // On the own side of the middle: whoever waits there is well off
  {
    id: "drill-goat",
    legend: { g: legend.g },
    rows: Array.from({ length: 5 }, () => "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0"),
    obstacles: [
      { obstacle: "scapegoat", column: 3, row: 1 },
      { obstacle: "scapegoat", column: 3, row: 3 },
    ],
  },
  // Two who are stronger, and cakes between them and you
  {
    id: "drill-cake",
    legend: { f: legend.f },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0"),
    obstacles: [
      { obstacle: "cake-stand", column: 3, row: 1 },
      { obstacle: "cake-stand", column: 3, row: 3 },
    ],
  },
  // Three hexes of soap, one more to slide, and then there is nothing
  {
    id: "drill-tub",
    legend: { f: legend.f, x: "abyss" },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 x0 x0 f0"),
    obstacles: [
      { obstacle: "wash-tub", column: 4, row: 1 },
      { obstacle: "wash-tub", column: 4, row: 3 },
    ],
  },
  // A rack in front, and a crowd where the triangle goes
  {
    id: "drill-boomerang",
    legend: { g: legend.g },
    rows: Array.from({ length: 6 }, () => "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0"),
    obstacles: [{ obstacle: "boomerang-rack", column: 3, row: 1 }],
  },
  // A gate for one, and two beds behind it
  {
    id: "drill-bed",
    legend: { f: legend.f },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0"),
    obstacles: [
      { obstacle: "camp-bed", column: 1, row: 1 },
      { obstacle: "camp-bed", column: 1, row: 3 },
      ...[0, 1, 3, 4].map((row) => ({ obstacle: "wall", column: 4, row })),
    ],
  },
  // They shoot over the chasm, and only the rods reach them there
  {
    id: "drill-rod",
    legend: { f: legend.f, x: "abyss" },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 x0 f0 f0 f0 f0"),
    obstacles: [
      { obstacle: "fishing-rod", column: 2, row: 1 },
      { obstacle: "fishing-rod", column: 2, row: 3 },
    ],
  },
  // Two pots, and two in iron who are slow
  {
    id: "drill-chilli",
    legend: { f: legend.f },
    rows: Array.from({ length: 5 }, () => "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0"),
    obstacles: [
      { obstacle: "chilli-pot", column: 2, row: 1 },
      { obstacle: "chilli-pot", column: 2, row: 3 },
    ],
  },
  // As close to it as the others
  {
    id: "drill-totem",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [{ obstacle: "totem", column: 4, row: 2 }],
  },
  {
    id: "drill-cage",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [{ obstacle: "cage", column: 3, row: 2 }],
  },
  // Shooters behind a fence
  {
    id: "drill-fence",
    legend: { m: legend.m },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
    obstacles: [
      { obstacle: "palisade", column: 5, row: 1 },
      { obstacle: "palisade", column: 5, row: 2 },
      { obstacle: "palisade", column: 5, row: 3 },
      { obstacle: "palisade", column: 5, row: 4 },
    ],
  },
  // A ballista, and a whole row in front of it
  {
    id: "drill-range",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [{ obstacle: "ballista", column: 3, row: 2 }],
  },
  // A hedge that grows on both sides
  {
    id: "drill-thorns",
    legend: { g: legend.g, f: legend.f, b: latest.b },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "g0 g0 g0 g0 b0 b0 g0 g0 g0",
      "g0 g0 g0 g0 b0 b0 g0 g0 g0",
      "g0 g0 g0 g0 b0 b0 g0 g0 g0",
      "g0 g0 g0 g0 b0 b0 g0 g0 g0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
  },
  // Wide and open, so that shooters see everybody
  {
    id: "drill-murk",
    legend: { m: legend.m, t: latest.t },
    rows: [
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 t0 m0 m0 m0 t0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 t0 m0 m0 m0 t0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
  },
  // Over the chasm only on old boards
  {
    id: "drill-boards",
    legend: { f: legend.f, x: legend.x, k: latest.k },
    rows: [
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 k0 f0 f0 f0 f0",
      "f0 f0 f0 f0 k0 f0 f0 f0 f0",
      "f0 f0 f0 f0 k0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 f0 f0 f0 f0",
    ],
  },
  // One way through, with the chasm on both sides, and the gong in front of it
  {
    id: "drill-gong",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 f0 f0 x0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 x0 x0 f0 f0",
    ],
    obstacles: [{ obstacle: "gong", column: 4, row: 2 }],
  },
  // A banner far behind, for those who shoot
  {
    id: "drill-banner",
    legend: { h: legend.h },
    rows: [
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
    ],
    obstacles: [{ obstacle: "war-banner", column: 1, row: 2 }],
  },
  // Springs behind the learner
  {
    id: "drill-spring",
    legend: { m: legend.m, q: rare.q },
    rows: [
      "m0 q0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "q0 m0 q0 m0 m0 m0 m0 m0 m0 m0",
      "m0 m0 m0 m0 m0 m0 m0 m0 m0 m0",
      "m0 q0 m0 m0 m0 m0 m0 m0 m0 m0",
    ],
  },
  // Webs from edge to edge
  {
    id: "drill-webs",
    legend: { f: legend.f, w: rare.w },
    rows: [
      "f0 f0 f0 f0 w0 w0 f0 f0 f0 f0",
      "f0 f0 f0 f0 w0 w0 w0 f0 f0 f0",
      "f0 f0 f0 f0 w0 w0 f0 f0 f0 f0",
      "f0 f0 f0 f0 w0 w0 w0 f0 f0 f0",
      "f0 f0 f0 f0 w0 w0 f0 f0 f0 f0",
    ],
  },
  // Pots between the two, and enemies with armour that hardly a bolt gets through
  {
    id: "drill-pots",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "cauldron", column: 4, row: 1 },
      { obstacle: "cauldron", column: 4, row: 3 },
    ],
  },
  // Somewhere to stand for whoever shoots
  {
    id: "drill-walls",
    legend: { d: more.d },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "wall", column: 3, row: 1 },
      { obstacle: "wall", column: 3, row: 2 },
      { obstacle: "wall", column: 3, row: 3 },
    ],
  },
  // A row of kegs, from the learner to the enemies
  {
    id: "drill-fuse",
    legend: { g: legend.g },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [
      { obstacle: "barrel", column: 4, row: 2 },
      { obstacle: "barrel", column: 5, row: 2 },
      { obstacle: "barrel", column: 6, row: 2 },
    ],
  },
  // One way across
  {
    id: "drill-bridge",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 x0 f0 f0 f0 f0",
      "f0 f0 f0 f0 x0 x0 f0 f0 f0 f0",
    ],
  },
  // Room for a run-up
  {
    id: "drill-boulders",
    legend: { d: more.d },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
    obstacles: [
      { obstacle: "boulder", column: 2, row: 1 },
      { obstacle: "boulder", column: 2, row: 2 },
      { obstacle: "boulder", column: 2, row: 3 },
    ],
  },
  {
    id: "drill-red-runes",
    legend: { g: legend.g, m: runes.m },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 m0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 m0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
  },
  // Within reach of those who shoot, so that nobody stands there without the rune
  {
    id: "drill-gold-runes",
    legend: { g: legend.g, v: runes.v },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 v0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 v0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 v0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
  },
  {
    id: "drill-craters",
    legend: { d: more.d, c: runes.c },
    rows: [
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
      "d0 d0 c0 c0 d0 d0 d0 d0 d0 d0",
      "d0 d0 c0 c0 d0 d0 d0 d0 d0 d0",
      "d0 d0 c0 c0 d0 d0 d0 d0 d0 d0",
      "d0 d0 d0 d0 d0 d0 d0 d0 d0 d0",
    ],
  },
  // Whoever comes has to cross it
  {
    id: "drill-red-sand",
    legend: red,
    rows: [
      "d0 d0 d0 d0 e0 e0 d0 d0 d0 d0",
      "d0 d0 d0 d0 e0 e0 e0 d0 d0 d0",
      "d0 d0 d0 e0 e0 e0 d0 d0 d0 d0",
      "d0 d0 d0 d0 e0 e0 e0 d0 d0 d0",
      "d0 d0 d0 d0 e0 e0 d0 d0 d0 d0",
    ],
  },
  // Room for three around the tree, and nobody behind it
  {
    id: "drill-orchard",
    legend: { g: legend.g },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [{ obstacle: "heal-tree", column: 2, row: 2 }],
  },
  // The enemies wade through the pond, and the jar rolls right into it
  {
    id: "drill-pond",
    legend: pond,
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 a0 a0 g0 g0 g0",
      "g0 g0 g0 g0 a0 a0 a0 g0 g0 g0",
      "g0 g0 g0 g0 g0 a0 a0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
    obstacles: [{ obstacle: "storm-jar", column: 3, row: 2 }],
  },
  // Too far from the hole for a push alone, but not across ice
  {
    id: "drill-frost",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 x0 x0 f0",
      "f0 f0 f0 f0 f0 f0 x0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "frost-pot", column: 4, row: 1 },
      { obstacle: "frost-pot", column: 4, row: 3 },
    ],
  },
  // The same towards a row of posts
  {
    id: "drill-icicles",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "frost-pot", column: 4, row: 2 },
      { obstacle: "thorn-post", column: 6, row: 1 },
      { obstacle: "thorn-post", column: 6, row: 2 },
      { obstacle: "thorn-post", column: 6, row: 3 },
    ],
  },
  // A stone on this side of a chasm, and shooters on the other
  {
    id: "drill-lodestone",
    legend: { h: legend.h, x: legend.x },
    rows: [
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 x0 x0 h0 h0 h0",
      "h0 h0 h0 h0 h0 x0 h0 h0 h0",
      "h0 h0 h0 h0 x0 x0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
    ],
    obstacles: [{ obstacle: "lodestone", column: 4, row: 2 }],
  },
  // A stone, and right beside it what goes off
  {
    id: "drill-heap",
    legend: { h: legend.h },
    rows: [
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
      "h0 h0 h0 h0 h0 h0 h0 h0 h0",
    ],
    obstacles: [
      { obstacle: "lodestone", column: 4, row: 2 },
      { obstacle: "barrel", column: 5, row: 1 },
      { obstacle: "barrel", column: 5, row: 3 },
    ],
  },
  // What only one faction can do. Room to gather courage on
  {
    id: "drill-parade",
    legend: { g: legend.g, h: legend.h },
    rows: [
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 h1 g0 h1 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 h1 g0 h1 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0",
    ],
  },
  // Shooters behind a gorge, and a guard in front of it: fire here and fire there
  {
    id: "drill-hellgate",
    legend: { f: legend.f, x: legend.x },
    rows: [
      "f0 f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0 f0",
      "f0 f0 f0 f0 f0 x0 f0 f0 f0",
    ],
    obstacles: [
      { obstacle: "crates", column: 3, row: 2 },
      { obstacle: "crates", column: 7, row: 1 },
      { obstacle: "crates", column: 7, row: 3 },
    ],
  },
  // Two ways around a hill, and those who are in the way in front of it
  {
    id: "drill-escort",
    legend: { g: legend.g, h: legend.h, t: latest.t },
    rows: [
      "g0 g0 g0 g0 g0 t0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 h1 h2 h1 g0 g0 g0 g0",
      "g0 g0 g0 g0 h1 h2 h1 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 g0 g0 g0 g0 g0 g0",
      "g0 g0 g0 g0 g0 t0 g0 g0 g0 g0 g0",
    ],
  },
  // One gap in a wall, just wide enough for two
  {
    id: "drill-pass",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [0, 1, 4, 5].map((row) => ({ obstacle: "rocks", column: 4, row })),
  },
  // Colours behind the middle, with a hill on one side and a thicket on the other
  {
    id: "drill-colours",
    legend: { e: red.d, h: legend.h, t: latest.t },
    rows: [
      "e0 e0 e0 e0 e0 h1 h1 e0 e0 e0 e0 e0",
      "e0 e0 e0 e0 e0 h1 h1 e0 e0 e0 e0 e0",
      "e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0",
      "e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0 e0",
      "e0 e0 e0 e0 e0 t0 t0 e0 e0 e0 e0 e0",
      "e0 e0 e0 e0 e0 t0 e0 e0 e0 e0 e0 e0",
    ],
    obstacles: [{ obstacle: "clan-colours", column: 8, row: 3 }],
  },
  // A gate in a wall, and a keg whose way to it is not free
  {
    id: "drill-gate",
    legend: { f: legend.f },
    rows: [
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
      "f0 f0 f0 f0 f0 f0 f0 f0 f0 f0",
    ],
    obstacles: [
      ...[0, 1, 3, 4].map((row) => ({ obstacle: "wall", column: 6, row })),
      { obstacle: "oak-gate", column: 6, row: 2 },
      { obstacle: "barrel", column: 1, row: 1 },
    ],
  },
] satisfies MapDef[];

const at = (unit: string, column: number, row: number) => ({ unit, column, row });

export const lessons = [
  {
    ...{ id: "first-steps", map: "first-yard" },
    guide: [
      { id: "welcome" },
      { id: "move", until: "moveSquad" },
      { id: "barrel", until: "hitObstacle", at: [{ column: 6, row: 2 }] },
      { id: "strike", until: "attack" },
      { id: "ask" },
      {
        ...{ id: "push", until: "useAbility" },
        at: [
          { column: 4, row: 1 },
          { column: 4, row: 3 },
        ],
      },
      { id: "help" },
      { id: "win" },
    ],
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 1, 2), at("humans.swordsman", 2, 1), at("humans.guard", 2, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 6, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 6, 3)],
    },
  },
  {
    ...{ id: "keg-ahead", map: "drill-yard", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 3, 2), at("humans.crossbow", 1, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.thrower", 6, 2), at("orcs.thrower", 5, 1), at("orcs.brawler", 5, 3)],
    },
  },
  {
    ...{ id: "ledge", map: "drill-ledge", practice: true },
    attacker: {
      faction: "necromancers",
      squads: [at("necromancers.boneguard", 2, 2), at("necromancers.boneguard", 2, 3)],
    },
    defender: {
      faction: "demons",
      squads: [at("demons.fiend", 6, 2), at("demons.fiend", 6, 3)],
    },
  },
  {
    ...{ id: "slide", map: "drill-ice", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.witch", 1, 2), at("darkelves.witch", 1, 3), at("darkelves.blade", 2, 4)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.golem", 5, 2), at("dwarves.shieldbearer", 5, 3)],
    },
  },
  {
    ...{ id: "right-moment", map: "drill-lever", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.lancer", 2, 2), at("humans.crossbow", 1, 1), at("humans.guard", 2, 3)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 5, 1),
        at("necromancers.skeleton", 5, 2),
        at("necromancers.skeleton", 5, 3),
        at("necromancers.archer", 7, 2),
      ],
    },
  },
  {
    ...{ id: "hill", map: "drill-hill", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.marksman", 1, 1), at("dwarves.marksman", 1, 3), at("dwarves.axeman", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 8, 1), at("orcs.brawler", 8, 2), at("orcs.brawler", 8, 3)],
    },
  },
  {
    ...{ id: "hook", map: "drill-hook", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.hookman", 2, 1), at("dwarves.hookman", 2, 3), at("dwarves.axeman", 2, 2)],
    },
    defender: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 6, 1), at("darkelves.archer", 6, 2)],
    },
  },
  {
    ...{ id: "pinned", map: "drill-posts", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 2), at("humans.guard", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 6, 2),
        at("necromancers.skeleton", 6, 3),
        at("necromancers.reaper", 7, 2),
      ],
    },
  },
  {
    ...{ id: "swept-away", map: "drill-river", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.witch", 1, 2), at("darkelves.witch", 1, 3), at("darkelves.warden", 2, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 6, 2), at("orcs.brawler", 6, 3), at("orcs.troll", 7, 3)],
    },
  },
  {
    ...{ id: "shortcut", map: "drill-gates", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.axeman", 1, 1), at("dwarves.axeman", 1, 2), at("dwarves.axeman", 1, 3)],
    },
    defender: {
      faction: "demons",
      squads: [at("demons.warlock", 6, 1), at("demons.warlock", 6, 3)],
    },
  },
  {
    ...{ id: "crowned", map: "drill-throne", practice: true, captains: { shield: 6 } },
    attacker: {
      faction: "darkelves",
      squads: [
        at("darkelves.assassin", 1, 2),
        at("darkelves.knifer", 1, 1),
        at("darkelves.knifer", 1, 4),
        at("darkelves.archer", 0, 3),
      ],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 6, 1),
        at("necromancers.skeleton", 6, 2),
        at("necromancers.skeleton", 6, 3),
        at("necromancers.reaper", 8, 2),
      ],
    },
  },
  {
    ...{ id: "windblown", map: "drill-ridge", practice: true, wind: { every: 2, force: 2, blows: [1] } },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 2), at("humans.guard", 1, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.axeman", 6, 2), at("dwarves.axeman", 6, 3), at("dwarves.golem", 6, 1)],
    },
  },
  {
    ...{ id: "in-time", map: "drill-clock", practice: true },
    rhythm: { every: 2, swap: ["grate", "spikes"] },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.boneguard", 2, 2),
        at("necromancers.boneguard", 2, 3),
        at("necromancers.archer", 1, 2),
      ],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.swordsman", 6, 1), at("humans.swordsman", 6, 3), at("humans.champion", 7, 2)],
    },
  },
  {
    ...{ id: "jailbreak", map: "drill-cage", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 1, 1), at("orcs.thrower", 0, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        { ...at("dwarves.axeman", 7, 1), health: 26 },
        { ...at("dwarves.axeman", 7, 3), health: 26 },
        { ...at("dwarves.marksman", 8, 2), health: 18 },
      ],
    },
  },
  {
    ...{ id: "tinder", map: "drill-fence", practice: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.spitter", 1, 1), at("demons.spitter", 1, 4), at("demons.imp", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 6, 1), at("humans.crossbow", 6, 2), at("humans.priest", 6, 3)],
    },
  },
  {
    ...{ id: "broadside", map: "drill-range", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.blade", 1, 2), at("darkelves.archer", 1, 3), at("darkelves.warden", 2, 1)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 5, 2), at("orcs.thrower", 6, 2), at("orcs.brawler", 7, 2)],
    },
  },
  {
    ...{ id: "hedge-fire", map: "drill-thorns", practice: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.spitter", 1, 2), at("demons.spitter", 1, 3), at("demons.imp", 2, 1)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 6, 1),
        at("necromancers.skeleton", 6, 2),
        at("necromancers.skeleton", 6, 3),
      ],
    },
  },
  {
    ...{ id: "murk", map: "drill-murk", practice: true, mist: { every: 2, sight: 2 } },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 0, 1), at("orcs.brawler", 0, 2), at("orcs.brawler", 0, 4)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 9, 1), at("humans.crossbow", 9, 4), at("humans.guard", 8, 2)],
    },
  },
  {
    ...{ id: "old-boards", map: "drill-boards", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.thrower", 1, 1), at("orcs.basher", 2, 2), at("orcs.thrower", 1, 3)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 6, 1),
        at("necromancers.skeleton", 6, 2),
        at("necromancers.skeleton", 6, 3),
        at("necromancers.reaper", 7, 2),
      ],
    },
  },
  {
    ...{ id: "resound", map: "drill-gong", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.lancer", 2, 2), at("humans.crossbow", 1, 1)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "under-banner", map: "drill-banner", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.guard", 3, 2),
        at("humans.crossbow", 2, 1),
        at("humans.crossbow", 2, 3),
        at("humans.crossbow", 1, 4),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 4),
        at("orcs.brawler", 8, 3),
      ],
    },
  },
  {
    ...{ id: "wellspring", map: "drill-spring", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        { ...at("humans.champion", 3, 1), health: 16 },
        { ...at("humans.swordsman", 3, 2), health: 14 },
        { ...at("humans.swordsman", 3, 3), health: 14 },
      ],
    },
    defender: {
      faction: "necromancers",
      squads: [
        { ...at("necromancers.skeleton", 8, 1), health: 28 },
        { ...at("necromancers.skeleton", 8, 2), health: 28 },
        { ...at("necromancers.skeleton", 8, 3), health: 28 },
      ],
    },
  },
  {
    ...{ id: "webbed", map: "drill-webs", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 2, 1), at("humans.crossbow", 2, 3), at("humans.guard", 3, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 3),
        at("orcs.brawler", 8, 2),
      ],
    },
  },
  {
    ...{ id: "boil-over", map: "drill-pots", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3), at("humans.guard", 2, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 6, 1),
        at("dwarves.shieldbearer", 6, 3),
        at("dwarves.shieldbearer", 7, 2),
      ],
    },
  },
  {
    ...{ id: "undercover", map: "drill-walls", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.marksman", 1, 1), at("dwarves.marksman", 1, 3), at("dwarves.marksman", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 8, 1), at("humans.crossbow", 8, 2), at("humans.crossbow", 8, 3)],
    },
  },
  {
    ...{ id: "dominoes", map: "drill-fuse", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 1, 2), at("darkelves.archer", 1, 1)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 7, 1),
        at("necromancers.skeleton", 7, 2),
        at("necromancers.skeleton", 6, 3),
      ],
    },
  },
  {
    ...{ id: "bottleneck", map: "drill-bridge", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 2), at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 3),
        at("orcs.brawler", 8, 2),
      ],
    },
  },
  {
    ...{ id: "masterstroke", map: "drill-yard", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.striker", 1, 2), at("humans.herald", 0, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.troll.3", 7, 2), at("orcs.brawler.2", 7, 4), at("orcs.brawler.2", 7, 1)],
    },
  },
  {
    ...{ id: "unscathed", map: "drill-ledge", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.bulwark", 2, 2), at("humans.crossbow.2", 1, 1), at("humans.crossbow.2", 1, 4)],
    },
    defender: {
      faction: "demons",
      squads: [at("demons.imp", 7, 3), at("demons.striker", 7, 2)],
    },
  },
  {
    ...{ id: "peeling", map: "drill-yard", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.striker", 1, 2), at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 4)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.bulwark", 7, 2), at("orcs.brawler", 7, 4)],
    },
  },
  {
    ...{ id: "run-up", map: "drill-boulders", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 1, 1), at("humans.swordsman", 1, 3), at("humans.crossbow", 0, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "red-rune", map: "drill-red-runes", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.champion", 1, 1), at("humans.champion", 1, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [
        { ...at("orcs.troll", 7, 2), health: 48 },
        { ...at("orcs.brawler", 7, 1), health: 32 },
      ],
    },
  },
  {
    ...{ id: "golden-rune", map: "drill-gold-runes", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 1, 1), at("orcs.brawler", 1, 2), at("orcs.brawler", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.archmage", 8, 1), at("humans.priest", 8, 2), at("humans.archmage", 8, 3)],
    },
  },
  {
    ...{ id: "dug-in", map: "drill-craters", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 2), at("humans.crossbow", 1, 3)],
    },
    defender: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 8, 1), at("darkelves.archer", 8, 2), at("darkelves.archer", 8, 3)],
    },
  },
  {
    ...{ id: "red-ground", map: "drill-red-sand", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3), at("humans.guard", 2, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "in-the-shade", map: "drill-orchard", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 2, 1),
        at("dwarves.shieldbearer", 2, 3),
        at("dwarves.marksman", 1, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "wet-feet", map: "drill-pond", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 2, 2), at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "take-aim", map: "drill-yard", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman.2", 2, 2),
        at("humans.guard.2", 2, 3),
        at("humans.crossbow.2", 0, 1),
        at("humans.crossbow.2", 0, 4),
      ],
    },
    defender: { faction: "orcs", squads: [at("orcs.warlord", 7, 2)] },
  },
  {
    ...{ id: "ice-slide", map: "drill-frost", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 1), at("humans.guard", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.golem", 7, 1), at("dwarves.golem", 7, 3)],
    },
  },
  {
    ...{ id: "icicles", map: "drill-icicles", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 1), at("humans.guard", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.basher", 8, 1), at("orcs.basher", 8, 3), at("orcs.brawler", 8, 2)],
    },
  },
  {
    ...{ id: "come-here", map: "drill-lodestone", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 1, 1), at("orcs.brawler", 1, 2), at("orcs.brawler", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.archmage", 7, 1), at("humans.archmage", 7, 2), at("humans.archmage", 7, 3)],
    },
  },
  {
    ...{ id: "one-heap", map: "drill-heap", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.crossbow", 1, 1),
        at("humans.crossbow", 1, 3),
        at("humans.guard", 2, 2),
        at("humans.swordsman", 2, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 3),
        { ...at("orcs.brawler", 8, 2), health: 33 },
        { ...at("orcs.brawler", 8, 3), health: 33 },
      ],
    },
  },
  // What only one faction can do
  {
    ...{ id: "take-heart", map: "drill-parade", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.guard", 2, 1), at("humans.swordsman", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "necromancers",
      squads: [
        at("necromancers.skeleton", 7, 1),
        at("necromancers.skeleton", 7, 3),
        at("necromancers.boneguard", 7, 2),
      ],
    },
  },
  {
    ...{ id: "fire-and-ice", map: "drill-parade", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.archmage.2", 1, 2), at("humans.swordsman", 2, 1), at("humans.swordsman", 2, 3)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 7, 1),
        at("dwarves.shieldbearer", 7, 3),
        at("dwarves.axeman", 7, 2),
      ],
    },
  },
  {
    ...{ id: "up-again", map: "drill-parade", practice: true },
    attacker: {
      faction: "necromancers",
      squads: [
        at("necromancers.caller", 1, 1),
        at("necromancers.caller", 1, 3),
        at("necromancers.boneguard", 2, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "lights-out", map: "drill-parade", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.witch.2", 1, 2), at("darkelves.assassin", 1, 1), at("darkelves.assassin", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [
        at("humans.crossbow", 7, 1),
        at("humans.crossbow", 7, 2),
        at("humans.crossbow", 7, 3),
        at("humans.archmage", 8, 2),
      ],
    },
  },
  {
    ...{ id: "run-away", map: "drill-hook", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.shaman.2", 2, 1), at("orcs.shaman.2", 2, 3), at("orcs.brawler", 3, 2)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.axeman", 7, 1), at("dwarves.axeman", 7, 2), at("dwarves.axeman", 7, 3)],
    },
  },
  {
    ...{ id: "through-the-fire", map: "drill-hellgate", practice: true },
    attacker: {
      faction: "demons",
      squads: [at("demons.fiend", 1, 1), at("demons.fiend", 1, 3), at("demons.spitter", 2, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.guard", 4, 2), at("humans.crossbow", 7, 0), at("humans.crossbow", 7, 4)],
    },
  },
  {
    ...{ id: "turn-of-the-tide", map: "drill-tide", practice: true },
    rhythm: { every: 2, swap: ["stream-up", "stream-down"] },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 2, 2), at("orcs.basher", 2, 4), at("orcs.thrower", 1, 3)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.swordsman", 6, 2), at("humans.swordsman", 6, 4), at("humans.guard", 7, 3)],
    },
  },
  {
    ...{ id: "bounce-back", map: "drill-caps", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 3, 1), at("orcs.basher", 3, 3), at("orcs.thrower", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.swordsman", 7, 1), at("humans.swordsman", 7, 3), at("humans.guard", 7, 2)],
    },
  },
  {
    ...{ id: "domino", map: "drill-columns", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 1, 1), at("humans.swordsman", 1, 3), at("humans.crossbow", 0, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 6, 1),
        at("orcs.brawler", 6, 3),
        at("orcs.brawler", 8, 1),
        at("orcs.brawler", 8, 3),
      ],
    },
  },
  {
    ...{ id: "oil-and-fire", map: "drill-oil", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3), at("humans.guard", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 6, 1),
        at("orcs.brawler", 6, 2),
        at("orcs.brawler", 6, 3),
        at("orcs.brawler", 7, 2),
      ],
    },
  },
  {
    ...{ id: "full-steam", map: "drill-steam", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 2, 2), at("darkelves.assassin", 1, 1), at("darkelves.assassin", 1, 3)],
    },
    defender: {
      faction: "dwarves",
      squads: [at("dwarves.cannoneer", 8, 1), at("dwarves.cannoneer", 8, 2), at("dwarves.cannoneer", 8, 3)],
    },
  },
  {
    ...{ id: "round-we-go", map: "drill-wheels", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 2, 1), at("humans.swordsman", 2, 3), at("humans.guard", 3, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.troll", 5, 2), at("orcs.brawler", 6, 1), at("orcs.brawler", 6, 3)],
    },
  },
  {
    ...{ id: "when-the-dam-breaks", map: "drill-valley", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 1, 1),
        at("dwarves.axeman", 1, 2),
        at("dwarves.shieldbearer", 1, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 8, 0),
        at("orcs.brawler", 8, 1),
        at("orcs.brawler", 8, 2),
        at("orcs.brawler", 8, 3),
      ],
    },
  },
  {
    ...{ id: "all-aboard", map: "drill-track", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 2, 2),
        at("dwarves.axeman", 1, 1),
        at("dwarves.shieldbearer", 1, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 9, 1),
        at("orcs.brawler", 9, 2),
        at("orcs.brawler", 9, 3),
        at("orcs.brawler", 10, 1),
        at("orcs.brawler", 10, 3),
      ],
    },
  },
  {
    ...{ id: "up-you-go", map: "drill-planks", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 2, 1),
        at("humans.swordsman", 2, 3),
        at("humans.crossbow", 1, 1),
        at("humans.crossbow", 1, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 9, 1),
        at("orcs.brawler", 9, 3),
        at("orcs.brawler", 10, 1),
        { ...at("orcs.brawler", 10, 3), health: 20 },
        { ...at("orcs.brawler", 9, 2), health: 20 },
      ],
    },
  },
  {
    ...{ id: "busy-bees", map: "drill-hives", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 1, 1), at("darkelves.archer", 1, 2), at("darkelves.archer", 1, 3)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 9, 1),
        at("dwarves.shieldbearer", 9, 2),
        at("dwarves.shieldbearer", 9, 3),
        at("dwarves.shieldbearer", 10, 2),
      ],
    },
  },
  {
    ...{ id: "cut-loose", map: "drill-ropes", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 2, 3), at("humans.crossbow", 1, 1), at("humans.crossbow", 1, 3)],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 6, 1),
        at("orcs.brawler", 6, 2),
        at("orcs.brawler", 6, 3),
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 3),
      ],
    },
  },
  {
    ...{ id: "snowed-under", map: "drill-slope", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 1, 1),
        at("humans.swordsman", 1, 2),
        at("humans.swordsman", 1, 3),
        at("humans.crossbow", 0, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 8, 1),
        at("orcs.brawler", 8, 2),
        at("orcs.brawler", 8, 3),
        at("orcs.brawler", 9, 2),
      ],
    },
  },
  {
    ...{ id: "all-ashore", map: "drill-ferry", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 2, 1),
        at("humans.swordsman", 2, 2),
        at("humans.swordsman", 2, 3),
        at("humans.crossbow", 1, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 8, 1), at("orcs.brawler", 8, 2), at("orcs.brawler", 8, 3)],
    },
  },
  {
    ...{ id: "going-up", map: "drill-geyser", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.axeman", 2, 1),
        at("dwarves.axeman", 2, 2),
        at("dwarves.axeman", 2, 3),
        at("dwarves.axeman", 1, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "lend-a-hand", map: "drill-quicksand", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 1, 1),
        at("humans.swordsman", 1, 2),
        at("humans.swordsman", 1, 3),
        at("humans.crossbow", 0, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 8, 1), at("orcs.thrower", 9, 2), at("orcs.brawler", 8, 3)],
    },
  },
  {
    ...{ id: "safe-passage", map: "drill-escort", practice: true },
    task: { kind: "escort", side: "attacker", to: [1, 2, 3, 4].map((row) => ({ column: 10, row })) },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.guard", 4, 3),
        at("humans.swordsman", 4, 2),
        at("humans.swordsman", 4, 4),
        at("humans.crossbow", 2, 3),
        at("humans.priest", 1, 1),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 3),
        at("orcs.brawler", 7, 4),
        at("orcs.brawler", 7, 5),
        { ...at("orcs.brawler", 9, 5), health: 20 },
      ],
    },
  },
  {
    ...{ id: "not-one-step", map: "drill-pass", practice: true },
    task: { kind: "hold", side: "attacker", rounds: 5 },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 3, 2),
        at("dwarves.shieldbearer", 3, 3),
        at("dwarves.runesmith", 1, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 7, 1),
        at("orcs.brawler", 7, 2),
        at("orcs.brawler", 7, 3),
        at("orcs.brawler", 7, 4),
        at("orcs.brawler", 8, 2),
        at("orcs.brawler", 8, 3),
      ],
    },
  },
  {
    ...{ id: "knock-knock", map: "drill-gate", practice: true },
    task: { kind: "raze", side: "attacker", at: [{ column: 6, row: 2 }] },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.axeman", 1, 2),
        at("dwarves.axeman", 1, 3),
        at("dwarves.shieldbearer", 0, 2),
        at("dwarves.runesmith", 0, 3),
      ],
    },
    defender: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 4, 1),
        at("humans.guard", 5, 2),
        at("humans.swordsman", 4, 3),
        at("humans.crossbow", 7, 1),
        at("humans.crossbow", 7, 3),
        at("humans.champion", 7, 2),
      ],
    },
  },
  {
    ...{ id: "borrowed-colours", map: "drill-colours", practice: true },
    task: { kind: "fetch", side: "attacker", to: [1, 2, 3, 4].map((row) => ({ column: 0, row })) },
    attacker: {
      faction: "darkelves",
      squads: [
        at("darkelves.blade", 1, 3),
        at("darkelves.blade", 1, 2),
        at("darkelves.knifer", 1, 4),
        at("darkelves.archer", 0, 1),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 6, 3),
        at("orcs.brawler", 9, 2),
        at("orcs.brawler", 9, 4),
        at("orcs.basher", 10, 3),
      ],
    },
  },
  {
    ...{ id: "shed-some-light", map: "drill-lamp", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.archer", 2, 2), at("darkelves.archer", 2, 3), at("darkelves.archer", 1, 3)],
    },
    defender: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 8, 1),
        at("dwarves.axeman", 8, 2),
        at("dwarves.shieldbearer", 8, 3),
      ],
    },
  },
  {
    ...{ id: "no-smoke-without", map: "drill-smoke", practice: true },
    attacker: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 1, 1),
        at("orcs.brawler", 1, 2),
        at("orcs.brawler", 1, 3),
        at("orcs.basher", 0, 2),
      ],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 7, 1), at("humans.crossbow", 7, 2), at("humans.crossbow", 7, 3)],
    },
  },
  {
    ...{ id: "last-come-first", map: "drill-hours", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.shieldbearer", 1, 1),
        at("dwarves.axeman", 1, 2),
        at("dwarves.shieldbearer", 1, 3),
        at("dwarves.bombardier", 0, 2),
      ],
    },
    defender: {
      faction: "darkelves",
      squads: [
        at("darkelves.blade", 7, 1),
        at("darkelves.blade", 7, 2),
        at("darkelves.blade", 7, 3),
        at("darkelves.knifer", 8, 2),
      ],
    },
  },
  {
    ...{ id: "fair-trade", map: "drill-swap", practice: true },
    attacker: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 1, 1),
        at("orcs.brawler", 1, 2),
        at("orcs.brawler", 1, 3),
        at("orcs.basher", 0, 1),
        at("orcs.basher", 0, 3),
      ],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 7, 1), at("humans.crossbow", 7, 3)],
    },
  },
  {
    ...{ id: "hot-potato", map: "drill-bomb", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 1, 1),
        at("humans.swordsman", 1, 2),
        at("humans.crossbow", 0, 1),
        at("humans.crossbow", 0, 3),
        at("humans.swordsman", 1, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "pinpoint", map: "drill-doll", practice: true },
    attacker: {
      faction: "orcs",
      squads: [
        at("orcs.brawler", 1, 1),
        at("orcs.brawler", 1, 3),
        at("orcs.thrower", 0, 1),
        at("orcs.thrower", 0, 3),
      ],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 6, 1), at("humans.crossbow", 6, 3)],
    },
  },
  {
    ...{ id: "whose-side", map: "drill-totem", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.swordsman", 1, 1),
        at("humans.swordsman", 1, 3),
        at("humans.guard", 1, 2),
        at("humans.crossbow", 0, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 7, 1), at("orcs.brawler", 7, 2), at("orcs.brawler", 7, 3)],
    },
  },
  {
    ...{ id: "snowball-fight", map: "drill-snowball", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.axeman", 1, 1),
        at("dwarves.axeman", 1, 3),
        at("dwarves.marksman", 0, 1),
        at("dwarves.marksman", 0, 3),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.basher", 9, 1), at("orcs.basher", 9, 2), at("orcs.basher", 9, 3)],
    },
  },
  {
    ...{ id: "sleeping-dragon", map: "drill-dragon", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        at("humans.crossbow", 1, 0),
        at("humans.crossbow", 1, 2),
        at("humans.crossbow", 1, 4),
        at("humans.guard", 2, 1),
        at("humans.guard", 2, 3),
      ],
    },
    defender: {
      faction: "demons",
      squads: [
        at("demons.horned", 8, 1),
        at("demons.horned", 8, 2),
        at("demons.horned", 8, 3),
        at("demons.imp", 7, 1),
        at("demons.imp", 7, 3),
      ],
    },
  },
  {
    ...{ id: "cannonball", map: "drill-cannon", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [
        at("dwarves.axeman", 1, 1),
        at("dwarves.axeman", 1, 3),
        at("dwarves.axeman", 0, 2),
        at("dwarves.marksman", 0, 4),
      ],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 8, 1), at("humans.crossbow", 8, 3), at("humans.crossbow", 8, 2)],
    },
  },
  {
    ...{ id: "feeding-time", map: "drill-snapjaw", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.basher", 2, 1), at("orcs.basher", 2, 3), at("orcs.thrower", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.swordsman", 8, 1), at("humans.swordsman", 8, 3), at("humans.guard", 8, 2)],
    },
  },
  {
    ...{ id: "surprise", map: "drill-jack", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.axeman", 2, 1), at("dwarves.axeman", 2, 3), at("dwarves.marksman", 1, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 6, 1), at("humans.crossbow", 6, 3), at("humans.guard", 7, 2)],
    },
  },
  {
    ...{ id: "blame-the-goat", map: "drill-goat", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 2, 1), at("humans.swordsman", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 8, 1), at("orcs.brawler", 8, 3), at("orcs.basher", 8, 2)],
    },
  },
  {
    ...{ id: "let-them-eat-cake", map: "drill-cake", practice: true },
    attacker: {
      faction: "humans",
      squads: [at("humans.swordsman", 2, 1), at("humans.swordsman", 2, 3), at("humans.crossbow", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.berserker", 8, 1), at("orcs.berserker", 8, 3)],
    },
  },
  {
    ...{ id: "bath-day", map: "drill-tub", practice: true },
    attacker: {
      faction: "dwarves",
      squads: [at("dwarves.axeman", 2, 1), at("dwarves.axeman", 2, 3), at("dwarves.marksman", 1, 2)],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.hurler", 6, 1), at("orcs.hurler", 6, 3), at("orcs.brawler", 7, 2)],
    },
  },
  {
    ...{ id: "what-goes-around", map: "drill-boomerang", practice: true },
    attacker: {
      faction: "darkelves",
      squads: [at("darkelves.blade", 1, 1), at("darkelves.knifer", 1, 2), at("darkelves.blade", 1, 4)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 6, 1), at("humans.crossbow", 5, 3), at("humans.grenadier", 7, 3)],
    },
  },
  {
    ...{ id: "forty-winks", map: "drill-bed", practice: true },
    attacker: {
      faction: "humans",
      squads: [
        { ...at("humans.swordsman", 2, 1), health: 8 },
        { ...at("humans.guard", 2, 3), health: 10 },
        at("humans.guard", 4, 2),
      ],
    },
    defender: {
      faction: "orcs",
      squads: [at("orcs.brawler", 9, 1), at("orcs.brawler", 9, 3)],
    },
  },
  {
    ...{ id: "gone-fishing", map: "drill-rod", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 0, 1), at("orcs.brawler", 0, 3), at("orcs.hurler", 0, 2)],
    },
    defender: {
      faction: "humans",
      squads: [at("humans.crossbow", 6, 1), at("humans.crossbow", 6, 3), at("humans.crossbow", 7, 2)],
    },
  },
  {
    ...{ id: "hot-stuff", map: "drill-chilli", practice: true },
    attacker: {
      faction: "orcs",
      squads: [at("orcs.brawler", 1, 1), at("orcs.brawler", 1, 3), at("orcs.hurler", 0, 2)],
    },
    defender: { faction: "dwarves", squads: [at("dwarves.golem", 8, 1), at("dwarves.hammerer", 8, 3)] },
  },
] satisfies BattleDef[];
