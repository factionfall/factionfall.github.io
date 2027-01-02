# A better look in three.js

The plan for the battles in 3D. Decided on 2026-12-25 (D46): the engine stays, the picture gets better. Where the points come from: `docs/UNITY.md` §2, column
"three.js, if we work on it". Tasks to tick: ROADMAP, Phase 5b.

## 1. Rules for every package

- **One package, one session, one release.** The maintainer compares on the phone before the next one starts. Every package can be taken back alone.
- **Legible first.** Faction, rank and whose turn it is must be as clear as today. Effects never hide a number or a hex that matters.
- **Generic in `src/view3d/`, choices in the pack.** Which light, metal and particles a story has is data in `look`, like the sounds (D44).
- **Everything follows from how far a moment is** (`effects.ts`): no simulation that remembers. Otherwise skipping, double speed and "no animation" break.
- **Room left:** 35 KB of code (665 of 700 KB, gzip). The files of the Arena have plenty (2 of 15 MB).
- **Judge by pictures:** `npm run pictures` before and after, same battle. Frame rate on the phone with "Show readings", in the last battle of the
  tournament (12 against 11), because that is the heaviest one.

## 2. Packages

**L1 is built** (`src/view3d/light.ts`, `quality.ts`). Learned on the way, for the next ones:
- Haze goes by the depth of the field as it is seen and stays at about a sixth at the far edge. Any more swallows the enemies on a phone held upright.
- "Automatic" counts pictures only while something moves. If giving up everything does not help (phones that save power stop at 30), all of it comes back.
- What marks a hex or a faction takes no haze (`fog: false`).

| | What | How | Cost on the phone |
|---|---|---|---|
| **L1 Light** | Light from the surroundings instead of the flat sky light; soft dark spot under each figure and obstacle; darker corners between hexes; haze towards the edge | `scene.environment` from a small sky of our own, computed once at the start (`PMREMGenerator`, already in three.js). Contact shadows as one faint disc each and as corner colours in `ground.ts`, not as a pass over the picture. `Board.ts` is at its limit: new file `light.ts` | Small |
| | Switch "Picture: automatic / rich / plain" | Automatic goes down when the rate stays below 40: first pixel ratio 2 → 1.5, then the shadow map 2048 → 1024, then extras | Saves |
| **L2 Material** | Metal that shines, cloth and skin that do not; fine grain on the ground; a mood of its own for each board (evening, embers, cold morning) | Metal as a list of colours in the pack, carried per corner. Grain computed, no image. Mood: colours of sun, sky and haze by map | Small |
| **L3 Effects** | Fire, smoke, sparks, dust, poison, healing, shield, storm; halo around magic and torches | One pool of particles drawn in one go, recipes as data. The moments exist already: `src/view/cues.ts` knows them for the sounds. Halos as bright discs, no pass | Medium, with an upper limit for particles |
| **L4 Weight** | A hit stops time for a moment, weapons leave a trail, the camera moves close for the blow that decides a battle; idle figures look around; attacks with the upper body while the legs stand | Pauses in `beats.ts`, camera in `eye.ts`. All of it off with reduced motion | Hardly any |
| **L5 Glow** | Real glow over the whole picture | `BloomPass` or `UnrealBloomPass` with smoothed edges, only in "rich". Stays only if it clearly beats the halos of L3 **and** the phone keeps 40 fps | High |

**L3 is built** (`particles.ts`, `effects.ts`, recipes in `stories/arena/look/effects.ts`, pictures: `npm run effects`). Learned on the way:
- What only adds light turns yellow on a green field. So everything that glows also covers a third of what is behind it.
- A cloud has to be over when its beat is, or it is cut off: `effects.ts` squeezes it. A blast got 200 ms more for its smoke.

**L2 is built** (`material.ts`, grain in `ground.ts`, lights in `stories/arena/look/moods.ts`, pictures: `npm run effects -- rest --place yard,brink`). Learned on the way:
- Metal that is all mirror looks nearly black under our small sky: less than half of it mirrors. Without the sky ("plain") it is not metal at all.
- The kit's greys are cooler than its beards: a narrow test by colour is enough to tell steel from hair.

**L4 is built** (`hold` and `decides` in `src/view/beats.ts`, `trail.ts`, `approach()` in `eye.ts`, `glanceAt()` in `squads.ts`). Learned on the way:
- Time stands still for 40 ms at any blow, 110 at a heavy one, 420 at the one that decides the battle. Sounds go by the same clock (`passedAt()`).
- The streak asks the figure where the weapon was a moment ago, so it fits every clip and every weapon without data.
- Legs that stand while the upper body strikes were not needed: measured over all clips, the feet move by less than a third of a unit, as a step does.
- With reduced motion the view neither shakes nor comes nearer.

**L5 is built and stays** (decided by the maintainer on 2026-12-30; `src/view3d/glow.ts`), only with "Picture: rich", never with "automatic". Learned on the way:
- Not `UnrealBloomPass`: it wants the whole picture drawn into a buffer of its own, and there three.js ignores `toneMapped: false`, so marks and faction colours change.
  Ours copies the finished picture, picks the brightest, blurs it small and adds it. Edges and colours stay as they are.
- By brightness alone sunny sand would glow. White light counts a third of coloured light.

**L6 is built** (`src/view3d/surfaces.ts`, `growth.ts`): each terrain names its `surface`, a second colour (`other`) and what grows on it (`grows`, `bloom`). Learned on the way:
- Surfaces are drawn once by the program, as pictures in grey; the colour comes from the terrain. Nothing to download.
- Joints and cracks have to stay fainter than the edges of the hexes, or nobody can count hexes.
- Drifts made of round heaps look like eggs. They have to be long, flat, and all lie the same way.
- What is high stands at the edge of the hex, so that figure, ring and marks stay visible.

**L7 is built for all six peoples**, the humans first as a sample, which the maintainer liked on the phone (`src/view3d/brush.ts`, `painted` in `story/model.ts`, `stories/arena/look/finery.ts` for who wears what, `fineryPieces.ts` and `fineryWild.ts` for the pieces): edges lighter, hollows darker, darker towards the ground, and buckles, straps and rivets by what somebody wears. Learned on the way:
- It is computed once into the corner colours: 7 ms for each kind of figure on a laptop, nothing in a battle.
- Humans against orcs, great battle, 844 × 390 at twice the pixels, on an M3: 60 pictures per second before and after (the browser shows no more), as many draw calls, 118 000 instead of 103 000 to 106 000 triangles. On the phone of the maintainer it runs smoothly.
- Triangles for each figure on average, before and after: humans 7000 after, orcs 5600 and 7200, dark elves 5300 and 7000, demons 5500 and 8100, dwarves 5500 and 7100, undead 6300 and 7100. Rows of small links cost the most: few and long ones look the same from the usual distance.

**L8 is built** (2027-01-02, with generated pictures of the maintainer as an inspiration; none of them is in the game): islands (`crag.ts`, `rock` in the moods), sky of clouds
and far islets (`sky.ts`), water, lava and falls that flow (`liquid.ts`), light on the edges of figures (`EDGE` in `material.ts`), crests (`src/ui/crest.ts`), heroes on the title
screen (`src/heroes.ts`), golden light for a merge (`src/ui/ladder/fusion.ts`), and the camp as a place (`campSquare.ts`). Learned on the way:
- The sky is one painted picture that is shifted when the camera turns. That costs nothing for each frame, and nobody notices that it is flat.
- Water with broad white lines looks like ice: the lines have to be thin, few and slow.
- Stronger colours by a tenth are enough. Any more, and the factions are harder to tell apart.
- Not measured yet: the frame rate on a phone.

**Order:** L1 changes the most for the least. L3 and L4 are what one feels in play. L5 last, because it may turn out to be unnecessary.

## 3. Not planned

- **The original textures of the kit.** Checked on 2026-12-25: the texture of the knight is a palette of 1024 × 1024 with colour gradients, 14 KB, no drawing on it.
  Our corner colours already hold what matters of it, and can be painted anew for each faction. Corrects `docs/UNITY.md` §2 and §5.
- **Depth blur.** Expensive, and it blurs hexes that a player has to read.
- **More detailed models.** Possible with any free glTF model on the same skeleton (`npm run models`), but a question of style: decide after L4.
