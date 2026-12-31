# Script index

One row per script. **Check here before writing a script or a longer command sequence**; extend an existing
script with an option rather than adding a twin. Details: `node <script> --help`.
✅ ready · 🗓️ planned (roadmap phase): build it under this name.

Rules: Node ESM `.mjs`, no shell scripts (contributors use macOS, Linux and Windows). The header comment is the
documentation (`helpFrom`). Output stays small, errors go through `fail()`. Logic goes into `lib/` with tests.
`agent/` and `lib/` have no dependencies. Nothing pushes or publishes except `release-push`.

| Script | Purpose | Call | Status |
|---|---|---|---|
| `agent/context.mjs` | Session start in one call: STATUS.md + git state | `node scripts/agent/context.mjs` | ✅ |
| `agent/md-outline.mjs` | Headings of a Markdown file with line numbers | `node scripts/agent/md-outline.mjs docs/ARCHITECTURE.md` | ✅ |
| `agent/md-section.mjs` | One section of a Markdown file | `node scripts/agent/md-section.mjs docs/ARCHITECTURE.md "6."` | ✅ |
| `build/stamp-sw.mjs` | File lists + content hash into `dist/sw.js`, plus `dist/version.json`; logic in `lib/sw.mjs` | runs in `npm run build` | ✅ |
| `lib/stories.mjs` | Story packs from TypeScript to JSON + files with hash, as a Vite plugin; `readPack`, `packDirs` for other scripts (ARCHITECTURE §7.1) | runs in `npm run build` and `npm run dev` | ✅ |
| `lib/phaser.mjs` | Only the parts of Phaser that `src/view/` uses, as a Vite plugin; another part needs a line there | runs in `npm run build` and `npm run dev` | ✅ |
| `build/check-stories.mjs` | References, texts, values, images of all packs; no story names in `src/` (§7.4); logic in `lib/story-checks.mjs` | `npm run stories`, part of `npm run check` | ✅ |
| `agent/check.mjs` | Everything of `npm run check` with its parts at the same time, half as long; prints only what fails | `node scripts/agent/check.mjs` | ✅ |
| `build/server.mjs` | Builds the server for games over the network (Go, `server/`) with the built game inside, for this computer or with `--all` for a release; one file for both kinds of Mac through `lib/fat.mjs` | `npm run build && npm run server` | ✅ |
| `lib/modes.mjs` | What the built game contains: the world map is switched off here (D83) | – | ✅ |
| `lib/worlds-off.mjs` | Leaves the rules, the AI and the texts of the world map out of the built game while it is switched off, as a Vite plugin (D109) | runs in `npm run build` | ✅ |
| `lib/three.mjs` | Leaves the shaders and parts of three.js that nothing here uses, and the spaces in the others, out of the built game, as a Vite plugin (D116) | runs in `npm run build` | ✅ |
| `lib/unused-methods.mjs` | Leaves methods out of classes that nobody mentions anywhere, for `lib/three.mjs` (D168) | runs in `npm run build` | ✅ |
| `lib/texts.mjs` | Packs the menu texts of the built game, both languages with one list of keys, as a Vite plugin (D145) | runs in `npm run build` | ✅ |
| `lib/shared-worker.mjs` | Builds the AI's worker as one more entry of the game, so that both share the rules instead of having them twice, as a Vite plugin (D154) | runs in `npm run build` | ✅ |
| `build/check-size.mjs` | Size budgets of `dist/` (ARCHITECTURE §12), limits in `lib/size.mjs` | `npm run size`, part of `npm run check` | ✅ |
| `agent/weight.mjs` | Which modules make the built code large, per file; logic in `lib/weight.mjs`. Before making room in the code | `npm run weight -- [--top 20] [--only three]` | ✅ |
| `build/check-offline.mjs` | Offline play, installability, update and Content Security Policy of the built game in a headless browser | `npm run build && npm run offline` | ✅ |
| `build/check-browsers.mjs` | The built game in Firefox and WebKit, as a computer and as a phone (`--only webkit`): battle, AI, tournament, map of the campaign, book, offline. Needs Playwright in a folder outside of the repository | `node scripts/build/check-browsers.mjs <folder>`, see `--help` | ✅ |
| `build/check-online.mjs` | Two headless browsers play a battle through the real server, with a restart in the middle, and change between games; needs Go | `npm run build && npm run online`, for changes to `server/` or `src/online*.ts` | ✅ |
| `build/itch.mjs` | The built game as a ZIP for itch.io, checked in a frame of another page; uploads nothing; logic in `lib/zip.mjs` | `npm run build && npm run itch`, for each version that goes there | ✅ |
| `build/icons.mjs` | PNG app icons from `public/icons/logo.svg` | `npm run icons`, after a change of the logo | ✅ |
| `build/pictures.mjs` | Pictures for link previews and install dialog (`public/pictures`) and for the README (`docs/pictures`), from the start page and real battles | `npm run pictures`, after a change of the look | ✅ |
| `build/daily-puzzles.mjs` | Looks for puzzles of the day and writes a year of them, each proven; throws out what a change of the rules has broken; logic in `lib/daily-puzzles.mjs` | `npm run daily-puzzles`, about 20 a minute, when its test fails | ✅ |
| `build/unit-pages.mjs` | Pages for players: all fighters and who can become whom, from the pack; logic in `lib/unit-pages.mjs` | `npm run unit-pages`, after a change of units, prices or merges (a test notices) | ✅ |
| `lib/browser.mjs` | `withPage`: drives a headless Chrome, for other scripts; `frame()` for a page inside of another | – | ✅ |
| `build/shot.mjs` | Headless screenshot as a phone, `mini` included; reports page errors. `--tap x,y`, `--drag x,y,x,y` (`--hold`: without letting go), `--pinch x,y,factor`, `--run <js>`, `--lang`; `?fixture=` from phase 2 | `npm run shot -- "#story=mini" --width 844` | ✅ |
| `agent/play.mjs` | Goes through the running app by the names of its buttons, or by keys (`^Tab`), `+name=value` sets a setting: whole flows, with texts and screenshots on the way | `npm run play -- "#story=mini&world=yard" "Spiel starten" "!" =yard`; `--built` plays `dist/` | ✅ |
| `agent/touch.mjs` | Goes through the screens on small phones and lists buttons that are too small, stick out, lie under something or have cut off text | `npm run touch -- [--only camp] [--sizes 568x320] [--shots]` | ✅ |
| `agent/figures.mjs` | Picture of the figures of a story, places included, large: from six sides, or with `--clip` in the moments of a movement | `npm run figures -- [--only league.dockhand] [--clip strike]`, 3D models: `--story arena --only orcs.troll` | ✅ |
| `agent/skits.mjs` | The scenes of the title screen, and those before a battle (without the armies), as pictures: one row for each scene, one column for each moment | `npm run skits -- [chase keg] [--many 6] [--times 1500,3000]` | ✅ |
| `agent/effects.mjs` | Single moments of a battle in 3D as one picture, without playing: hit, shot, blast, barrel, spill, smoke, hourglass, oil, heal, shield, poison, rout, walk, giving up, rest, fire, engine, boom, spin, cart, toss, bridge, avalanche, raft, geyser, sink, sinkgone, sinkpull, mirror, bees, flood, bounce, topple, banner, darkness, weapons, fear, broken | `npm run effects -- shot barrel --by humans.archmage.3 --times 0.2,0.5` | ✅ |
| `agent/release-push.mjs` | Push main + tag, wait for the Pages run and the live version | `node scripts/agent/release-push.mjs [--dry-run]` | ✅ |
| `agent/battle-text.mjs` | Battle from `test/fixtures/battles.ts` as ASCII board + event list, own moves with `--do`, `--ai` lets the AI play; replaces most screenshots; logic in `lib/battle-text.mjs` | `npm run battle -- <fixture> [--turns 3] [--do "2,2 d1 end"]` | ✅ |
| `agent/sim.mjs` | AI vs. AI in bulk: win rates, length, damage per unit; win rates per map, `--map` plays only one; `--set` tries other values without touching the pack, `--luck` another amount of luck; `--versus` compares two levels or search budgets; `--sides` and `--tier` choose factions and tier; `--practice` plays the practice battles rashly and well; logic in `lib/sim.mjs` | `npm run sim -- [--story great-ebb] [--battles 80]` | ✅ |
| `agent/lessons.mjs` | AI vs. AI in the practice battles of a story, or in those of its campaigns: won, rounds, and how often what they teach happens | `npm run lessons -- [--story arena] [--games 20] [--level easy] [--player hard] [--only hill,hook] [--campaign [--visits 2]] [--seconds 50]` | ✅ |
| `agent/realm.mjs` | AI vs. AI through the act of a campaign that is a map: what is held, built and hired when the enemy comes, and how often each battle is won | `npm run realm -- [--games 10] [--level hard] [--player normal] [--only king-riders] [--log] [--seconds 50]` | ✅ |
| `agent/puzzles.mjs` | Tries every way through the puzzles of a story: ways to win, right first turns, what they make use of; `--line` prints a solution, `--find <map>` looks for new ones, `--obstacles gong,keg` with these on that ground; `--need squadBounced` only those that cannot be solved without it; logic in `lib/puzzle.mjs` | `npm run puzzles -- [--only <id>] [--line] [--find riddle-ice --seconds 40]` | ✅ |
| `agent/ladder.mjs` | AI vs. AI in the battles of a ladder (`--boards`: only show their boards as text), each with the army somebody would have by then: won, rounds, the longest, slowest command, how often something happens (`--count`); logic in `lib/ladder-sim.mjs` | `npm run ladder -- [--steps 1,12] [--faction orcs] [--player normal] [--games 2] [--veteran: everything unlocked] [--habit many] [--dare 1] [--talent brawn] [--merge] [--gear] [--wagers: how often each is won by chance] [--way: always the other way] [--division 2: after the last battle] [--law flood: only this one] [--plan storm: always this one]` | ✅ |
| `agent/onslaught.mjs` | AI vs. AI in the onslaught of a ladder with the army one begins with: waves reached, rounds, commands, slowest command | `npm run onslaught -- [--games 4] [--faction orcs] [--player normal] [--seed 1]` | ✅ |
| `agent/thinking.mjs` | How long the AI thinks at each place of a ladder: median and slowest command, the slowest place first | `npm run thinking -- [--place war-camp] [--commands 40]`, after a new thing on the board | ✅ |
| `agent/peoples.mjs` | AI vs. AI, every faction of a ladder against every other one with the same roles: percent won per pairing, in all and per size; `--faction` only the pairings of one, `--count` how often each causes certain events, `--tune` tries other values in all ranks; logic in `lib/peoples.mjs` | `npm run peoples -- [--games 8] [--faction dwarves] [--sizes skirmish,fray] [--tune dwarves.health=+8%] [--level normal] [--seed 1]` | ✅ |
| `build/models.mjs` | Packs the parts, things and movements that stories use from the downloaded model packs (`docs/ASSETS.md`) into `look/kit.bin`; `--colours` lists the colours of each part; logic in `lib/glb.mjs` and `lib/kit.mjs` | `npm run models -- --from <folder>` | ✅ |
| `build/sounds.mjs` | Makes the sounds of a story from downloaded packs (`docs/ASSETS.md`): cut, mixed, equally loud, MP3; needs ffmpeg; logic in `lib/sound-mix.mjs`, and `lib/sound-make.mjs` for those that are only worked out | `npm run sounds -- [--from <folder>]` | ✅ |
| `build/music.mjs` | Makes the music of a story from finished pieces: silence cut, equally loud, small MP3; needs ffmpeg | `npm run music -- --from <folder>` | ✅ |
| `agent/world.mjs` | Whole games on a world map, AI vs. AI: does every game go on, how far does each faction get; `--log` shows every command of one game with the reason; logic in `lib/world-sim.mjs` | `npm run world -- [--days 30] [--games 8] [--versus hard] [--set id.value=n] [--log]` | ✅ |
| `lib/threads.mjs` | Spreads independent jobs over all cores, for `sim` and `world` | – | ✅ |
| `agent/replay.mjs` | Play an exported save again from its last morning: first command the rules refuse, or first difference in the state; `--events` lists what happened; logic in `lib/replay.mjs` | `npm run replay -- <file>` | ✅ |
