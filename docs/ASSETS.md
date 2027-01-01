# Assets by others

Everything in this repository that was not made for it, with source and license. Nothing goes in without a line here.

| What | Where | From | License |
|---|---|---|---|
| Figures, weapons and movements: *KayKit – Character Pack: Adventurers* 1.0 | parts of it in `stories/arena/look/kit.bin` | Kay Lousberg, www.kaylousberg.com, github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0 | CC0 1.0 |
| Skeletons and their weapons: *KayKit – Character Pack: Skeletons* 1.0 | the same file | Kay Lousberg, github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0 | CC0 1.0 |
| Barrels, crates, walls, pillars: *KayKit – Dungeon Remastered* 1.0 | the same file | Kay Lousberg, github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0 | CC0 1.0 |
| Blows, steps, shots, blasts, spells and bells: *80 CC0 RPG SFX*, *100 CC0 SFX*, *100 CC0 SFX #2*, *100 CC0 metal and wood SFX*, *75 CC0 breaking / falling / hit SFX*, *25 CC0 bang / firework SFX* | parts of them in `stories/arena/look/sounds/` | rubberduck, opengameart.org/users/rubberduck | CC0 1.0 |
| Swinging weapons: *Swishes Sound Pack* | the same folder | artisticdude, opengameart.org/content/swishes-sound-pack | CC0 1.0 |
| Fuse, smoke, hourglass, trading stone, bomb, voodoo doll, totem, snowball, dragon, circus cannon, snapjaw, jack-in-the-box, scapegoat, cake, wash tub, boomerang, camp bed, fishing rod and chilli pot | `fuse-`, `puff-`, `sand-`, `swap-`, `boom-`, `prick-`, `totem-`, `snow-`, `splat-`, `launch-`, `chomp-`, `spring-`, `bleat-`, `cream-`, `slosh-`, `whirl-`, `nap-`, `snore-`, `cast-`, `gulp-` and `roar-` in the same folder | our own, worked out by `scripts/lib/sound-make.mjs` | CC BY 4.0, like our other sounds |
| Music, one piece for each faction | `stories/arena/look/music/` | generated with artificial intelligence by the maintainer: Google Gemini (Neon), December 2026 | CC0 1.0 |

**Changed:** textures became one colour per corner, and `stories/arena/look/models.ts` paints and combines the parts anew. Orcs, dark elves, demons and dwarves
are our own combinations with additions of our own (tusks, ears, horns, tails, beards).

**To pack the file again:** clone the three repositories into one folder, then `npm run models -- --from <folder>` (`scripts/build/models.mjs`).

**To make the sounds again:** unpack each archive into a folder with the name of the archive, then `npm run sounds -- --from <folder>`. Which file becomes
what stands in `scripts/build/sounds.mjs`: cut, mixed, sometimes slower, all equally loud, MP3. Without `--from` only our own are made.

**To make the music again:** `npm run music -- --from <folder with the pieces>` (`scripts/build/music.mjs`): silence at both ends cut, equally loud, MP3 with 112 kbit/s.
