# Roadmap

`[x]` done · `[ ]` open. One agent session takes one package: a group of items under a
**Package** line, otherwise a single item. § without a file name =
[ARCHITECTURE.md](ARCHITECTURE.md), GD = [GAME_DESIGN.md](GAME_DESIGN.md),
Ebb = [stories/great-ebb.md](stories/great-ebb.md). Agents tick items in skill `session-end`.

**Order:** biggest risk first. Whether the battle is fun decides about the whole game, so it comes before the world map.
Every phase ends with something playable, a green `npm run check` and an exit question. If the answer is no, the phase
goes on instead of the next one starting.

## Phase 0 – Foundation

- [x] Game design, architecture, roadmap
- [x] `AGENTS.md`, `CLAUDE.md`, skills, helper scripts
- [x] Decisions on public repo, license and name (D10–D12)
- [x] `LICENSE`, short `README.md`
- [x] Maintainer: set the repository to public

## Phase 1 – Skeleton, live on the web → v0.1

*You open the web address on the Mac, move around an empty hex map and can do so offline too.*

- [x] `package.json`, `tsconfig.json`, Vite, Biome with import rules (§4), `.gitignore`; `npm run dev`, `check`, `build`
- [x] `core/hex.ts` and `core/rng.ts` with tests
- [x] Story packs (§7): types in `src/story/`, build to JSON, loading; skeletons `stories/great-ebb` and `test/fixtures/stories/mini`

**Package 1 – check and map**

- [x] `check-stories.mjs`, including the search for story names in `src/`
- [x] Phaser scene with a hex map from the story, colours and terrain from its `theme.ts`: pan, zoom, pick a hex with mouse and touch

**Package 2 – interface**

- [x] HTML layer over it: `el()`, `t()` with `de` + `en`, title screen, colours as variables
- [x] `npm run shot`: headless screenshot

**Package 3 – delivery**

- [x] Service worker, manifest, icons; `stamp-sw.mjs`; settle the Content Security Policy (§14)
- [x] `ci.yml`, `pages.yml`, `dependabot.yml`; `check-size.mjs`, `release-push.mjs`

**Afterwards**

- [x] Maintainer: switch the source of Pages from the branch to GitHub Actions; release v0.1.0

**Exit:** does it run offline on the Mac and on one phone? Does the same build show `mini` with a different look?

**Accepted** by the maintainer on 2026-12-23: v0.1.0 runs offline on the Mac and on a phone.

## Phase 2 – The battle → v0.2

*One battle, Harbour League against Deepfolk, against a serious AI. No world map.*

- [x] `apply`, commands, events, battle state; initiative, move, attack, counterattack (§5, GD §6)
- [x] `npm run battle`: battle as ASCII text
- [x] Terrain: height, water, cover, flanking, zones of control
- [x] Catalogue of abilities: pull, push, change terrain, shield, heal, poison (§7.2)
- [x] Ebb: units at tiers 1 and 2, four lines for the Deepfolk, three for the League; all battle tests also run with `mini`
- [x] Ebb: Gunner → Cannoneer; first area damage and reloading for the catalogue (skill `gameplay`)
- [x] Ebb: one hero each with 2 spells, paid with spell power
- [x] `session` interface with the local session (§5.1); view and interface use nothing else
- [x] Battle scene: board, tokens, order bar, exact preview; two players on one device until there is an AI
- [x] `director`: events as animation, speed, skip
- [x] Battle AI in a worker (§6); `npm run sim`
- [x] Tilted view of map and board, height as raised columns, turns in steps of 60° (D21)
- [x] Battle difficulty: four levels through search budget and error rate, chosen before a battle (GD §7), as is a second player on the same device
- [x] Hardest battle level: plays three turns of the enemy ahead (61 to 39 % against the search of `hard` without mistakes, 160 battles)
- [x] Hint button: shows what the strongest AI would do with this turn, as a preview
- [x] Values on the tokens (health, armour, range); tapping a squad shows where it can go and strike in its next turn
- [x] Undo a move, until the squad does something else
- [x] 15 % luck on damage, on trial; the preview names both ends (D23, GD §10)
- [x] Automatic: hand the own side to the AI during a battle and take it back (GD §6)
- [x] Turns end by themselves once nothing is left to do; coloured hexes for moves, a bow for ranged squads
- [x] Wait, defend, retreat (GD §6)
- [x] Battle report: up to three turning points, and what would have been better (GD §7)
- [x] The AI leaves a hopeless battle: 8 instead of 11 rounds (GD §6)
- [x] White flag: squads that give up show it, so the end of the battle explains itself
- [x] 6 puzzle-like practice battles that double as a tutorial: flanking, distance, holding a gap, height and cover, push and pull off a cliff, area damage and order
- [ ] Balance: win rates 45–55 % between the factions. Reached on average (54 to 45 %), 8 rounds too; open: the gap between dry and flooded ground

**Exit:** does the maintainer still want to play another one after 10 battles? Answer GD §10, question 1.

## Phase 3 – The world map → v0.3

*Explore, build, recruit and fight against neutral guards and the Drowned. No rivals yet.*

- [x] World state with `controllers` (§5.1), rounds, hero movement with pathfinding, fog of war and `viewFor`
- [x] A hand-made map of 40 × 30 with regions and outposts
- [x] Resources by role, income, upkeep
- [x] City: slots, buildings, recruiting; city screen in HTML
- [x] Heroes: experience, skill choice; squads: experience, evolution (names for squads: later)
- [x] World map → battle → back, with losses, routed squads and returning heroes
- [x] Rule modules (§7.2); first module: terrain cycle. Ebb: tide calendar, flooding
- [x] Neutral guards who hold places, with a reward
- [x] Places to find with choices; module: neutral spawns (Ebb: wrecks after the tide, held by the Drowned)
- [x] Saves: IndexedDB, 10 turns back, export and import, first migration test; `npm run replay`
- [x] Readings in the game: frame rate, answers of the AI, storage (switch on the title screen)
- [ ] Check frame rate and storage on a real iPhone and Android phone (§2 "Reconsider if")

**Exit:** does the flood lead to interesting plans (GD §10, question 3)? Do saves survive a week on the iPhone?

## Phase 4 – Rivals → v0.4, first complete game

*A whole game against one to three AI factions that explore, build and attack.*

- [x] Faction turns one after another, including an attack in the middle of a rival's turn; heroes fight each other, cities change hands
- [x] World AI: expand, build up, defend
- [x] World AI: attack, retreat, plan with module forecasts
- [x] World difficulty: four levels for AI and economy, set separately from the battle level when a game starts (GD §7)
- [x] Show rivals' turns: what they do in sight, and lines in the log
- [x] Slimmer interface: map and board fill the screen, figures are carried or sent with two taps, an arrow marks whose turn it is
- [x] Scout reports, rumours
- [x] War, truce and peace with visible reasons
- [x] Quick battle with forecast
- [x] Time limit per turn for people, can be set or switched off; when it is up, the AI finishes the turn (GD §10, question 5)
- [x] Hot seat: choose person or AI per faction, handover screen, battle between two people (§5.1, GD §4.8)
- [x] Victory by domination, defeat, end screen
- [x] Free cities and garrisons that keep up with whoever attacks them (GD §4.2)
- [x] Offer of surrender
- [x] AI vs. AI over whole games: every game ends, none crashes (`npm run world`)

**Exit:** does the maintainer finish a game voluntarily? Are defeats understandable? GD §10, question 4.

## Phase 5 – Breadth and balance → v0.5 to v0.8

First the second story, because errors in the pack format get more expensive with every faction:

- [ ] Maintainer: topic of the second story (§16); then its design document
- [ ] Second story, small: 2 factions, 1 map, own look. Every change it needs in `src/` is made generic
- [ ] Story choice on the title screen, download and offline storage per story

Then the first story in full:

- [x] Salt Order: salt lines (ability `barrier`), four units of tier 1, two single battles
- [x] Salt Order: figures, tier 2, two heroes with spells, skills, buildings, a start on the drawn map "Three Banners" for all three factions
- [ ] Salt Order: tier 3 with forks and four extensions. Without it the Order falls behind after about day 20: out by day 50 in 5 of 12 games on Three
  Banners (seeds 1–12), League 1, Deepfolk 2. Then measure again; most of these games also last longer than 50 days
- [ ] Salt Order: battles against the Deepfolk and the League. Tier 1 with heroes (64 battles, seed 2000): 66 and 39 %, on dry ground 81 and 22 %, on flooded
  50 and 56 %. No single value moved only one of them; belongs to the balance of dry against flooded. Battles take 9–11 rounds (goal 5–8)
- [ ] Crests for all factions (Ebb §5): nothing in the engine draws one yet
- [ ] Reefgrowth: units, buildings, growth, split and merge, AI weights
- [x] Tier 3 with forks for the League and the Deepfolk (the other factions bring theirs along)
- [x] Balance of the factions on the world map: 11 to 8 for the League with 13 open (32 games, seeds 1–32, 50 days); before the heroes for hire marched
  closer to each other it was 15 to 6. Measure again after every change of values
- [x] Something to spend on later: tier 3 and a second hero for hire. AI games now end by day 33 (median) with 1000–5000 gold left
- [x] Tribute, trade
- [ ] Alliances: there is a map with three factions now (Three Banners)
- [x] Victory condition: ritual (Ebb: Tidal Heart)
- [x] Map generator from a seed, with a fairness check of start positions
- [x] Tune the four levels for world and battle. Each beats the one below. Whole games won: normal 11 to 0 against easy, hard 7 to 3 against normal (16 games each),
  hardest 30 to 15 against hard (64 games). Battles (80 each): 65, 56 and 58 %. Mixing needs no values of its own: the battle level counts only against a person
- [x] Balance of the factions at the upper levels: the harbourmaster marches 12 instead of 11. League to Deepfolk in 32 games each (seeds 1–32, 50 days):
  normal 12 to 11 (before 11 to 8), hard 8 to 9 (before 7 to 12), hardest 10 to 12 (before 8 to 14)
- [ ] Final artwork for Ebb (Ebb §5; figures for all three tiers of the first two factions are done), `docs/ASSETS.md`
- [x] Sound and music (D44, D63)
- [x] Full keyboard control, contrast, reduced motion (§11)

Playing together over the network (§5.1, GD §4.8), done early on the wish of the maintainer (2026-12-27):

- [x] Server in Go (`server/`): deliver the game, codes, seats, a log for each game, without a time limit; Go tests with several clients
- [x] Free battles between two browsers (`session/online.ts`), going on after a reload, a restart of the server and an update
- [x] List of all own games, invitations, changing between games from within a battle, the same person on another device
- [x] Programs with the game inside for macOS, Windows and Linux, attached to the release; title screen and `docs/SERVER.md`
- [ ] Maintainer: try it on real devices, Mac as server, iPhone and Android phone as players; firewall prompts, "Open Anyway" on macOS, a Windows computer
- [x] Settings of the server on a page of its own: home network or internet, password, number of games; QR codes for the server, an invitation and another device (D101, D102)
- [x] Rematch: the same two, the same armies, another board; whoever asks second gets the game that is there
- [ ] Games on the world map (hiding what the other side must not know)

**Exit:** GD §10, question 5. Have at least 3 people who are not the maintainer finished a game? Do both stories run without story-specific code in `src/`?

## Phase 5b – The Arena: nothing but battles → v0.16

Asked for by the maintainer on 2026-12-24. The world map pauses: it stays playable, but gets nothing new until the battles are fun. Since 0.32.0 it is out of the game (D83).

- [x] Obstacles (barrels to kick, walls against shots, crates, pillars) and chasms to push enemies into (GD §6)
- [x] Battles in three dimensions with free models (D40, D41)
- [x] Story "The Arena": six factions with five roles in three ranks, seven wide boards
- [x] Ladder: from one squad to twelve, one joins before each battle, ranks by experience
- [x] Battlefield turns freely, nothing gets dark when zoomed out
- [x] Sound of battle (D44)
- [x] Four more roles for each faction, unlocked by victories (`docs/stories/arena.md` §1)
- [x] Decide about Unity: we stay with three.js (D46)
- [x] Look L1: light from the surroundings, contact shadows, switch for the picture (`docs/LOOK.md` §2)
- [x] Look L2: metal, grain, a mood for each board (D50)
- [x] Look L3: particles and halos (D49)
- [x] Look L4: weight of a blow, camera, livelier figures
- [x] Look L5: real glow, on trial with "Picture: rich"
- [x] The glow stays, only with "Picture: rich" (decided by the maintainer on 2026-12-30, `docs/LOOK.md` §2)
- [x] Gems step 1: recruiting and rising for gems, one of two talents, harder battles for more, 10 fighters at most (`docs/stories/arena.md` §6)
- [x] A new board for each battle, the same for both sides (`docs/stories/arena.md` §2)
- [x] Gems step 2: levels, a team that stays, leagues without an end (`docs/stories/arena.md` §6, D51)
- [x] Fighters can be let go for half of their price (`docs/stories/arena.md` §1)
- [x] Gems step 3a: a third talent on the third rank (`docs/stories/arena.md` §3)
- [x] Gems step 3b: two fighters merge into a colossus (`docs/stories/arena.md` §6)
- [x] Three gifts in battle: rouse others, ward off hits, gather force (D104)
- [x] Masters, legends, titan: merging over three more tiers (D105)
- [x] Talent points and a talent tree from level 5 on (D106)
- [x] Enemies with merged fighters from the second league on, merged fighters in free battles, two lessons about them
- [x] Experience for deeds, not only for standing
- [x] Levels by experience alone, with a choice at each (D108)
- [x] Late battles: rage from round 10 on, at most 18 rounds instead of 30
- [x] Family tree: who has become whom, and all ways to merge as pictures
- [x] Equipment between the battles (`docs/stories/arena.md` §7, D53)
- [x] Traps that somebody sets (GD §6, D54)
- [x] Levers that change the ground (GD §6, D55)
- [x] Bosses (GD §6, D56, `docs/stories/arena.md` §8)
- [x] A second currency that only bosses bring, for pieces with abilities (`docs/stories/arena.md` §9)
- [x] Decide about an Android app from the same code (`docs/UNITY.md` §5, step 2): none for now, neither for iOS, and still no Unity (maintainer, 2027-01-02)
- [x] Ground that hurts: spikes to push enemies into (GD §6)
- [x] Fire that stays on the ground (GD §6, D52)
- [x] Room for code: only the parts of Phaser in use, loaded on demand (D57)
- [x] The ground breaks around a boss below half health (D58)
- [x] Free battles, also for two people on one device (`docs/stories/arena.md` §1)
- [x] Fighters have names and remember their deeds (D59)
- [x] Slippery ground, and the frozen lake (GD §6)
- [x] Ground that heals once, and the healing springs (GD §6)
- [x] The stone circle: battles that are won by holding the middle (GD §6, D60)
- [x] The edge of the board closes in, since 0.30.0 from round 10 on (GD §6, D61)
- [x] Battle of the day, the same for everybody, with a result to pass on (`docs/stories/arena.md` §1, D62)
- [x] Earlier armies and their best fighters stay in a chronicle (`docs/stories/arena.md` §1)
- [x] Music, one piece for each faction (D63)
- [x] Line-up: the player puts the own squads in place before a battle (GD §6, D64)
- [x] Rivals: enemies with a name who come back; taken out again on 2026-12-26, the maintainer does not need them (D65)
- [x] Practice: six lessons for kegs, chasms, ice, levers, hills and hooks (`npm run lessons`)
- [x] Badges: goals within one battle, kept by the device (`docs/stories/arena.md` §1, D66)
- [x] Hills on the boards, and the heights (`docs/stories/arena.md` §2)
- [x] Music and sounds each have a volume, in the camp and in the battle menu
- [x] An army of your own in free battles (GD §6, `docs/stories/arena.md` §1, D71)
- [x] A law for each league (GD §6, `docs/stories/arena.md` §1, D70)
- [x] Two ways to the next battle: another place, another faction (GD §6, D69)
- [x] Wagers: a gem on doing more than winning (GD §6, `docs/stories/arena.md` §1, D68)
- [x] Ground that gives way, and the rotten walkways (GD §6, `docs/stories/arena.md` §2)
- [x] Chests in the middle of the board, for whoever wins (GD §6, D72)
- [x] Gates that lead across the board, and a place for them (GD §6, D73)
- [x] Orders: each faction has one, once in a battle (GD §6, D74)
- [x] Onslaught: one army against eight waves, with a record for each faction (GD §6, D75)
- [x] Challenge: a free battle passed on to a friend as a link, with the result to beat (GD §6, D76)
- [x] Spiked posts: obstacles that hurt whoever is shoved against them (GD §6)
- [x] Currents that take somebody along, and the rapids (GD §6, D77)
- [x] A second order for each faction, chosen before the battle (GD §6, D78)
- [x] Boons between the waves of the onslaught, one of three to choose (GD §6, D79)
- [x] Puzzles: win in one round, checked by a program (GD §6, D80)
- [x] The camp has a menu instead of one long page, asked for by the maintainer (GD §6)
- [x] A page for each fighter, with the tree of talents and the equipment
- [x] Decisions in the camp can be taken back until the next battle (D82)
- [x] The three altars: a place with three circles to hold (GD §6, D81)
- [x] Three more laws for the leagues: flood, gold rush, war cries
- [x] Six more puzzles, with a river and with rotten planks
- [x] The world map is out of the game, asked for by the maintainer (D83)
- [x] Three more plans of the enemies and three more laws: storm, sappers, fortress; weariness, hush, palisades
- [x] Ground that changes by itself and the clockwork, and the icy river (GD §6, D88)
- [x] The Great Ebb rests, without single battles and practice, and Phaser with it, asked for by the maintainer (D87)
- [x] Animations at 1× on large screens too, asked for by the maintainer
- [x] A tap on a free hex tells what its ground is like, asked for by the maintainer (GD §6)
- [x] The place of a battle is drawn for each game and league (GD §6, D84)
- [x] Enemies with a plan, and laws for a single battle (GD §6, D84)
- [x] Stones that fall from the sky, the starfall and a law with them (GD §6, D85)
- [x] Captains whose fall decides the battle, and the throne court (GD §6, D86)
- [x] Gusts that move everybody, and the windy ridge (GD §6, D89)
- [x] Reserves that come from the flank, and the crossroads (GD §6, D90)
- [x] Three more plans and three more laws: trappers, swarm, old guard; gale, late riders, hill country
- [x] Practice: four more lessons for spiked posts, currents, gates and captains; a single battle can have captains too
- [x] Practice: four more lessons for wind, spikes in turn, captives and burning wood
- [x] Six more puzzles, with two pairs of gates, water under ice and a lever behind a gate
- [x] Grounds with a surface of their own, patches of colour, flowers, high bushes and drifts, asked for by the maintainer (LOOK §2, L6)
- [x] Chests say what they are good for: beside one, when it is opened and afterwards, asked for by the maintainer; none in free battles, where nothing can be won
- [x] From high ground an attack at a distance goes one hex further, asked for by the maintainer (GD §6)
- [x] Captives who fight for whoever frees them, and the dungeons (GD §6, D91)
- [x] Mist that comes and lifts and shortens every shot, and the misty moor (GD §6, D92)
- [x] Three more plans and three more laws: lookout, raiders, jailers; fog, prisoners, machinery
- [x] Wood burns down and sets fire to what is around it, and palisades, asked for by the maintainer (GD §6)
- [x] Engines that whoever stands beside them can fire, and the arsenal (GD §6, D93)
- [x] Undergrowth that spreads and burns down, and the wild garden (GD §6, D94)
- [x] Three more plans and three more laws: besiegers, thornkeepers, mirror image; siege, crowned heads, drumbeat
- [x] Practice: four more lessons for ballistas, brambles, mist and rotten boards
- [x] Six more puzzles, with ballistas and with brambles that burn
- [x] A small stage on the title screen: eight scenes with figures of the Arena (D95)
- [x] Gongs that throw everybody around away, and the temple of gongs (GD §6, D96)
- [x] Banners that make whoever stands beside them strike harder, and the field of banners (GD §6, D97)
- [x] Three more plans of the enemies (gong ringers, standard bearers, skaters) and three more laws (resounding, raised banners, open gates)
- [x] Four more lessons: the gong, the banner, the springs and the webs
- [x] Six more puzzles, three with gongs and three with war banners
- [x] Pots of poison that are kicked and shot at like kegs, and the witch's kitchen (GD §6, D103)
- [x] Three more plans of the enemies (poison brewers, gatekeepers, web spinners) and three more laws (witches' brew, cobwebs, wilderness)
- [x] Four more lessons: the cauldron, the wall, the row of kegs and the bridge
- [x] Six more puzzles that need two things together
- [x] Seven more scenes on the title screen, fifteen now
- [x] Five badges for merging, warding and great blows, two puzzles with rousing, a lesson against a ward; harder leagues from the eighth on
- [x] Overview for players, made from the data: who can become whom, in every faction (`docs/stories/arena-units.md` and `.de.md`)
- [x] The switched-off world map no longer takes room in the built game: 317 instead of 343 KB (D109)
- [x] Boulders that hit harder the longer they roll, and the quarry (GD §6, D110)
- [x] Runes with a gift for whoever rests on them, and the field of runes (GD §6, D111)
- [x] Three more plans of the enemies (quarrymen, rune hunters, wellkeepers) and three more laws (rolling stones, rune magic, trenches)
- [x] Four more lessons (boulders, red and golden runes, craters) and six more puzzles with boulders
- [x] The overview "Who becomes whom?" in the camp as well, for every faction, asked for by the maintainer (`kindsPage.ts`)
- [x] Chain reactions, suggested by the maintainer: water puts out fire and carries lightning, ice melts, blasts bring down rotten ground; the thunder ponds, storm callers and the cloudburst (GD §6, D112)
- [x] Relics: one of three for the whole army, before battles 4, 7 and 10 and in each league, suggested by the maintainer (arena.md §6, D113)
- [x] The board from above (button and key V), and the tally of a tournament with titles, suggested by the maintainer (`eye.ts`, `ladderTally.ts`)
- [x] Leaders announce a blow every other round, suggested by the maintainer (GD §6, arena.md §8, D114)
- [x] Puzzles that players build, solve and pass on with a link, suggested by the maintainer (GD §6, D115)
- [x] Room in the budget for code: unused shaders of three.js are left out, 317 instead of 329 KB (D116)
- [x] Once in a battle the last turn begins anew, suggested by the maintainer (GD §7, D117)
- [x] Battles as files: save one at its end, pass it on, watch it turn by turn and take over at any point (GD §7, D118)
- [x] Armies chosen in turn before a free battle, against the AI or a second person, suggested by the maintainer (GD §6, `ladderDraft.ts`)
- [x] Measured: wet currents and breaking planks (D112) make no place harder or easier (arena.md §2)
- [x] The red pit (`fierce`, D119) and the grove of the healing trees (`soothes`, D120), with three plans and three laws
- [x] Four more lessons (red sand, healing tree, pond, announced blow) and six more puzzles with red sand and ponds
- [x] README like the start page of the game, with pictures made by `npm run pictures`, asked for by the maintainer
- [x] A tutorial that nobody has to play: one battle, eight steps, offered once to whoever is new, asked for by the maintainer (D121)
- [x] The ice cellar (`blast.to`, D122) and the lodestone rocks (`booms.pulls`, D123), with three plans, three laws, four lessons and six puzzles
- [x] Something to look up in the game: rules, grounds, obstacles and abilities, made from the pack (D124)
- [x] `npm run peoples`: every faction against every other one; values of all six brought together, from 14–72 % to 47–57 % (arena.md §3)
- [x] What only one faction can do, asked for by the maintainer, one package each (arena.md §5): stun (D125) and rock walls (D126) for the dwarves, the vampire of the necromancers (D128)
- [x] … the bloodlust of the orcs (D129)
- [x] … raising the fallen and calling demons, one rule for both (D130)
- [x] … darkness of the dark elves (D131), fear of the orcs (D132), demons walk through fire (D133)
- [x] … courage of the humans, without chance (D134), and weapons of flames and frost (D135)
- [x] Six lessons and six puzzles for what only one faction can do (arena.md §2)
- [ ] More that only this mode can do (`docs/stories/arena.md` §5), after the maintainer has played it
- [ ] The Great Ebb in three dimensions as well, if the maintainer likes the look
- [x] 1.6.0: shapes of their own for roles and for those who have merged (D138), the saved game goes along to another browser (D137)
- [x] 1.7.0: scenes on the battlefield before a battle (D139), the tideway with a lesson, four puzzles with lodestones and a gong, the AI uses fear and darkness
- [x] Things on the battlefield that push further, chosen by the maintainer on 2026-12-28: a mushroom that throws back whoever is shoved against it, columns that fall over like dominoes (D140), the mushroom ruins and two lessons
- [x] Oil kegs: slippery, and the smallest fire sets all of it alight (D141), and the oil mill
- [x] Steam where fire reaches water (D142)
- [x] Turntables (D143) and the turning works
- [x] Dams and dry river beds (D144), and the dry valley
- [x] Four lessons with oil, steam, turntables and dams, each measured with and without the thing
- [x] Nine puzzles that need a turntable, oil or a dam. None with steam: it only hampers the enemy's turn, which a puzzle does not have
- [x] Three plans and three laws with oil, turntables and dams, each measured
- [x] All six factions against each other once more, 749 battles: nothing to change (arena.md, "Balance between them")
- [x] Six puzzles that need a mushroom or a column (`npm run puzzles -- --need`), and the search through all puzzles three times as fast for the slowest
- [x] Figures with more detail, asked on 2026-12-28: the humans as a sample, with finer additions (`look/finery.ts`) and painted edges and hollows (`painted`, LOOK.md L7)
- [x] Room in the code: 332 KB instead of 347, menu texts packed and more of three.js left out (D145)
- [x] The same for the dwarves (braids and rings in their beards) and the dark elves (silver spiders), pieces in `look/fineryPieces.ts`
- [x] The same for orcs (hides, teeth, war paint), undead (wrappings, rust, a light in the chest) and demons (chains, brass, embers), in `look/fineryWild.ts`. The maintainer liked the humans on the phone, where everything runs smoothly (2026-12-29)
- [x] Mine carts that follow their rails (D147), and the old mine. Chosen by the maintainer on 2026-12-29, like the next two
- [x] Seesaws (D148) and the fun fair
- [x] Beehives (D149) and the bee garden
- [x] Three lessons, three plans and three laws with them, and six puzzles with carts and seesaws. None with bees: they sting in the enemy's turn, which a puzzle does not have
- [x] The AI knows what a seesaw can cost, and all six factions once more: nothing to change (arena.md, "Balance between them")
- [x] Rope bridges (D150) and the gorge. Chosen by the maintainer on 2026-12-29, like the next three
- [x] Avalanches (D151) and the snowy slope
- [x] Rafts (D152) and the lake
- [x] A beam of light with mirrors (D153), and the hall of mirrors
- [x] Four lessons, four plans and four laws with them, and nine puzzles. None with rafts: they drift once a round is over, which a puzzle does not have
- [x] The AI knows what bridges and slopes can cost and where rafts go, and all six factions once more: nothing to change
- [x] Black ground after the game was in the background for a while, reported by the maintainer (D155)
- [x] Room in the code: 324 of 350 KB, 345 before (D154). A new rule now counts once instead of twice
- [x] Dark elves in the misty moor win 20 % there. Decided by the maintainer on 2026-12-30: it stays, a place need not suit everybody
- [x] Geysers (D156), the geyser field and a lesson. Chosen by the maintainer on 2026-12-30. No puzzle: they blow once a round is over, which a puzzle does not have
- [x] Quicksand (D157): whoever ends a turn in it sinks, slower at first, then stuck, then lost, and a friend beside them can pull them out. With a place and a lesson. Chosen by the maintainer on 2026-12-30
- [x] Plans and laws with geysers and quicksand, and three puzzles in which somebody has to be pulled out
- [x] Seen on the figures and in the order: how much more or less damage somebody does just now. Wish of the maintainer on 2026-12-30

A mixed ten, chosen by the maintainer on 2026-12-30:

- [x] Room in the code: 331 of 350 KB, 338 before (D168)
- [x] Puzzle of the day, easy on Mondays to tricky on Sundays, found and proven by a program, a whole year of them (D169)
- [x] A gate as goal in tournament, leagues and free battles, with a place: the castle gate (D170)
- [x] A banner as goal there, with a place: the war camp (D170)
- [x] A new thing on the board, with a place and a lesson: the smoke pot
- [x] Another one, with a place and a lesson: the hourglass, which reverses the order (D171)
- [x] Plans and laws with them: smokers and clockmakers, thick air and borrowed time. None with a gate or a banner: a law holds for both sides
- [x] New puzzles: three with a gate, and the search finds more (`npm run puzzles -- --gate`)
- [x] New scenes before a battle: four, with hourglass, smoke pot, banner and boulder
- [x] The AI and the balance of all six factions once more: 46 to 57 %, no value changed; in the war camp the AI thinks a fifth as long

The next mixed ten (2026-12-30):

- [x] Orcs against humans, measured alone (`npm run peoples -- --faction orcs --against humans`): 63 %, within the goal, no value changed
- [x] The AI turns an hourglass a third as often and is as strong as before
- [x] Puzzles of the day that were missed can be made up for, a week long
- [x] A new thing on the board, with a place and a lesson: the trading stone
- [x] Another one, with a place and a lesson: the bomb with a fuse (D172, D173)
- [x] Plans and laws with them: traders and fuse lighters, open market and short fuse
- [x] Puzzles with them: four with trading stones. A bomb goes off when the round ends, and a puzzle is over by then
- [x] Sounds of their own for fuse, bomb, smoke pot, hourglass and trading stone, worked out by a script
- [x] New scenes on the title screen: four, with bomb, trading stone, hourglass and smoke pot
- [x] How long the AI thinks at every place (`npm run thinking`, at most 0.54 s), and the balance of all six factions: 44 to 56 %, no value changed

Another mixed ten (2026-12-31), while the campaign waits to be played by the maintainer:

- [x] The map of the campaign on small phones and in WebKit: more height for the map on a phone on its side, the bar of the rounds no longer looks full in Safari. `npm run touch` and `check-browsers.mjs` know the map now
- [x] Badges for the campaign: seven, with the names of its endings hidden until they are reached (`core/campaignBadges.ts`)
- [x] A new thing on the board, with a place and a lesson: the voodoo doll
- [x] Another one, with a place and a lesson: the totem that changes sides (D178)
- [x] Plans and laws with them: puppeteers and pole guards, pins and needles and contested ground
- [x] Puzzles with them: three with dolls, one with a totem
- [x] Sounds of their own: a needle and a squeak, two drums and a choir
- [x] New scenes: two on the title screen (the needle, mine!) and two before a battle, with doll and totem
- [x] How long the AI thinks (at most 0.54 s, 0.22 s at the new places), and the balance of all six factions once more: 44 to 55 %, no value changed
- [x] `docs/STATUS.md` short again, 3 KB instead of 52: what the maintainer could try is in `docs/PLAYTEST.md`, what lies where in `docs/CODEMAP.md`

One more mixed ten (2026-12-31):

- [x] A new thing on the board, with a place and a lesson: the snowball that grows (D179)
- [x] Another one, with a place and a lesson: the sleeping dragon that noise wakes up (D179)
- [x] Plans and laws with them: snowballers and dragon keepers, snowball season and light sleepers
- [x] Puzzles with them: three with a dragon, two with snowballs
- [x] Sounds of their own: snow that crunches and falls apart, a snore and a roar
- [x] New scenes: two on the title screen (rolling, hush) and two before a battle (the camp fire, downhill)
- [x] The second act of the campaign checked for mistakes, in the code and in the browser: two found, and a walk of its own as a test
- [x] The map of the second act painted like the battlefields (wish of the maintainer)
- [x] On that map: places in the colours of their people, roads that are faster, and a march that explains itself (wish of the maintainer)
- [x] Room in the code: 360 → 355 KB (D182)
- [x] How long the AI thinks at every place: 0.63 s at most (turning works), 0.29 s at the two new ones
- [x] The balance of all six factions: five between 49 and 55 %, the orcs 40 ± 12 and in a second measurement 57 ± 9, so nothing was changed

The next mixed ten (2026-12-31), with three wishes of the maintainer:

- [x] A new thing on the board, with a place and a lesson: the circus cannon (D183)
- [x] Another one, with a place and a lesson: the snapjaw, a plant that bites (D183)
- [x] Bandits on the map of the campaign, and whoever beats them has what they own (wish of the maintainer)
- [x] A people that wants to be rid of bandits before it joins (wish of the maintainer) (D184)
- [x] The enemy in other colours when both sides are of the same people, like two football teams (wish of the maintainer) (D185)
- [x] Bandits of their own: cutpurse, highwayman, trapper and chief, two of them with new rules (D186, wish of the maintainer)
- [x] Plans and laws with cannons and snapjaws: human cannonballs and gardeners, the circus is in town and green thumb
- [x] Puzzles with them: three with a cannon, two with a snapjaw
- [x] Sounds of their own (a shot with a slide whistle, teeth and a gulp), and new scenes: two on the title screen (the flyer, the loot), two before a battle (air mail, the gardener)
- [x] Room in the code: 359 → 358 KB. The easy sources are used up, the next one would be three.js itself
- [x] How long the AI thinks: 0.51 s at most (crossroads), 0.33 s at the hothouse. Balance: humans 45 ± 10, orcs 52 ± 10, the others between, so nothing was changed

Another mixed ten (2026-12-31), with a wish of the maintainer:

- [x] The map of the second act can be zoomed, out to the whole of it (wish of the maintainer)
- [x] A new thing on the board, with a place and a lesson: the jack-in-the-box, a boxing glove on a spring (D187)
- [x] Another one, with a place and a lesson: the scapegoat, which takes blows for whoever stands beside it (D187)
- [x] Plans and laws with them: toymakers and goatherds, surprise party and someone to blame
- [x] Puzzles with them: three with a box, two with a goat
- [x] Sounds of their own: a spring with a boing and a blow, and a bleat
- [x] New scenes: two on the title screen (unboxing, blame), two before a battle (the parcel, milking time)
- [x] The first and the third act of the campaign checked for mistakes, as the second one was: a battle that began again after it was won, and remarks of the fallen
- [x] The two updates that Dependabot has suggested: vite 8.4.6, upload-pages-artifact 5.0.1
- [x] Room in the code: 361 → 359 KB, all of it from the new vite. No menu text is unused
- [x] How long the AI thinks, at 29 of the places: 0.53 s at most (crossroads), 0.31 s at the goat farm, 0.16 s at the toy shop. Balance: all between 46 and 54 % (± 14), by themselves demons 48 ± 11 and dwarves 43 ± 11, so nothing was changed

Ten packages more (2027-01-01), while the towns of the campaign wait to be tried:

- [x] A new thing on the board, with a place and a lesson: the cake stand, a cake in the face costs a turn (D191)
- [x] Another one, with a place and a lesson: the wash tub, which washes a whole row away and leaves soap (D191)
- [x] Plans and laws with them: confectioners and bath attendants, cake fight and spring cleaning
- [x] Puzzles with them: five with tubs. None with cakes: a puzzle has no turn of the enemy that could be lost
- [x] Sounds of their own: cream in a face, and a tub with a duck in it
- [x] New scenes: two on the title screen (the last piece, the bubble bath), two before a battle (the birthday, wash day)
- [x] The new settlements of the campaign checked for mistakes, in the code and in the browser: the goat hid a price, and two buttons had the same name for screen readers
- [x] Both new things looked at on a real board, and all screens on two small phones
- [x] Room in the code: 367 of 375 KB, 366 before both things. Looked for unused texts, styles and functions: there are none
- [x] How long the AI thinks: 0.14 s at most in the pastry shop, 0.17 s in the bathhouse, 0.43 s at the crossroads. Balance: humans alone 46 ± 6 after 68 in the first three seeds, orcs and dwarves about 42 ± 10, so nothing was changed

Another ten (2027-01-01), a mixed one again:

- [x] A new thing on the board, with a place and a lesson: the boomerang rack, which hits everybody on a triangle (D192)
- [x] Another one, with a place and a lesson: the camp bed, a lot of health for a turn that is slept through (D192)
- [x] Plans and laws with them: boomerang throwers and sleepyheads, many happy returns and siesta
- [x] Puzzles with them: five with boomerangs, one of them with a keg as well. None with beds: whoever sleeps wins no turn
- [x] Sounds of their own: a whirl that goes away and comes back, and a snore with a whistle
- [x] New scenes: two on the title screen (it comes back, sweet dreams), two before a battle (the first throw, the alarm clock)
- [x] The workshop for puzzles checked for mistakes: seven pairs looked the same in its lists (geysers, rafts, slopes, dry beds, lamps, mirrors), now a sign says where they lead; its squares are wide enough on a small phone
- [x] All screens on a phone held sideways (667 × 375), which was left out last time: no findings
- [x] How long the AI thinks, the first 15 commands at each of 69 places: 0.28 s at most (thunder ponds), 0.13 s on the hunting ground
- [x] Balance of those who were weak last time, by themselves, 160 battles each: orcs 55 ± 8, dwarves 48 ± 8, so nothing was changed

Another ten (2027-01-01), a mixed one again:

- [x] What flies looks like what it is: boomerang, cake, boxing glove and the bolt of a ballista, no longer a glowing capsule
- [x] A new thing on the board, with a place and a lesson: the fishing rod, which pulls the first one in its line up to it (D193)
- [x] Another one, with a place and a lesson: the chilli pot, after which three attacks burn past armour (D193)
- [x] Plans and laws with them: anglers and chilli cooks, catch of the day and extra hot
- [x] Puzzles with them: five with rods
- [x] Sounds of their own: a line that whirrs out, and a gulp with what comes after it
- [x] New scenes: two on the title screen (the big catch, too hot), two before a battle (the old boot, second helping)
- [x] The onslaught checked for mistakes, 22 whole ones by the AI and in the browser: whoever left it lost all they had reached, and the button "Map" led to no map
- [x] The display of a battle split by topic, 826 lines into six files; 94 164 pictures of 225 battles are the same as before
- [x] Balance of the four not measured last time, by themselves, 130 to 160 battles each: humans 51, dark elves 52, demons 46, necromancers 49 (±8 to 9), so nothing was changed. How long the AI thinks at the two new places: 0.15 and 0.23 s at most

Asked for by the maintainer after playing (answers to `docs/PLAYTEST.md`, 2027-01-02). Each open one is a package of its own:

- [x] Scenes before a battle are seen as the board always is, without going nearer
- [x] Menus 20 % smaller on phones, and a size to choose (D194)
- [x] The title screen offers the Arena and the campaign; the other links of the Arena are sorted into two groups (D194)
- [x] Nobody understood how necromancers raise somebody: crossed bones on the board show where, and the texts say so
- [ ] Fire hurts for each burning hex that is walked through, not only where somebody comes to rest (`harmAt()` and `hurtByGround()` in `core/battle/effects.ts`; also preview, AI and reach), and all demons are immune to it (`firewalks` has only the fiend; it also lets them step from fire to fire, so immunity has to become a trait of its own). Then measure the demons
- [ ] Boards less alike on both sides: today each half is the other one turned (`board.ts`, D48). What counts has to stay fair, so measure attacker against defender
- [ ] Peoples that differ more in how they play
- [ ] Figures with more detail
- [ ] High ground matters little so far
- [ ] The AI rather avoids rotten planks, so luring it there is no use. Look at whether that is a problem at all

What needs no work: ten places in the army are enough, league rivals and "Against the odds" are of little interest, so nothing is built on them.

**Exit:** does the maintainer want to play one more battle after each battle?

## Phase 6 – Story: a campaign for the Arena

Asked for on 2026-12-30, with the six factions as they are. Concept: `docs/stories/arena-campaign.md`. It replaces the first act of the Great Ebb that was planned here.

- [x] Maintainer: scenario *Factionfall*, and a mixed company (2026-12-30)
- [x] Goals of a battle: escort and hold out, with AI and a lesson each (D159), and with a place each in tournament, leagues and free battles (D162)
- [x] Campaign as data: battles, conversations, decisions, course and saving (D160)
- [x] Conversations and camp, and lines in the middle of a battle
- [x] Act I, four battles, in German and English, then a release
- [x] Goals gate and banner, with AI and a lesson each (D163, D165)
- [x] What depends on earlier chapters: enemies, allies, lines, answers, a turning point and the tally (D166)
- [x] Act II, six visits
- [x] Act III, four battles, and three endings
- [x] Act II as a map: settlements, buildings, hiring, mines and sawmills, twenty rounds until the king's army comes, armies of one people each (D176, asked for by the maintainer after playing). Act III is two battles now
- [x] Ten packages after the maintainer found the campaign too hard (2027-01-01):
  - [x] Hire as many in a round as can be paid, armies of 8
  - [x] 10 steps a round instead of 4
  - [x] Usual enemies at most 80 % as strong, with a check in `npm run stories` (D188)
  - [x] The king's columns, the first and the third act after the same rule, bosses at most 100 %
  - [x] Bosses are announced, with a star on the map
  - [x] Whoever has risen once comes back even after a defeat
  - [x] Two victories let a squad rise for free, wherever it stands
  - [x] How many the purse is enough for, beside each fighter for hire
  - [x] How the chosen army would do against each of the three columns
  - [x] Measured anew: 48 of 51 visits won instead of 48 of 76
- [x] Less like an office, as the maintainer asked (2027-01-01): settlements from the inside with structures to tap (D189), rising right in the army (D190), prices as signs, buttons that give way, a goat
- [ ] The camp of the tournament in the same way: army as a row of figures, recruiting and gear as places to tap. The maintainer likes the towns (2027-01-02), so this can begin
- [ ] Maintainer: do the twenty rounds work (length, pressure, enough to decide)?
- [ ] Maintainer: play it from the beginning to one end (tone, length, difficulty)

**Exit:** does someone who has never played such a game understand the first mission without help?

## Phase 7 – Version 1.0

Released on 2026-12-27 as 1.0.0 by decision of the maintainer: the Arena as it was in 0.45.0. Phase 6 and what is open here come after it.

- [x] Phone polish: fewer pictures while nobody touches the board (D146), whoever acts is not left under the buttons, and `npm run touch` checks all screens on small phones
- [x] Tests in Firefox and in WebKit, what Safari is made of (`scripts/build/check-browsers.mjs`). Sound, touch and the home screen on a real iPhone only the maintainer can try
- [x] The start screen says when the game only runs in a tab, and how to install it, reported by the maintainer (D136)
- [ ] Decide on native packages (§10); macOS first if so
- [x] Contribution guide, templates for issues and pull requests (the README has its pictures)
- [x] Release v1.0.0 (without the two weeks of bugs only that were planned before it)

## Reach – getting known (alongside the phases)

First a good first impression, then people. No paid ads, no tracking, no accounts in social networks. Everything visible outside the repository is the maintainer's call.

- [x] R1 Page: description, link preview with a picture, facts for search engines (JSON-LD), text without JavaScript, `robots.txt`, `sitemap.xml`,
  `llms.txt` for agents, pictures for the install dialog, honest README
- [ ] R2 Maintainer (description and topics of the repository are set, without the world map and Phaser since 2026-12-30): Google Search Console for `https://factionfall.github.io/` (proof file `public/google….html` is there and has to stay, at the old address as well; then hand in `sitemap.xml`, and “Change of address” from the old one) and Bing Webmaster Tools
- [x] R3 Game: "Recommend" with `navigator.share`, copying the link as a fallback, in a calm place (title screen, end of a tournament)
- [x] R4a Directories of free games, sent in by order of the maintainer on 2026-12-30: [Open Source Games List](https://github.com/Trilarion/opensourcegames/issues/542), [open-source-games](https://github.com/bobeff/open-source-games/pull/201). A third one asks for 40 stars and 30 days
- [x] R4b The game runs in a frame of another page, and `npm run itch` makes the package for itch.io
- [ ] R4c Maintainer: upload it to itch.io, one Show HN

## Later (unordered)

More stories · guide and check for stories by others · Wreckwalkers · Deepfolk, Salt Order and Reefgrowth campaigns · alliance victory and the Undertow as final battle ·
scenario editor · chronicle export · more languages · app stores
