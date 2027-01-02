// The light of each board: time of day, sky and what hangs in the air. Dark enough around the island for the texts, bright
// enough on it for the colours of the factions.
import type { PuffDef } from "../../../src/story/effect.ts";
import type { MoodDef } from "../../../src/story/model.ts";

const pollen: PuffDef = {
  ...{ many: 26, colours: ["#fff6c8", "#ffe9a0"], size: [0.16, 0.12], lasts: 9000, glows: true, thick: 60 },
  ...{ from: [0.9, 0.4], up: 3, turns: 0.05 },
};
const mist: PuffDef = {
  ...{ many: 9, colours: ["#dbe8f8", "#c4d6ee"], size: [5, 8], lasts: 16000, thick: 9 },
  ...{ from: [1, 0.2], up: 0.5, turns: 0.08 },
};
const flakes: PuffDef = {
  ...{ many: 40, colours: ["#ffffff", "#dcecff"], size: [0.14, 0.12], lasts: 9000, thick: 70 },
  ...{ from: [1, 5], up: -4, turns: 0.05 },
};
const embers: PuffDef = {
  ...{ many: 40, colours: ["#ffd080", "#ff7a2a", "#9a2408"], size: [0.2, 0.08], lasts: 5200, glows: true },
  ...{ from: [1, 0.1], up: 5.5, turns: 0.06 },
};
const sand: PuffDef = {
  ...{ many: 9, colours: ["#ecd3a0", "#d8b878"], size: [3, 5], lasts: 9000, thick: 10 },
  ...{ from: [1, 0.2], up: 0.6, turns: 0.12 },
};

const places = {
  // Before noon on a meadow
  yard: {
    ...{ background: "#1c2a40", haze: "#9cc4ff" },
    sun: { colour: "#fff2d6", from: [-14, 26, 12] },
    sky: { above: "#bcd6ff", side: "#f3e6cc", below: "#6b6a48" },
    air: [pollen],
  },
  // A cold morning in the mountains
  brink: {
    ...{ background: "#1d2c3c", haze: "#b4d8f4", rock: "#7c8390" },
    sun: { colour: "#ffe9dc", from: [18, 20, 14], strength: 92 },
    sky: { above: "#a8ccf4", side: "#dce8f6", below: "#4a5668", strength: 115 },
    air: [mist],
  },
  // Clear frost, the sun low over the ice
  lake: {
    ...{ background: "#16273c", haze: "#a8dcff", rock: "#6f8ba6" },
    sun: { colour: "#ffe6c8", from: [-20, 18, -10], strength: 84 },
    sky: { above: "#8fbcf2", side: "#d4e6fa", below: "#4c6482", strength: 105 },
    air: [flakes],
  },
  // After the rain, early in the day: the water is the brightest thing
  rapids: {
    ...{ background: "#14283a", haze: "#9ce0e8" },
    sun: { colour: "#fff0d0", from: [16, 22, 12], strength: 100 },
    sky: { above: "#a0d4f0", side: "#e8f0dc", below: "#45624e", strength: 108 },
    air: [{ ...mist, thick: 6 }],
  },
  // Low water in the last light
  tideway: {
    ...{ background: "#16263e", haze: "#f0c0a0", rock: "#8c7a64" },
    sun: { colour: "#ffd0a0", from: [20, 14, 6], strength: 104 },
    sky: { above: "#8cb0e0", side: "#f4ccb0", below: "#40584e", strength: 110 },
    air: [{ ...mist, thick: 4 }],
  },
  // Morning between old stones, and spores in the light
  ruins: {
    ...{ background: "#1f3a34", haze: "#ffe4b4" },
    sun: { colour: "#fff0cc", from: [-16, 22, 8], strength: 108 },
    sky: { above: "#a8d8e8", side: "#f4ecd0", below: "#4c6644", strength: 110 },
    air: [{ ...pollen, colours: ["#ffc0dc", "#fff0b8"] }],
  },
  // The sun is going down behind the walls
  ramparts: {
    ...{ background: "#2a2038", haze: "#ff9a78", rock: "#7d6a6c" },
    sun: { colour: "#ffc48a", from: [-22, 17, 8], strength: 108 },
    sky: { above: "#9a9ce0", side: "#ffb48a", below: "#57404a" },
    air: [{ ...pollen, colours: ["#ffd8a0", "#ffb070"] }],
  },
  // A windy afternoon, high above everything
  heights: {
    ...{ background: "#1a2c4a", haze: "#a8d0ff" },
    sun: { colour: "#fff0cc", from: [-18, 20, 14], strength: 104 },
    sky: { above: "#9cc4fa", side: "#f0e8d0", below: "#5c6440", strength: 108 },
    air: [{ ...mist, thick: 6 }, pollen],
  },
  // Dusk in the ruins of somebody who knew more than we do: the gates are the brightest things here
  portals: {
    ...{ background: "#1e1a38", haze: "#b49cff", rock: "#5e5488" },
    sun: { colour: "#ffd8c0", from: [-18, 20, -12], strength: 96 },
    sky: { above: "#8c8ce0", side: "#e8b0d0", below: "#40385c", strength: 114 },
    air: [{ ...mist, thick: 6, colours: ["#c4b4ff", "#9c8cd8"] }],
  },
  // Morning in the woods, light through the leaves
  springs: {
    ...{ background: "#142a2a", haze: "#a4f0c8" },
    sun: { colour: "#fff0c4", from: [16, 24, -10], strength: 98 },
    sky: { above: "#a8dcd8", side: "#e4f4c8", below: "#3f5a40", strength: 110 },
    air: [pollen, { ...mist, thick: 6, colours: ["#d4f4e4", "#b8e4d0"] }],
  },
  // An old mine below the mountain, lamps on one side and cold air from below
  walkways: {
    ...{ background: "#1c1a24", haze: "#7fb0c8", rock: "#5f5a64" },
    sun: { colour: "#ffd9a0", from: [16, 24, 12], strength: 100 },
    sky: { above: "#98a4c0", side: "#e8b888", below: "#3c4450", strength: 120 },
    air: [{ ...mist, thick: 6, colours: ["#a8c4d4", "#8098a8"] }],
  },
  // Full moon over deep gorges
  bridges: {
    ...{ background: "#141d36", haze: "#6f92e8", rock: "#5c6684" },
    sun: { colour: "#d4e2ff", from: [12, 26, 14], strength: 88 },
    sky: { above: "#7f9cf0", side: "#a8b8ea", below: "#38405e", strength: 125 },
    air: [{ ...mist, thick: 8, colours: ["#a8bcf0", "#8aa0dc"] }],
  },
  // Everything smoulders
  powder: {
    ...{ background: "#2a1a1e", haze: "#ff7a48", rock: "#5a4048" },
    sun: { colour: "#ffd2a8", from: [-12, 24, -8], strength: 105 },
    sky: { above: "#c89a94", side: "#ff9a68", below: "#7a3a28", strength: 120 },
    air: [embers],
  },
  // Night, and the light comes from what falls
  starfall: {
    ...{ background: "#141430", haze: "#8a7aff", rock: "#4c4468" },
    sun: { colour: "#d8d4ff", from: [14, 24, -10], strength: 100 },
    sky: { above: "#8a8ae0", side: "#ffa878", below: "#5a4068", strength: 122 },
    air: [embers],
  },
  // A hall of brass, warm light through dust
  clockwork: {
    ...{ background: "#2a2018", haze: "#ffc070", rock: "#8a6a42" },
    sun: { colour: "#ffdca0", from: [10, 26, 12], strength: 106 },
    sky: { above: "#c8b490", side: "#ffc888", below: "#5c4030", strength: 116 },
    air: [sand],
  },
  // A moor before sunrise
  moor: {
    ...{ background: "#1c2a2c", haze: "#b8d0cc" },
    sun: { colour: "#ffe4c4", from: [18, 18, 10], strength: 92 },
    sky: { above: "#9cbcc0", side: "#e8e0cc", below: "#46564a", strength: 114 },
    air: [{ ...mist, thick: 6 }],
  },
  // Nobody has cut anything here for a hundred years: green light, and something in the air
  garden: {
    ...{ background: "#1c2a24", haze: "#c8e8a0" },
    sun: { colour: "#fff0c0", from: [-14, 22, 12], strength: 102 },
    sky: { above: "#a0ccc0", side: "#e8e8b0", below: "#4a5a3c", strength: 114 },
    air: [pollen],
  },
  // A yard full of timber and iron on a clear morning
  arsenal: {
    ...{ background: "#2a2a34", haze: "#f0d8b0" },
    sun: { colour: "#fff0d0", from: [14, 24, 12], strength: 106 },
    sky: { above: "#a8c0e4", side: "#f4dcb8", below: "#64584c", strength: 112 },
    air: [pollen],
  },
  // High in the mountains, before the sun is up: red wood, bronze and thin air
  temple: {
    ...{ background: "#2c2236", haze: "#ffc4a8", rock: "#7a5a5c" },
    sun: { colour: "#ffd8b0", from: [-18, 18, 12], strength: 104 },
    sky: { above: "#a4a8e0", side: "#ffcfae", below: "#5c4a54", strength: 112 },
    air: [{ ...pollen, colours: ["#ffd8e0", "#ffb0c4"] }],
  },
  // A camp at sunset, and the wind has died down
  muster: {
    ...{ background: "#33202c", haze: "#ff9f80" },
    sun: { colour: "#ffc48c", from: [18, 17, 10], strength: 108 },
    sky: { above: "#a090d0", side: "#ffb890", below: "#5e4440", strength: 112 },
    air: [embers],
  },
  // A cellar with a fire below every pot, and green vapour above
  "witch-kitchen": {
    ...{ background: "#1a2420", haze: "#a8d880", rock: "#54584a" },
    sun: { colour: "#ffe0a0", from: [12, 22, -10], strength: 98 },
    sky: { above: "#94b8a0", side: "#ffc080", below: "#3c4a34", strength: 114 },
    air: [{ ...pollen, colours: ["#c8f07a", "#8fd14a"] }],
  },
  // Midday between white walls of stone, and dust hangs in the air
  quarry: {
    ...{ background: "#2c2620", haze: "#f0dcb8", rock: "#b09a78" },
    sun: { colour: "#fff0d0", from: [9, 30, 6], strength: 122 },
    sky: { above: "#a8c4e0", side: "#ecd8b0", below: "#6c5c48", strength: 116 },
    air: [{ ...pollen, colours: ["#f4e4c4", "#dcc8a0"] }],
  },
  // Just before the storm: dark clouds, and the light comes from low down
  "thunder-ponds": {
    ...{ background: "#1c2530", haze: "#a8bccc", rock: "#5c6468" },
    sun: { colour: "#ffe8b0", from: [-14, 18, 6], strength: 104 },
    sky: { above: "#6c7f98", side: "#b4c4d0", below: "#38443c", strength: 112 },
    air: [{ ...pollen, colours: ["#cfe4ff", "#fff0a0"] }],
  },
  // The last hour of the day: long shadows, and everything glows
  "red-pit": {
    ...{ background: "#2c1c22", haze: "#ffa878", rock: "#8c4c3c" },
    sun: { colour: "#ffc48c", from: [-20, 14, 8], strength: 114 },
    sky: { above: "#9484b8", side: "#ffb088", below: "#5c3830", strength: 108 },
    air: [{ ...pollen, colours: ["#ffd0a0", "#ff9c70"] }],
  },
  // A clearing in the morning, and what falls from the trees shines
  "heal-grove": {
    ...{ background: "#1a2c26", haze: "#c8f0b0" },
    sun: { colour: "#fff4cc", from: [12, 26, 14], strength: 104 },
    sky: { above: "#a8d8c8", side: "#f0f4c0", below: "#48603c", strength: 114 },
    air: [{ ...pollen, colours: ["#ffd0e4", "#fff0b8", "#c8ffb0"] }],
  },
  // Deep below the lake: cold light from above, and breath hangs in the air
  "ice-cellar": {
    ...{ background: "#14202e", haze: "#a4d4ec", rock: "#5f7d9c" },
    sun: { colour: "#d8ecff", from: [-8, 28, 10], strength: 100 },
    sky: { above: "#88b0dc", side: "#c4dcec", below: "#3c5064", strength: 114 },
    air: [flakes],
  },
  // Late in the day between sooty walls: the lamps are lit already
  "oil-mill": {
    ...{ background: "#2a1e22", haze: "#e8a860", rock: "#5c4c50" },
    sun: { colour: "#ffd89c", from: [-18, 18, 8], strength: 106 },
    sky: { above: "#a898b8", side: "#f0c890", below: "#5c4c44", strength: 114 },
    air: [{ ...embers, many: 14 }],
  },
  // Noon in a yard full of wheels, the light falls straight in
  "turning-works": {
    ...{ background: "#1c2c30", haze: "#a8e0cc" },
    sun: { colour: "#fff4dc", from: [6, 28, 10], strength: 100 },
    sky: { above: "#a4d0d8", side: "#ece4cc", below: "#50584e", strength: 114 },
    air: [{ ...pollen, colours: ["#d8fff0", "#fff0c0"] }],
  },
  // Summer without rain, and clouds behind the mountains
  "dry-valley": {
    ...{ background: "#26303c", haze: "#e8d8a8", rock: "#a8824e" },
    sun: { colour: "#fff0c4", from: [-10, 24, 14], strength: 106 },
    sky: { above: "#94bce0", side: "#f0e4bc", below: "#68603c", strength: 110 },
    air: [{ ...sand, many: 5 }],
  },
  // Below the mountain: lamps on the beams, and dust in their light
  "old-mine": {
    ...{ background: "#1e1a1c", haze: "#d8a45c", rock: "#6a5648" },
    sun: { colour: "#ffd49a", from: [10, 26, 8], strength: 104 },
    sky: { above: "#8c88a0", side: "#e4bc88", below: "#544638", strength: 116 },
    air: [{ ...sand, many: 6 }],
  },
  // An evening in summer: lanterns between the tents, and confetti in the air
  "fun-fair": {
    ...{ background: "#2a2040", haze: "#f0a0b8" },
    sun: { colour: "#ffe0b0", from: [-14, 22, 12], strength: 106 },
    sky: { above: "#a090d8", side: "#ffd0c0", below: "#5a5040", strength: 116 },
    air: [{ ...pollen, colours: ["#ff6a7a", "#ffd23d", "#5ad0ff", "#8ff07a"] }],
  },
  // A warm morning, and everything is in bloom
  "bee-garden": {
    ...{ background: "#24341e", haze: "#ffe08a" },
    sun: { colour: "#fff2c0", from: [14, 24, 12], strength: 108 },
    sky: { above: "#a8d4ec", side: "#fff0c0", below: "#56683c", strength: 114 },
    air: [{ ...pollen, colours: ["#ffe27a", "#fff6d0"] }],
  },
  // Early sun on fresh snow, and everything glitters
  "snow-slope": {
    ...{ background: "#2c3e60", haze: "#d8e6ff", rock: "#7f8ca4" },
    sun: { colour: "#ffe6cc", from: [16, 20, 12], strength: 102 },
    sky: { above: "#a4c4f4", side: "#f0dce4", below: "#6a7690", strength: 108 },
    air: [{ ...pollen, colours: ["#ffffff", "#e4f0ff"] }],
  },
  // Dusk under a glass roof, and all the light comes from the lamps
  "mirror-hall": {
    ...{ background: "#1c1a30", haze: "#c8a8e0", rock: "#5c5470" },
    sun: { colour: "#ffd0a8", from: [-14, 20, 12], strength: 84 },
    sky: { above: "#7c78c4", side: "#d8a8c0", below: "#4c4458", strength: 98 },
    air: [{ ...pollen, colours: ["#ffe9a0", "#f0d8ff"] }],
  },
  // A still morning at the water
  "raft-lake": {
    ...{ background: "#1e3a4a", haze: "#cfe8ec" },
    sun: { colour: "#ffeccc", from: [14, 22, -10], strength: 106 },
    sky: { above: "#9ccbe4", side: "#f0e4d0", below: "#4a5c4c", strength: 114 },
    air: [{ ...pollen, colours: ["#ffffff", "#e8f6d8"] }],
  },
  // Low sun over a wide hollow, and nobody around who could help
  quicksands: {
    ...{ background: "#4a3420", haze: "#f0d8a8", rock: "#b48a54" },
    sun: { colour: "#ffd898", from: [-16, 18, 10], strength: 112 },
    sky: { above: "#d8c8a0", side: "#f4d0a0", below: "#6a5030", strength: 104 },
    air: [sand],
  },
  // Cold air over warm ground, and everything steams
  "geyser-field": {
    ...{ background: "#26384a", haze: "#d8e8ec", rock: "#8a9496" },
    sun: { colour: "#ffe8c8", from: [-14, 22, -10], strength: 106 },
    sky: { above: "#a0c4dc", side: "#f0e0d0", below: "#5c5a4c", strength: 114 },
    air: [{ ...pollen, colours: ["#ffffff", "#e0ecf0"] }],
  },
  // High up in the wind, and clouds below the bridges
  gorge: {
    ...{ background: "#22304a", haze: "#c8d8f0", rock: "#8a7664" },
    sun: { colour: "#fff0d8", from: [-16, 24, 10], strength: 108 },
    sky: { above: "#9cc0ec", side: "#e8dccc", below: "#5a5448", strength: 114 },
    air: [{ ...pollen, colours: ["#ffffff", "#dfe8f4"] }],
  },
  // Evening on a bare hill, and the rocks hum with light
  lodestones: {
    ...{ background: "#1e2038", haze: "#8ab4f0", rock: "#5c6080" },
    sun: { colour: "#ffdcc0", from: [18, 18, -8], strength: 104 },
    sky: { above: "#8c94d8", side: "#d4c0e4", below: "#4c4a44", strength: 112 },
    air: [{ ...pollen, colours: ["#a4ecff", "#d0c4ff"] }],
  },
  // Night, and what is written on the ground shines
  runes: {
    ...{ background: "#141a30", haze: "#8fa4ff", rock: "#4a5484" },
    sun: { colour: "#c4d0ff", from: [-12, 24, 8], strength: 98 },
    sky: { above: "#7c88d8", side: "#b8a0f0", below: "#2c3450", strength: 118 },
    air: [{ ...pollen, colours: ["#9fc8ff", "#ffb0a0", "#ffe49a"] }],
  },
  // Below the arena: torches, and little of the day
  dungeon: {
    ...{ background: "#1c1a26", haze: "#c89a70", rock: "#5a5260" },
    sun: { colour: "#ffcf98", from: [-10, 24, 12], strength: 96 },
    sky: { above: "#8c88b4", side: "#ffb47c", below: "#4c3c44", strength: 114 },
    air: [embers],
  },
  // Early morning, and the river smokes in the cold
  "ice-river": {
    ...{ background: "#1c2c44", haze: "#c4dcff", rock: "#7288a4" },
    sun: { colour: "#ffd8d0", from: [18, 16, 8], strength: 90 },
    sky: { above: "#9cb8ec", side: "#f4dcec", below: "#4a6080", strength: 112 },
    air: [mist, flakes],
  },
  // Late light on the roads, dust in the distance
  crossroads: {
    ...{ background: "#262a38", haze: "#ffc890", rock: "#8a6c50" },
    sun: { colour: "#ffd8a0", from: [-20, 12, 10], strength: 112 },
    sky: { above: "#a0a8dc", side: "#ffd0a0", below: "#5c5038", strength: 108 },
    air: [pollen],
  },
  // Early in the morning, before it gets hot: whoever has far to go sets out now
  "trade-road": {
    ...{ background: "#2a3038", haze: "#f8e0b0", rock: "#9c7c54" },
    sun: { colour: "#ffecc0", from: [20, 12, 8], strength: 112 },
    sky: { above: "#a8c4e8", side: "#ffe4b8", below: "#60543c", strength: 112 },
    air: [pollen],
  },
  // The last light behind the walls: it will be a long evening
  "old-watch": {
    ...{ background: "#241e30", haze: "#d89080" },
    sun: { colour: "#ffb890", from: [-22, 9, -6], strength: 108 },
    sky: { above: "#8c84c0", side: "#f0a890", below: "#4c4440", strength: 112 },
    air: [mist],
  },
  // Grey morning in front of cold walls: whoever is awake in there has seen you long ago
  "castle-gate": {
    ...{ background: "#1e242e", haze: "#b4bccc", rock: "#747a86" },
    sun: { colour: "#f0e4d4", from: [-18, 14, 10], strength: 96 },
    sky: { above: "#90a4c4", side: "#c8ccd8", below: "#4c5058", strength: 112 },
    air: [mist],
  },
  // Dusk over tents and fires. They are singing already
  "war-camp": {
    ...{ background: "#2a2028", haze: "#e0a070" },
    sun: { colour: "#ffc490", from: [18, 9, -10], strength: 106 },
    sky: { above: "#9088b8", side: "#f4b484", below: "#54443c", strength: 108 },
    air: [pollen],
  },
  // Embers under the beams, and the air could be cut into slices
  smokehouse: {
    ...{ background: "#241c1a", haze: "#a89488", rock: "#5c4c44" },
    sun: { colour: "#ffcc98", from: [16, 13, 8], strength: 96 },
    sky: { above: "#8c8488", side: "#d4b8a0", below: "#50403a", strength: 112 },
    air: [mist],
  },
  // Gold light through high windows, and time enough to look at it
  "hall-of-hours": {
    ...{ background: "#241e34", haze: "#e8cc98", rock: "#8c7452" },
    sun: { colour: "#ffe4a8", from: [-14, 18, 8], strength: 112 },
    sky: { above: "#a094d4", side: "#f4dcac", below: "#584a40", strength: 110 },
    air: [pollen],
  },
  // Violet dusk, and the stones hum
  "swap-meet": {
    ...{ background: "#201c38", haze: "#b8a4e0", rock: "#64588c" },
    sun: { colour: "#ffdcc0", from: [14, 17, 9], strength: 108 },
    sky: { above: "#8c8cdc", side: "#dcc4ec", below: "#4c4460", strength: 114 },
    air: [pollen],
  },
  // Green light under old trees, and somebody is watching
  "doll-house": {
    ...{ background: "#16241e", haze: "#8fb48c" },
    sun: { colour: "#f4f0b0", from: [-12, 15, 10], strength: 100 },
    sky: { above: "#6c9c88", side: "#c4d8a4", below: "#3c4838", strength: 112 },
    air: [mist],
  },
  // Noon in the mountains, and nobody has gone home yet
  "snowball-field": {
    ...{ background: "#26364c", haze: "#d8e8f8", rock: "#7f8ca4" },
    sun: { colour: "#fff4dc", from: [-10, 18, 9], strength: 104 },
    sky: { above: "#88b4e4", side: "#e4eefa", below: "#7888a4", strength: 116 },
    air: [pollen],
  },
  // A glow from below, and warm breath in the air
  "dragon-den": {
    ...{ background: "#241614", haze: "#d88858", rock: "#5c3430" },
    sun: { colour: "#ffc48c", from: [12, 15, 10], strength: 106 },
    sky: { above: "#80708c", side: "#e8a878", below: "#5c3024", strength: 114 },
    air: [mist],
  },
  // Under canvas: warm light, and dust that dances in it
  circus: {
    ...{ background: "#3a1c28", haze: "#f0c088" },
    sun: { colour: "#ffe0a4", from: [-8, 18, 10], strength: 114 },
    sky: { above: "#c86c6c", side: "#f4d8b0", below: "#7c4834", strength: 116 },
    air: [pollen],
  },
  // Behind glass: green, damp and far too quiet
  hothouse: {
    ...{ background: "#16302a", haze: "#b8dcb0" },
    sun: { colour: "#f4ffd8", from: [9, 18, 8], strength: 112 },
    sky: { above: "#7cb8a0", side: "#d4ecc4", below: "#385840", strength: 116 },
    air: [mist],
  },
  // A shop window at dusk, with all its lamps on
  "toy-shop": {
    ...{ background: "#2c1e34", haze: "#f0b8a0" },
    sun: { colour: "#ffe8b8", from: [10, 18, 10], strength: 112 },
    sky: { above: "#a488c8", side: "#ffd4b0", below: "#5c4450", strength: 118 },
    air: [pollen],
  },
  // A morning on a farm, with hay in the air
  "goat-farm": {
    ...{ background: "#2c3424", haze: "#f0dca0" },
    sun: { colour: "#fff0c4", from: [-12, 16, 10], strength: 114 },
    sky: { above: "#a0c8e4", side: "#f4e8c0", below: "#5c5c34", strength: 114 },
    air: [pollen],
  },
  // Pink awnings and icing sugar in the air
  pastry: {
    ...{ background: "#3a2430", haze: "#ffd0dc" },
    sun: { colour: "#fff0e0", from: [10, 18, 8], strength: 116 },
    sky: { above: "#e8a8c0", side: "#fff0e4", below: "#6c4450", strength: 120 },
    air: [pollen],
  },
  // Steam under blue tiles
  bathhouse: {
    ...{ background: "#1c3440", haze: "#c8ecf4" },
    sun: { colour: "#f4fcff", from: [-8, 18, 10], strength: 110 },
    sky: { above: "#88cce4", side: "#e0f8ff", below: "#3c6470", strength: 122 },
    air: [mist],
  },
  // Late sun over dry grass
  "hunting-ground": {
    ...{ background: "#3c2c1c", haze: "#f4cc8c" },
    sun: { colour: "#ffdca0", from: [14, 11, 6], strength: 122 },
    sky: { above: "#e4b070", side: "#fff0d0", below: "#6c5830", strength: 112 },
    air: [pollen],
  },
  // Moonlight through a high window. Bright enough to see who is asleep
  dormitory: {
    ...{ background: "#1c2444", haze: "#a8b8e4" },
    sun: { colour: "#e0e8ff", from: [-10, 16, 8], strength: 112 },
    sky: { above: "#8094d8", side: "#d8e0ff", below: "#3c4470", strength: 120 },
    air: [pollen],
  },
  // Early morning by the water, when they bite
  "fishing-pond": {
    ...{ background: "#1c3a44", haze: "#f4d8c0" },
    sun: { colour: "#ffe4c4", from: [14, 12, 8], strength: 116 },
    sky: { above: "#90c0d0", side: "#ffe8d8", below: "#3c5c60", strength: 118 },
    air: [mist],
  },
  // Red cloth over the fires, and it smells of too much
  "soup-kitchen": {
    ...{ background: "#341c18", haze: "#f8b890" },
    sun: { colour: "#ffe8c8", from: [-10, 17, 9], strength: 118 },
    sky: { above: "#e09878", side: "#ffe8d0", below: "#684038", strength: 116 },
    air: [pollen],
  },
  // An early evening, before the drums begin
  "totem-vale": {
    ...{ background: "#2a2030", haze: "#e4a884" },
    sun: { colour: "#ffc890", from: [15, 14, 8], strength: 112 },
    sky: { above: "#8890c8", side: "#f0c4a0", below: "#54483c", strength: 110 },
    air: [pollen],
  },
  // Lamps far away from everything that burns, as they should be
  "bomb-works": {
    ...{ background: "#1e2028", haze: "#c89c74" },
    sun: { colour: "#ffd4a0", from: [-15, 15, 9], strength: 104 },
    sky: { above: "#848ca8", side: "#e0bc98", below: "#4c4440", strength: 112 },
    air: [mist],
  },
  // Low clouds that race over a bare ridge
  "storm-ridge": {
    ...{ background: "#1e2a30", haze: "#b8ccd4" },
    sun: { colour: "#f4e8d0", from: [-16, 18, -8], strength: 88 },
    sky: { above: "#94a8b8", side: "#d8dcd8", below: "#4c5848", strength: 116 },
    air: [mist],
  },
  // Afternoon in an old court, gold on the stones
  "throne-court": {
    ...{ background: "#2a2430", haze: "#ffd890" },
    sun: { colour: "#ffe2a8", from: [-16, 22, 10], strength: 108 },
    sky: { above: "#b4bce8", side: "#ffdca0", below: "#5c5048", strength: 112 },
    air: [pollen],
  },
  // High noon in the desert
  columns: {
    ...{ background: "#2c2a2e", haze: "#ffe0a4" },
    sun: { colour: "#fff6e2", from: [-6, 30, 9], strength: 100 },
    sky: { above: "#b8d4f4", side: "#ffeccb", below: "#94744a" },
    air: [sand],
  },
  // Dusk over an old place, the first stars are out
  "stone-circle": {
    ...{ background: "#1e1c3a", haze: "#a48cf0" },
    sun: { colour: "#ffcfa0", from: [-18, 18, 12], strength: 98 },
    sky: { above: "#8f8ae0", side: "#d8a8c8", below: "#4a4a58", strength: 118 },
    air: [{ ...pollen, colours: ["#e4d4ff", "#b8a0ff"] }],
  },
  // A temple by night: candlelight from the side, cold sky above
  altars: {
    ...{ background: "#141c30", haze: "#5f8fd0" },
    sun: { colour: "#ffd9a0", from: [16, 20, 12], strength: 104 },
    sky: { above: "#7f9ce0", side: "#e0b080", below: "#3c4258", strength: 116 },
    air: [{ ...pollen, colours: ["#ffe2a8", "#ffc46a"] }],
  },
  // The last battle, in the gold of the evening
  coliseum: {
    ...{ background: "#2c1f2e", haze: "#ffb45a" },
    sun: { colour: "#ffd694", from: [20, 19, 10], strength: 108 },
    sky: { above: "#a8aee8", side: "#ffc88a", below: "#7a5438" },
    air: [sand, { ...pollen, colours: ["#fff0b8", "#ffc860"] }],
  },
} satisfies Readonly<Record<string, MoodDef>>;

// A lesson borrows the light of the place that shows the same later
const lent = {
  ...{ "drill-yard": places.yard, "drill-ledge": places.brink, "drill-ice": places.lake },
  ...{ "drill-lever": places.coliseum, "drill-hill": places.heights, "drill-hook": places.powder },
  ...{ "drill-gates": places.portals, "drill-river": places.rapids },
  ...{ "drill-posts": places.coliseum, "drill-throne": places["throne-court"] },
  ...{ "drill-ridge": places["storm-ridge"], "drill-clock": places.clockwork },
  "drill-tide": places.tideway,
  ...{ "drill-caps": places.ruins, "drill-columns": places.ruins },
  ...{ "drill-oil": places["oil-mill"], "drill-steam": places["thunder-ponds"] },
  ...{ "drill-wheels": places["turning-works"], "drill-valley": places["dry-valley"] },
  ...{
    "drill-track": places["old-mine"],
    "drill-planks": places["fun-fair"],
    "drill-hives": places["bee-garden"],
  },
  ...{ "drill-ropes": places.gorge, "drill-slope": places["snow-slope"] },
  "drill-geyser": places["geyser-field"],
  "drill-quicksand": places.quicksands,
  ...{ "old-well": places.springs, "king-dungeon": places.dungeon },
  ...{ "night-crossroads": places.crossroads, "king-armoury": places.arsenal },
  ...{ "clan-camp": places["red-pit"], "seal-mine": places["old-mine"], "misty-bank": places.moor },
  ...{ "contract-field": places["geyser-field"], "quiet-grove": places["heal-grove"] },
  "empty-throne": places["throne-court"],
  ...{ "robbers-hollow": places.yard, "timber-yard": places.yard, "ore-pit": places["old-mine"] },
  ...{ "dusty-road": places.crossroads, "mill-field": places.heights },
  "last-wall": places.ramparts,
  ...{ "open-floor": places["throne-court"], "under-arena": places.ruins },
  ...{
    "drill-escort": places.crossroads,
    "drill-pass": places.ramparts,
    "drill-gate": places.ramparts,
    "drill-colours": places["red-pit"],
  },
  ...{ "drill-ferry": places["raft-lake"], "drill-lamp": places["mirror-hall"] },
  ...{ "drill-smoke": places.smokehouse, "drill-hours": places["hall-of-hours"] },
  ...{ "drill-swap": places["swap-meet"], "drill-bomb": places["bomb-works"] },
  ...{ "drill-doll": places["doll-house"], "drill-totem": places["totem-vale"] },
  ...{ "drill-cannon": places.circus, "drill-snapjaw": places.hothouse },
  ...{ "drill-jack": places["toy-shop"], "drill-goat": places["goat-farm"] },
  ...{ "drill-cake": places.pastry, "drill-tub": places.bathhouse },
  ...{ "drill-boomerang": places["hunting-ground"], "drill-bed": places.dormitory },
  ...{ "drill-rod": places["fishing-pond"], "drill-chilli": places["soup-kitchen"] },
  ...{ "drill-snowball": places["snowball-field"], "drill-dragon": places["dragon-den"] },
  ...{ "drill-cage": places.dungeon, "drill-fence": places.moor },
  ...{ "drill-range": places.arsenal, "drill-thorns": places.garden },
  ...{ "drill-murk": places.moor, "drill-boards": places.walkways },
  ...{ "drill-gong": places.temple, "drill-banner": places.muster },
  ...{ "drill-spring": places.springs, "drill-webs": places.dungeon },
  ...{ "drill-pots": places["witch-kitchen"], "drill-walls": places.ramparts },
  ...{ "drill-fuse": places.powder, "drill-bridge": places.bridges },
  ...{ "drill-boulders": places.quarry, "drill-red-runes": places.runes },
  ...{ "drill-gold-runes": places.runes, "drill-craters": places.starfall },
  ...{ "drill-red-sand": places["red-pit"], "drill-orchard": places["heal-grove"] },
  "drill-pond": places["thunder-ponds"],
  ...{ "drill-frost": places["ice-cellar"], "drill-icicles": places["ice-cellar"] },
  ...{ "drill-lodestone": places.lodestones, "drill-heap": places.lodestones },
  "first-yard": places.yard,
  "riddle-brink-place": places.brink,
  "riddle-slide-place": places.lake,
  "riddle-gate-place": places.portals,
  "riddle-grate-place": places.coliseum,
  "riddle-fuse-place": places.powder,
  "riddle-hexes-place": places.brink,
  "riddle-hooks-place": places.coliseum,
  "riddle-thaw-place": places.lake,
  "riddle-guards-place": places.coliseum,
  "riddle-ambush-place": places.portals,
  "riddle-bones-place": places.powder,
  "riddle-friend-place": places.powder,
  "riddle-cracks-place": places.walkways,
  "riddle-ferry-place": places.rapids,
  "riddle-undertow-call-place": places.rapids,
  "riddle-house-call-place": places.coliseum,
  "riddle-round-trip-place": places.portals,
  "riddle-revolving-door-place": places.portals,
  "riddle-return-flight-place": places.ruins,
  "riddle-boomerang-place": places.ruins,
  "riddle-special-delivery-place": places.ruins,
  "riddle-chain-reaction-place": places.ruins,
  "riddle-timber-place": places.ruins,
  "riddle-last-support-place": places.ruins,
  "riddle-planks-place": places.walkways,
  "riddle-farewell-place": places.rapids,
  "riddle-flasks-place": places.walkways,
  "riddle-driftwood-place": places.rapids,
  ...{ "riddle-floe-place": places.lake, "riddle-meltwater-place": places.lake },
  ...{ "riddle-twogates-place": places.portals, "riddle-threshold-place": places.portals },
  ...{ "riddle-cellar-place": places.coliseum, "riddle-backdoor-place": places.coliseum },
  "riddle-bolt-place": places.arsenal,
  "riddle-recoil-place": places.arsenal,
  "riddle-embers-place": places.garden,
  "riddle-volley-place": places.arsenal,
  "riddle-tinderbox-place": places.garden,
  "riddle-blaze-place": places.garden,
  "riddle-gongside-place": places.temple,
  "riddle-colours-place": places.muster,
  "riddle-strokes-place": places.temple,
  "riddle-leg-up-place": places.muster,
  "riddle-encore-place": places.temple,
  "riddle-spark-place": places.muster,
  ...{ "riddle-gap-place": places.walkways, "riddle-trapdoor-place": places.walkways },
  ...{
    "riddle-undertow-place": places.rapids,
    "riddle-downstream-place": places.rapids,
    "riddle-rallying-place": places.arsenal,
    "riddle-duet-place": places.arsenal,
  },
  ...{ "riddle-swing-place": places["witch-kitchen"], "riddle-larder-place": places["witch-kitchen"] },
  ...{ "riddle-nudge-place": places.quarry, "riddle-hot-cold-place": places.lake },
  ...{ "riddle-skittles-place": places.quarry, "riddle-millstones-place": places.quarry },
  ...{ "riddle-curling-place": places.lake, "riddle-rockslide-place": places.quarry },
  "riddle-red-edge-place": places["red-pit"],
  "riddle-red-carpet-place": places["red-pit"],
  "riddle-red-hot-place": places["red-pit"],
  "riddle-splash-place": places["thunder-ponds"],
  "riddle-thunderclap-place": places["thunder-ponds"],
  "riddle-two-ponds-place": places["thunder-ponds"],
  "riddle-cold-shower-place": places["ice-cellar"],
  "riddle-keg-meets-pot-place": places["ice-cellar"],
  "riddle-second-blast-place": places["ice-cellar"],
  "riddle-tug-of-war-place": places.lodestones,
  "riddle-drawn-in-place": places.lodestones,
  "riddle-one-stone-place": places.lodestones,
  "riddle-carousel-place": places["turning-works"],
  "riddle-musical-chairs-place": places["turning-works"],
  "riddle-two-wheels-place": places["turning-works"],
  "riddle-wildfire-place": places["oil-mill"],
  "riddle-oil-trail-place": places["oil-mill"],
  "riddle-oil-change-place": places["oil-mill"],
  "riddle-high-water-place": places["dry-valley"],
  "riddle-washed-away-place": places["dry-valley"],
  "riddle-sluice-place": places["dry-valley"],
  "riddle-boarding-place": places["old-mine"],
  "riddle-timetable-place": places["old-mine"],
  "riddle-express-place": places["old-mine"],
  "riddle-counterweight-place": places["fun-fair"],
  "riddle-launch-place": places["fun-fair"],
  "riddle-ups-and-downs-place": places["fun-fair"],
  "riddle-last-crossing-place": places.gorge,
  "riddle-burnt-bridges-place": places.gorge,
  "riddle-loose-ends-place": places.gorge,
  "riddle-quiet-please-place": places["snow-slope"],
  "riddle-black-run-place": places["snow-slope"],
  "riddle-snowball-place": places["snow-slope"],
  "riddle-bright-idea-place": places["mirror-hall"],
  "riddle-spotlight-place": places["mirror-hall"],
  "riddle-hall-of-lights-place": places["mirror-hall"],
  "riddle-changing-places-place": places.portals,
  "riddle-one-each-place": places.brink,
  "riddle-fetched-out-place": places["red-pit"],
  "riddle-frying-pan-place": places["witch-kitchen"],
  "riddle-long-arm-place": places["doll-house"],
  "riddle-make-room-place": places["doll-house"],
  "riddle-front-row-place": places["doll-house"],
  "riddle-borrowed-strength-place": places["totem-vale"],
  "riddle-over-the-fence-place": places.circus,
  "riddle-express-delivery-place": places.circus,
  "riddle-grand-entrance-place": places.circus,
  "riddle-weeds-place": places.hothouse,
  "riddle-side-salad-place": places.hothouse,
  "riddle-wake-up-call-place": places["dragon-den"],
  "riddle-morning-grouch-place": places["dragon-den"],
  "riddle-knock-twice-place": places["dragon-den"],
  "riddle-fire-and-ice-place": places["snowball-field"],
  "riddle-caught-cold-place": places["snowball-field"],
  "riddle-handle-with-care-place": places["toy-shop"],
  "riddle-left-right-place": places["toy-shop"],
  "riddle-do-not-open-place": places["toy-shop"],
  "riddle-last-straw-place": places["goat-farm"],
  "riddle-no-kidding-place": places["goat-farm"],
  "riddle-one-wash-place": places.bathhouse,
  "riddle-clean-sweep-place": places.bathhouse,
  "riddle-double-rinse-place": places.bathhouse,
  "riddle-slippery-slope-place": places.bathhouse,
  "riddle-soft-soap-place": places.bathhouse,
  "riddle-into-the-loop-place": places["hunting-ground"],
  "riddle-there-and-back-place": places["hunting-ground"],
  "riddle-around-the-corner-place": places["hunting-ground"],
  "riddle-flying-visit-place": places["hunting-ground"],
  "riddle-scenic-flight-place": places["hunting-ground"],
  "riddle-small-fry-place": places["fishing-pond"],
  "riddle-off-the-hook-place": places["fishing-pond"],
  "riddle-big-fish-place": places["fishing-pond"],
  "riddle-ice-fishing-place": places["fishing-pond"],
  "riddle-hook-line-place": places["fishing-pond"],
  "riddle-pull-me-out-place": places.quicksands,
  "riddle-all-for-one-place": places.quicksands,
  "riddle-nick-of-time-place": places.quicksands,
  "riddle-cold-delivery-place": places.lake,
  "riddle-relay-place": places["castle-gate"],
  "riddle-kind-regards-place": places["castle-gate"],
};

export const moods: Readonly<Record<string, MoodDef>> = { ...places, ...lent };
