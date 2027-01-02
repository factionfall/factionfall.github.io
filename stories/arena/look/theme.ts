import type { Theme } from "../../../src/story/types.ts";

// An island in the evening sky: cool and dark around it, warm light on it
export const theme = {
  font: "ui-rounded, 'Avenir Next', 'Segoe UI', system-ui, sans-serif",
  colours: {
    background: "#1b2436",
    surface: "#26324a",
    text: "#f6f1e4",
    muted: "#b4bfd4",
    accent: "#ffb54a",
    highlight: "#ffe14d",
  },
  terrain: {
    grass: {
      ...{ fill: "#7fa845", line: "#4a5f2a", texture: "reeds", surface: "blades", other: "#8fb84e" },
      ...{ grows: ["reeds", "flowers"], bloom: ["#fff6d8", "#ffd95c", "#f4a8c8"] },
    },
    mud: {
      fill: "#8a7350",
      line: "#4d3d28",
      surface: "crust",
      other: "#6b5638",
      grows: ["tufts", "pebbles"],
    },
    flagstone: {
      ...{ fill: "#a7a9b0", line: "#5b5f6c", surface: "slabs", other: "#94a091" },
      grows: ["pebbles"],
    },
    rubble: { fill: "#8d8a88", line: "#4c4a4c", texture: "stones", surface: "cobbles", other: "#7a7068" },
    ash: {
      ...{ fill: "#6f6469", line: "#38303a", texture: "stones", surface: "crust", other: "#5c5560" },
      grows: ["pebbles"],
    },
    cinders: { fill: "#5a4548", line: "#2d2025", surface: "cobbles", other: "#7a4a3a", grows: ["stones"] },
    sand: { fill: "#d8b878", line: "#8b6a3e", surface: "drifted", other: "#c9a062", grows: ["pebbles"] },
    // Wet and dark, so that nobody takes it for the sand around it
    quicksand: {
      fill: "#6b4f2c",
      line: "#e8c88c",
      texture: "ripples",
      surface: "soft",
      other: "#8a6a3c",
      shiny: true,
    },
    "red-sand": {
      fill: "#a9432f",
      line: "#ffb089",
      surface: "drifted",
      other: "#c25a3a",
      grows: ["pebbles"],
    },
    dunes: {
      ...{ fill: "#c59c5c", line: "#7c5a32", texture: "reeds", surface: "drifted", other: "#d8b47a" },
      grows: ["mounds", "tufts"],
    },
    spikes: { fill: "#5b4a42", line: "#d3d8de", texture: "barbs", surface: "crust" },
    grate: { fill: "#7d726b", line: "#33302f", texture: "plates", surface: "mesh" },
    snow: { fill: "#dfe8f2", line: "#8fa4bd", surface: "soft", other: "#c6d6ea" },
    drifts: { fill: "#c3d2e4", line: "#7d93b0", texture: "stones", surface: "soft", grows: ["mounds"] },
    ice: { fill: "#7fc4ea", line: "#3f7fb0", shiny: true, surface: "floes", other: "#a4dcf4" },
    soap: { fill: "#bfe4f4", line: "#ffffff", texture: "ripples", shiny: true, other: "#e6f6ff" },
    oil: { fill: "#2c2434", line: "#a98ad0", shiny: true, other: "#40324e" },
    shallows: { fill: "#3a8fb8", line: "#dff6ff", texture: "ripples", shiny: true, other: "#4fa8cc" },
    spring: { fill: "#3fc7b4", line: "#d8fff2", texture: "ripples", shiny: true },
    moss: {
      ...{ fill: "#6f9a52", line: "#3f5c30", surface: "clumps", other: "#8a9a4a" },
      ...{ grows: ["tufts", "flowers"], bloom: ["#f2f6ff", "#c8b4f4"] },
    },
    "rune-shield": {
      ...{ fill: "#4f74b8", line: "#cfe4ff", shiny: true, surface: "slabs", other: "#5f8fe0" },
      ...{ grows: ["crystals"], bloom: ["#7fc0ff", "#4f9cff"] },
    },
    "rune-might": {
      ...{ fill: "#a8444c", line: "#ffd4cc", shiny: true, surface: "slabs", other: "#d8584a" },
      ...{ grows: ["crystals"], bloom: ["#ff6a4a", "#ff3c3c"] },
    },
    "rune-ward": {
      ...{ fill: "#e0b020", line: "#fff6d0", shiny: true, surface: "slabs", other: "#ffd850" },
      ...{ grows: ["crystals"], bloom: ["#fff05a", "#ffe63c"] },
    },
    "dead-rune": { fill: "#77747c", line: "#4a4850", surface: "slabs", other: "#65626c", grows: ["pebbles"] },
    heath: {
      ...{ fill: "#b7a552", line: "#6d5a34", texture: "reeds", surface: "clumps", other: "#a07a5c" },
      ...{ grows: ["tufts", "flowers", "pebbles"], bloom: ["#c878c8", "#e0a0dc", "#a868b8"] },
    },
    thicket: { fill: "#4f7d3c", line: "#2b4a22", texture: "branches", surface: "blades", grows: ["bushes"] },
    brambles: {
      ...{ fill: "#6b3a4c", line: "#2e1622", texture: "branches", surface: "blades", other: "#54402e" },
      grows: ["branches", "bushes"],
    },
    planks: { fill: "#a9793f", line: "#54371c", texture: "plates", surface: "boards" },
    splinters: { fill: "#6e4a2a", line: "#e2b878", texture: "branches", surface: "boards" },
    "moon-gate": { fill: "#5a3fd0", line: "#e6dcff", texture: "ripples", shiny: true },
    "sun-gate": { fill: "#e08a1e", line: "#fff2c4", texture: "ripples", shiny: true },
    "stream-east": { fill: "#2f7fae", line: "#e2f6ff", texture: "ripples", shiny: true },
    "stream-west": { fill: "#2f7fae", line: "#e2f6ff", texture: "ripples", shiny: true },
    "cart-rails": {
      fill: "#7d7468",
      line: "#3c3630",
      texture: "stones",
      surface: "drifted",
      other: "#6a6056",
    },
    "swing-board": { fill: "#b89a68", line: "#e04848", surface: "drifted", other: "#a08656" },
    // Bluer than the snow around it, and nothing on it: the arrows have to be seen, which say where it will go
    "snowfield-down": { fill: "#b8d0f4", line: "#d8383a", surface: "soft", other: "#98b8ec" },
    "snowfield-up": { fill: "#b8d0f4", line: "#d8383a", surface: "soft", other: "#98b8ec" },
    "rope-bridge": { fill: "#9a6c3c", line: "#5a3a1e", other: "#83582e" },
    "bed-up": {
      fill: "#a08a68",
      line: "#e8f4ff",
      texture: "stones",
      surface: "drifted",
      other: "#8a7656",
      grows: ["pebbles"],
    },
    "bed-down": {
      fill: "#a08a68",
      line: "#e8f4ff",
      texture: "stones",
      surface: "drifted",
      other: "#8a7656",
      grows: ["pebbles"],
    },
    "stream-up": { fill: "#2f7fae", line: "#e2f6ff", texture: "ripples", shiny: true },
    "stream-down": { fill: "#2f7fae", line: "#e2f6ff", texture: "ripples", shiny: true },
    crater: { fill: "#4d4146", line: "#ff9a4a", texture: "stones", surface: "cobbles" },
    lava: { fill: "#ff6a24", line: "#ffc04a", texture: "cracks", surface: "embers" },
    webs: { fill: "#6d6480", line: "#e4dcf2", texture: "branches" },
    graves: { fill: "#4f6b5c", line: "#a9d8c4", texture: "stones", surface: "clumps" },
    abyss: { fill: "#0c111c", line: "#05070c" },
    "deep-water": { fill: "#16466e", line: "#5aa6d0", texture: "ripples", shiny: true },
    "geyser-east": { fill: "#8fb8b4", line: "#f4ffff", texture: "stones", other: "#d8c8a8" },
    "geyser-west": { fill: "#8fb8b4", line: "#f4ffff", texture: "stones", other: "#d8c8a8" },
    // Everybody has to see which ones are next
    "geyser-east-hot": { fill: "#e88a4a", line: "#c81e1e", texture: "cracks", other: "#f4d8a0" },
    "geyser-west-hot": { fill: "#e88a4a", line: "#c81e1e", texture: "cracks", other: "#f4d8a0" },
    "raft-east": { fill: "#b07c44", line: "#fff4c8", other: "#96683a" },
    "raft-west": { fill: "#b07c44", line: "#fff4c8", other: "#96683a" },
  },
  resources: {
    // A log with its rings, and a lump with edges
    timber: {
      colour: "#e0a05c",
      path: "M7 5h10a5 7 0 0 1 0 14H7A5 7 0 0 1 7 5zm0 2.5a2.7 4.5 0 0 0 0 9 2.7 4.5 0 0 0 0-9zm0 2.5a1.2 2 0 0 1 0 4 1.2 2 0 0 1 0-4z",
    },
    ore: {
      colour: "#a9c4e6",
      path: "M8 4l8-1 5 7-2 9-9 2-7-6 1-7zm1.5 2.5L7 10l4 1.5 4-5zM12.5 13l-1 5.5 5.5-1.500 1.500-6z",
    },
  },
  factions: {
    humans: {
      colour: "#5c9bf0",
      away: "#e8463c",
      crest: "M-8 4.5L-9.5-5.5l5 4L0-8l4.5 6.5 5-4L8 4.5zM-8 6H8v2.6H-8z",
    },
    orcs: {
      colour: "#7cc04a",
      away: "#d850a8",
      crest:
        "M-8-8C-10 0-7 5-2.5 6.5-4 3.5-4.2 1.5-3.6-.5H3.6C4.2 1.5 4 3.5 2.5 6.5 7 5 10 0 8-8 6.8-5 5-3.6 3-3.6H-3C-5-3.6-6.8-5-8-8zM-2 1.5H2L0 8.5z",
    },
    darkelves: {
      colour: "#b983f2",
      away: "#f0c838",
      crest: "M2.5-9A9 9 0 1 0 8 4.5 7.6 7.6 0 0 1 2.5-9zM6.5-8L8 -3.5 6.5 1 5-3.5z",
    },
    demons: {
      colour: "#ff6a4f",
      away: "#4cb4f0",
      crest:
        "M-9-9C-10.5-2-6-.5-4.5 0-5.5 7-1.5 8 0 9 1.5 8 5.5 7 4.5 0 6-.5 10.5-2 9-9 7.5-5 4.5-5 2.5-4.8L0-7.5-2.5-4.8C-4.5-5-7.5-5-9-9zM-3 1L-.6 2.2-2.4 3.6zM3 1L.6 2.2 2.4 3.6z",
    },
    dwarves: { colour: "#f0a93c", away: "#4c78e8", crest: "M-8.5-8H5.5L9-4.5 5.5-1H2V9H-2V-1H-8.5z" },
    necromancers: {
      colour: "#48cdb6",
      away: "#f07038",
      crest:
        "M0-9A8 7.8 0 0 1 8-1.2C8 2 7 3.6 5 4.4V8H2.4V5.8H.9V8H-.9V5.8H-2.4V8H-5V4.4C-7 3.6-8 2-8-1.2A8 7.8 0 0 1 0-9zM-3.4-3A2.2 2.2 0 1 0-3.4 1.4 2.2 2.2 0 0 0-3.4-3zM3.4-3A2.2 2.2 0 1 0 3.4 1.4 2.2 2.2 0 0 0 3.4-3z",
    },
    outcasts: { colour: "#eadfc8", crest: "M0-9L2.2-2.2 9 0 2.2 2.2 0 9-2.2 2.2-9 0-2.2-2.2z" },
    "kings-men": { colour: "#8b95ad", like: "humans" },
    robbers: {
      colour: "#c08a5c",
      crest:
        "M-9-3.5Q0-7 9-3.5 9 4 4.5 4 1.5 4 0 1-1.5 4-4.5 4-9 4-9-3.5zM-6-.8Q-4-2.4-2-.4-4 1.6-6-.8zM6-.8Q4-2.4 2-.4 4 1.6 6-.8z",
    },
  },
} satisfies Theme;
