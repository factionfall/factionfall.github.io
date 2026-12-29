import type { Theme } from "../../../../../src/story/types.ts";

// Neon on black: as far from a paper chart as possible
export const theme = {
  font: "ui-monospace, Menlo, Consolas, monospace",
  colours: {
    background: "#0b0d17",
    surface: "#171b2e",
    text: "#e8ecff",
    muted: "#98a0c4",
    accent: "#3df0c8",
    highlight: "#ff5fa8",
  },
  terrain: {
    deck: { fill: "#1f2540", line: "#3df0c8", texture: "plates" },
    rubble: { fill: "#3a3350", line: "#8f7bd6", texture: "stones" },
    bulkhead: { fill: "#05060b", line: "#56608a" },
    shaft: { fill: "#000000", line: "#ff5fa8" },
    wires: { fill: "#2a2440", line: "#f2e14b", texture: "barbs" },
    grease: { fill: "#5a5640", line: "#2f2c1e", shiny: true },
    lift: { fill: "#3d5a78", line: "#b8d4ee" },
    belt: { fill: "#4a4a52", line: "#f2c14e" },
    "return-belt": { fill: "#4a4a52", line: "#f2c14e" },
    weed: { fill: "#4f6b3a", line: "#c04a6a" },
    pad: { fill: "#1f4a3c", line: "#7dffb0" },
    coolant: { fill: "#1f4c4a", line: "#7dfff0" },
    frost: { fill: "#3a4c5c", line: "#d0f0ff" },
    gutter: { fill: "#4a4438", line: "#8a7c60" },
    slick: { fill: "#241c28", line: "#b088d0" },
    heap: { fill: "#8a8478", line: "#d0c8b8" },
    gangway: { fill: "#6a5a48", line: "#c8b088" },
    rocker: { fill: "#7a6a58", line: "#e0c090" },
    track: { fill: "#5a5650", line: "#c0b8a8" },
    charger: { fill: "#1f3a4c", line: "#7dd0ff" },
    dynamo: { fill: "#4c2a1f", line: "#ffb07d" },
    hatch: { fill: "#4a4a52", line: "#26262c" },
    loose: { fill: "#3a3a40", line: "#c0a040", texture: "cracks" },
  },
  factions: {
    amber: { colour: "#ffb020" },
    violet: { colour: "#b06bff" },
    strays: { colour: "#9aa3ad" },
  },
} satisfies Theme;
