# The Arena (*Die Arena*)

Nothing but battles. A tournament of twelve, from one against one to ten against nine. No world map, no cities: this story exists to make the battle itself
rich, and to try new rules quickly. Pack: `stories/arena/`. All names and ideas are our own.

## 1. The tournament

`arenas.ts`. Before each battle the player spends gems on new fighters (10 at most) or lets experienced ones rise. The first is always the fighter; shooter
and guard can be recruited from battle 2 on, the caster from 4, the champion from 6. The other five factions are the enemies in turn, in an order that differs
from game to game.

| Gems | |
|---|---|
| At the beginning | 3 |
| Victory | 4 in the first battle, rising to 13 |
| Defeat | 2 |
| Seals (§9) | 1 in battle 6, 2 in battle 12 and at the end of each league |
| "Against the odds" | Half as much again. 40 % of the enemies come a rank higher, so there is no such choice before battle 3 |
| Recruit | Fighter, shooter, guard 3 · caster, skirmisher, specialist 4 · champion, far shooter 5 · colossus 6 |
| Rise | To the second rank 4, to the third 8 |
| Equipment (§7) | 2 or 3 |
| Let go | Half of everything paid for the fighter comes back, levels included. The last fighter stays |

**Experience:** 45 for whoever is still standing after a victory, 20 for everyone after a defeat; the second rank needs 90, the third 150 more. What somebody
learns while waiting to rise counts for the next rank.

**Goal for the difficulty:** with two equally good players on both sides, half to three quarters of the battles are won (`npm run ladder -- --player normal`).

Measured on 2026-12-25 after gems were introduced, strong AI against normal, 12 to 24 battles each: 42 to 89 % won per battle, 74 % over all (before: 69 %).
Battles 7, 9 and 12 with always the same choice, about 50 battles each: first talents 59 %, might 65 %, haste 66 %, which is no difference at this number.
Always "against the odds": 27 of 36.

**Units to unlock:** four roles are closed at first. What counts are victories in all tournaments on this device, so a new beginning or a lost battle takes
nothing away. Each also has an earliest battle within a tournament. The enemies lead some of them from battle 6 on, whatever the player has.

| Role | Victories | From battle | The decision it brings |
|---|---|---|---|
| Skirmisher | 2 | 3 | Strikes from two hexes, where nobody strikes back: get close and away again |
| Specialist | 5 | 4 | Has what its faction lacked, for example orcs who heal |
| Far shooter | 9 | 6 | Range 4 to 5, but whoever reaches it has it: needs guards |
| Colossus | 14 | 8 | As much health as two others, and slow: where will it be needed in three rounds? |

Measured on 2026-12-25, one fighter of five replaced, AI on both sides, about 60 battles each: champion 75 % won, skirmisher 57, specialist 75, far shooter 78,
colossus 82.

**After the twelfth battle** the team goes on into the leagues (§6).

**Laws of the leagues** (`laws` in `arenas.ts`): frost (more ice), powder days (more kegs), iron skin (8 shield for everybody), closing in (lava from round 7 on), thorns (more spikes), wells (more
springs), rot (planks that hold once), flood (currents), gold rush (one or two more pairs of chests), war cries (two orders for each side), falling stars (stones from the sky, §2). To try out in free battles; the battle of the day has one on most days. Measured on 2026-12-26, league 1, battles 1, 3, 4 and 5, both sides "normal", 48
battles: 35 won, about as many as without laws. The last three on the same day, battles 1, 3 and 5, 18 battles each (`--law`): flood 12 won, 20 times somebody is carried along in each; gold rush 13, 4.7 chests
opened instead of 2; war cries 11 of 15, 3.7 orders given.
Since 0.33.0 also weariness (everybody begins with a quarter less health), hush (no abilities in the first two turns) and palisades (more walls and spiked posts). Measured on 2026-12-26, league 1, battles 3 and 5, both sides "normal":
weariness 10 of 21 won, hush 14 of 22, palisades 8 of 10 after 8 rounds, 2.5 times somebody is shoved against a post. With up to two walls and two posts for each side these battles took 12 rounds, which was too long.
Since 0.34.0 also gale (after every third round a gust of one hex), late riders (the fastest of every four comes in round 3) and hill country (more hills). Measured on 2026-12-26, league 1, battles 3 and 5, both sides "normal":
gale 11 of 19 won, late riders 4 of 7, hill country 11 of 24.
Since 0.35.0 fog (mist as on the misty moor), prisoners (two cages, as in the dungeons) and machinery (grates everywhere, a lever for each army). Measured on 2026-12-26, league 1, battles 3 and 5, both sides "normal":
fog 15 of 24 won, prisoners 14 of 21, machinery 13 of 21, where 0.8 levers are pulled.
Since 0.36.0 siege (a ballista for each army), crowned heads (captains with 36 more shield, not where there are circles or reserves) and drumbeat (grates and spikes that change places after every second round). Measured on 2026-12-26, league 1, battles 3 and 5, both sides "normal":
siege 20 of 24 won, crowned heads 14 of 24 after 4 to 8 rounds, drumbeat 18 of 24.
Since 0.37.0 resounding (a gong for each army), raised banners (one or two war banners for each army) and open gates (a pair of moon gates everywhere). Measured on 2026-12-27, league 1, battles 3 and 5, both sides "normal":
resounding 10 of 12 won, 0.8 strokes per battle, raised banners 10 of 12, open gates 9 of 12, 1.7 times somebody goes through.
Since 0.39.0 witches' brew (one or two cauldrons for each army), cobwebs (two or three webs) and wilderness (thickets and brambles). Measured the same way: witches' brew 8 of 12 won, cobwebs 22 of 32, wilderness 9 of 12.
Since 0.42.0 rolling stones (one or two boulders for each army), rune magic (one rune of each kind on each half) and trenches (craters). Measured the same way: rolling stones 10 of 11 won, a boulder hits 2.5 times per battle, rune magic 10 of 12, trenches 8 of 11.
Since 0.44.0 battle fever (red sand everywhere), orchard (a healing tree for each army) and stormy night (mist and gusts together). Measured the same way: battle fever 9 of 12 won, orchard 9 of 11, stormy night 9 of 11.
Since 0.45.0 deep freeze (one or two frost pots for each army), magnetism (a lodestone each) and field hospital (a quarter less health, healing trees and springs). Measured the same way: deep freeze 12 of 12 won, magnetism 10 of 12, field hospital 11 of 12.

**Never the same tournament twice.** The maintainer asked on 2026-12-26 that battles do not become the same from some point on. Four things are drawn for each game, each league and each battle:
- **Places** (`others` of a step): from battle 3 on and in the leagues each battle has two to five places it can be fought at. Measured on 2026-12-26, battles 3, 4, 5, 7, 9 and 11, both sides "normal": 27 of 36 won.
- **Plans of the enemies** (`doctrines`): from battle 5 on in 60 of 100 battles, never against leaders: volley (shooters), phalanx (guards), hunt (fast ones), coven (casters), giants, and since 0.33.0 storm (hard fighters), sappers (they bring kegs) and fortress (shooters who bring walls),
  since 0.34.0 trappers (they bring spikes), swarm (a quarter comes a rank lower, and as many beginners with them) and old guard (a quarter stays at home, and twice as many come a rank higher). Measured on 2026-12-26, battles 7, 9 and 10, both sides "normal":
  swarm 8 of 18 won, old guard 26 of 36; trappers, battles 8 and 9, 6 of 9. Since 0.35.0 lookout (shooters who bring hills), raiders (fast ones who bring two chests) and jailers (guards and casters who bring two cages): battles 7, 9 and 10,
  lookout 20 of 31 won, raiders 17 of 24, battles 7 and 9, jailers 17 of 22. The camp names the plan beforehand,
  Since 0.36.0 besiegers (shooters and guards who bring two ballistas), thornkeepers (casters and guards behind brambles) and mirror image (the roles of the player's own army): battles 7, 9 and 10, besiegers 9 of 18 won, thornkeepers 13 of 18, mirror image 10 of 18.
  so that an army can be made ready for it.
  Since 0.37.0 gong ringers (champions and guards who bring two gongs), standard bearers (champions who bring two war banners) and skaters (guards who shove, with ice and spiked posts): battles 7, 9 and 10, both sides "normal", 2026-12-27,
  gong ringers 12 of 18 won, standard bearers 11 of 18, skaters 10 of 15. With guards and skirmishers instead of champions the first two were won 26 times of 29.
  Since 0.39.0 poison brewers (specialists who bring cauldrons), gatekeepers (champions and shooters with a pair of moon gates) and web spinners (shooters behind webs): the same battles, poison brewers 18 of 28 won, gatekeepers 21 of 29, web spinners 11 of 23.
  With casters and skirmishers instead of champions and shooters the first two were won 29 times of 32.
  Since 0.42.0 quarrymen (guards and champions who bring boulders), rune hunters (fast ones and champions with red and blue runes) and wellkeepers (champions and shooters with springs): the same battles, quarrymen 12 of 15 won, rune hunters 12 of 18,
  wellkeepers 21 of 29. With healers and guards they were won 15 times of 16.
  Since 0.44.0 pit fighters (fighters and champions with red sand), tree wardens (champions and shooters who bring a healing tree) and wreckers (champions and specialists with a boulder and kegs): the same battles, pit fighters 10 of 16 won,
  tree wardens 12 of 16, wreckers 8 of 12. With guards and casters the tree wardens were beaten 11 times of 11.
  Since 0.45.0 frost bringers (champions, guards and shooters with frost pots and a spiked post), stone wakers (champions and fighters with a lodestone) and river folk (champions, shooters and skirmishers with currents): battles 7, 9 and 10,
  frost bringers 8 of 18 won, stone wakers 13 of 18, river folk 11 of 18.
- **Oil, turntables and dams as plans and laws** (2026-12-29): the plans oil burners, wheelwrights and lock keepers, battles 7, 9 and 10, 18 battles each, both sides as `npm run ladder` has them: 10, 12 and 14 won; 4.3 hexes catch
  fire as oil, 4.1 turns, 0.9 floods per battle. The laws grease, whirligig and spring tide, battles 3 and 5 in the first division: 11 of 12, 13 of 14 and 13 of 13 won; 4.4 burnt, 1.4 turns, 1.0 floods that carry 23 along.
- **Carts, seesaws and bees as plans and laws** (2026-12-29): the plans miners, acrobats and beekeepers, battles 7, 9 and 10, both sides as `npm run ladder` has them: 13 of 15, 15 of 17 and 11 of 15 won; 1.7 are rammed, 2.9 thrown off a seesaw, 4.4 stings per battle.
  The laws branch line, playground and bee season, battles 3 and 5 in the first division: 8, 9 and 8 of 11 won; 0.6 rammed, 3.3 thrown, 2.0 stings.
- **Bridges, snow, rafts and light as plans and laws** (2026-12-29): the plans rope cutters, mountaineers, raftsmen and lamplighters, battles 7 and 9: 11 of 19, 6 of 6, 5 of 6 and 5 of 6 won; 1.4 to 1.9 bridges fall, 2 avalanches come down, rafts drift 8 times, 3.5 mirrors are turned per battle.
  The laws narrow ways, heavy snow, ferry service and limelight, battles 3 and 5 in the first division: 9 of 13, 5 of 6, 5 of 6 and 6 of 6 won. They bring small versions that fit on five of six places; the smallest boards go without.
- **Geysers and quicksand as plans and laws** (2026-12-30): the plans geyser riders and desert guides, battles 7 and 9: 8 and 6 of 10 won; 6.4 eruptions, or 5.0 sinks and 1.0 rescues per battle.
  The laws under pressure and soft ground, battles 3 and 5 in the first division: 6 of 7 and 5 of 6 won (soft ground: only battle 5); 6.7 eruptions, or 6.3 sinks and 1.2 rescues.
- **Smoke and hourglasses as plans and laws** (2026-12-30): the plans smokers and clockmakers, both sides "normal", everything unlocked: battle 7 8 of 16 and 12 of 24 won, battle 9 10 of 11 and 16 of 18 (clockmakers in another order); 3.1 pots burst, a glass is
  turned 5.9 times. Two older plans for comparison, battle 7: 10 of 16 and 9 of 15. With two far shooters and a colossus the clockmakers let 1 of 16 through. The laws thick air and borrowed time, battles 3 and 5 in the first division: 9 of 11 won each.
- **Trading stones and bombs as plans and laws** (2026-12-30): the plans traders and fuse lighters, battles 7 and 9, both sides "normal", everything unlocked: 18 of 24 won each; 6.1 trades, or 1.8 bombs lit per battle.
  The laws open market and short fuse, battles 3 and 5 in the first division: 10 and 9 of 12 won; 10.1 trades, or 10.3 hurt by blasts.
- **Dolls and totems as plans and laws** (2026-12-31): the plans puppeteers and pole guards, battles 7 and 9, both sides "normal", everything unlocked: 12 of 24 won (traders on the same seeds 13 of 23) and 10 of 12; 2.3 pricks, or 4.6 times
  a totem changes sides. With two dolls for each side and more shooters it was 11 of 24. The laws pins and needles and contested ground, battles 3 and 5 in the first division: 4 of 6 and 7 of 10 won; with up to two dolls 4 of 10.
- **Cannons and snapjaws as plans and laws** (2026-12-31): the plans human cannonballs and gardeners, battles 7 and 9, both sides "normal", everything unlocked: 17 of 20 and 11 of 16 won.
  The laws the circus is in town and green thumb, battles 3 and 5 in the first division: 9 of 12 and 7 of 12.
- **Snowballs and dragons as plans and laws** (2026-12-31): the plans snowballers and dragon keepers, battles 7 and 9, both sides "normal", everything unlocked: 10 of 12 and 10 of 16 won; with three shooters the dragon keepers let 4 of 12 through.
  The laws snowball season and light sleepers, battles 3 and 5 in the first division: 10 of 23 (short fuse on the same seeds 4 of 11) and 5 of 8.
- **A law for one battle** (`twists`): from battle 4 on in 35 of 100 battles, one of the laws of the leagues. Plans and laws together, battles 5, 7, 9, 10 and 11, both sides "normal": 17 of 30 won.
- **Another way to win**: circles, altars, and captains (§2).

**Two ways** (`ways` in `arenas.ts`): from battle 5 on and in every league, except against leaders. Measured on 2026-12-26, battles 5, 7, 8, 9 and 11, both sides "normal", 60 battles each: 33 won
on the usual way and 33 on the other (`npm run ladder -- --way`).

**Wagers** (`wagers` in `arenas.ts`): from battle 3 on, two of eight are on offer, for a stake of 1 gem. Measured on 2026-12-26, battles 3, 5, 7, 9 and 11, both sides "normal", nobody aiming at
them, 60 battles (`npm run ladder -- --wagers`): an enemy in a chasm 12 of 24, two 4 of 24, a lever that hurts 9 of 24, an enemy routed by the ground 9 of 24, three beaten by one fighter 21 of
60, two in one blast 7, by round 6 6, no loss 4. The prizes (2 to 7 gems) follow that, so that by chance a wager brings about as much as it costs, and more for whoever goes for it.

**Treasure** (`treasure` in `arenas.ts`): from battle 3 on, two chests with 2 gems each lie in the middle in half of the battles, for whoever wins. Measured on 2026-12-26, battles 3, 5, 7 and 9, both sides "normal",
48 battles: about one of the two is opened, 29 won.

**Orders** (`factions/orders.ts`): from battle 2 on, in the leagues, in free battles and in the battle of the day, once for each side.

| Faction | First order | Its moment | Second order, to choose from battle 4 on | Its moment |
|---|---|---|---|---|
| Humans | Shield wall: shield 8 for whoever stands beside another own fighter | A line that stands together, before the enemy strikes | Prayer: 6 health for everybody who is hurt | After the first blows |
| Orcs | Bloodlust: 6 damage to every enemy beside an orc | In the middle of the crowd | War cry: every enemy beside an orc is pushed one hex away | They stand beside a chasm or a spiked post |
| Dark elves | Serpent's bite: every enemy who is hurt is poisoned, 3 for 2 turns | After the first round of blows | Veil of night: everybody defends until their next turn | When the enemy is about to strike |
| Demons | Hellfire: the ground burns below every enemy, 6 at the end of a turn | When they cannot leave, or want to stay | Ember pact: all abilities are ready | After blasts and pulls |
| Dwarves | Reload: all abilities are ready | After the bombs | Hammer blow: as the war cry | To get room for bombs |
| Necromancers | Bones, rise: 7 health for everybody who is hurt | When many are hurt and nobody has fallen yet | Plague wind: as the serpent's bite | After the first round of blows |

Measured on 2026-12-26, battles 4, 5 and 7, both sides "normal", 54 battles each: 33 won with the first order, 37 with the second (`npm run ladder -- --order 1`).

Measured on 2026-12-26, battles 3, 5, 6, 7 and 9, both sides "normal", 120 battles: both sides give theirs in nearly every battle, 85 won. The dwarves win least, 21 of 40, as many as before with the same seeds.

**Badges** (`badges` in `arenas.ts`): 18, from the first enemy in a chasm to the victory in league 1. Measured on 2026-12-26, strong AI against normal, which does not aim at them, battles 3 to 12, 42 battles:
an enemy in a chasm 8, two hurt by a lever 2, four beaten by one fighter 2, no loss 1; three in chasms, three in one blast or a quick victory (then by round 5, now 6) never. So most have to be planned.
Since 0.41.0 also for merging (a victory with ✦, ✦✦, ✦✦✦), 5 hits warded off and 100 damage with one blow. With merging the best blow does about 50 in the tournament, 15 to 90 in league 1, 90 to 170 in league 2, over 160 later (2026-12-27).

**Tutorial** (`first-steps` in `lessons.ts`, D121): one battle against three orcs explains in eight steps how to move, shoot at a keg, strike, ask about an enemy
and push into a hole. Nobody has to play it: the choice of a faction asks once whether one is new, each step can be passed over, and it can be left at any time.
Afterwards it stands beside the practice battles. A strong learner wins 40 of 40, a weak one 39.

**Practice** (`lessons.ts`): seventy-nine small battles on boards of their own that never change, against the easiest AI: kick a keg, push into a chasm, over the ice, pull the lever, shoot from a hill, hook through spikes; since 0.34.0 also against a spiked post, into a current, through a gate, and after the captain; since 0.35.0 in the wind, on spikes that rise in turn, with a captive, and with fire against a wooden fence; since 0.36.0 with a ballista against a whole row, with fire against a hedge that grows, against shooters in the mist, and over boards that hold once; since 0.37.0 with a gong beside a chasm, with shooters beside a banner, badly hurt beside springs, and in front of webs; since 0.39.0 with cauldrons against heavy armour, behind walls, with a row of kegs, and at the end of a bridge; since 0.40.0 with a charged blow and behind a ward; since 0.41.0 against a ward that has to be used up first (20 of 20, the enemy wards in every battle). Measured with
`npm run lessons`, 20 battles each: a strong learner wins 19 or 20, a weak one 10 (keg) to 20 (hook), and the four of 0.34.0 15 to 19. The four of 0.35.0 (2026-12-26), strong and weak learner: wind and spikes 17 to 20, captive 16 and 11 (strong one without the cage: 1), fence 17 and 15. The turn of the tide (2026-12-28): 20 and 18. Over their heads (a mushroom, and a hole behind oneself; 2026-12-28): 20 and 20, 1.1 fly in each battle. Dominoes: 16 and 11, all six columns fall. Oil, steam, turntable, dam (2026-12-29), strong and weak learner, and a strong one without the thing: oil 19, 9 and 8, steam 20, 13 and 12, turntable 20, 17 and 3, dam 20, 19 and 16. Cart, seesaw, bees (2026-12-29), measured in the same way: cart 15, 11 and 8, seesaw 13, 9 and 3, bees 19, 11 and 12. Quicksand (2026-12-30): 20, 8 and 5, and fifteen are pulled out in each battle: a shooter goes in, shoots and is fetched back. The four of 0.36.0 (2026-12-26), strong and weak learner: ballista 20 and 17, hedge 20 and 19, mist 16 and 10, boards 16 and 10. The four of 0.37.0 (2026-12-27), strong and weak learner: gong 20 and 15 (2.4 fall per battle), banner 20 and 16 (without the banner 15 and 15), springs 19 and 15 (without them 0), webs 19 and 20 (without them 6 and 2). The four of 0.39.0 (2026-12-27), strong and weak learner: cauldrons 20 and 15 (without them 19, but it takes 9 rounds instead of 7), walls 18 and 7 (without them 6), kegs 20 and 17 (without them 17), bridge 20 and 18. The four of 0.42.0 (2026-12-27), strong and weak learner: boulders 19 and 17 (without them 20 and 13, so they help most whoever is still learning), red rune 19 and 11 (without it 12 and 4), golden rune 20 and 9 (without it 7 and 2), craters 16 and 8 (without them 9 and 6). They bring no victories, gems or badges. The four of 0.44.0 (2026-12-27; in front of red sand, beside a healing tree, a storm jar into a pond, away from the blow a warlord announces), strong and weak learner: red sand 20 and 12, tree 20 and 13, pond 20 and 11, warlord 20 and 7. The four of 0.45.0 (2026-12-27; two with frost pots, before a hole and before spiked posts, two with a lodestone, across a chasm and beside kegs), strong and weak learner: hole 20 and 18 (without the pots 18 and 12), posts 20 and 16 (they win without the pot as well, so it only shows how far a push reaches on ice), chasm 20 and 19 (without the stone 5 and 1), kegs 19 and 11 (without the stone 20 and 6). The six of 1.5.0 (2026-12-28), one for each people and what only it can do, strong learner: courage 19, weapons 20, raising 20, darkness 19 (the AI hardly uses it, so it proves nothing about the darkness), fear 20, fire doors 17. The four of 2026-12-29, strong and weak learner: rope bridge 18 and 19, avalanche 19 and 12, raft 20 and 17 (it drifts 4 times), light 20 and 16 (3.4 turns of a mirror). The geyser (2026-12-30): 20 and 20. Gate and banner (2026-12-30, 20 and 40 battles each): 20 and 20 of 20, 38 and 28 of 40; the gate always falls to blows or the keg, the banner decides 4 of 10, the others are routs.
The two of 2026-12-30, strong and weak learner: smoke pot 20 and 20 of 20, hourglass 20 and 20. Later that day: trading stone 20 and 14, bomb 20 and 8 (a weak one blows up its own people). 2026-12-31: doll 18 and 11, totem 20 and 20, snowball 20 and 20, dragon 20 and 17, cannon 19 and 19, snapjaw 20 and 14, jack-in-the-box 20 and 20, scapegoat 20 and 13 (a strong one without the goats: 10). 2027-01-01: cake stand 17 and 13, wash tub 20 and 20, boomerang 20 and 14, camp bed 20 and 15, fishing rod 20 and 18, chilli pot 20 and 20.

**Free battle** (`free` in `arenas.ts`): from the camp and the choice of a faction. Skirmish (three each, first rank), fray (six, second rank), with the leaders (four and the
leader of each faction, the only way to lead one oneself), great battle (nine, four of them of the third rank) and an army of your own (up to ten for 60 gems, ranks included; the enemies
come with the same roles or as a surprise for the same price). Units that are still locked in the tournament can be tried
out here. Against drawn armies, 20 battles each, AI on both sides "normal": ten squads with few ranks win 12, drawn ones 8, three
masters with four beginners 3. So numbers are worth more than ranks, as in the tournament itself; drawn armies have at least seven squads for that reason.

**Puzzles** (`puzzles.ts`): twelve positions on five small grounds, two or three fighters each, from easy to hard, and since 0.31.0 six more with a river and rotten planks, and since 0.34.0 six with two pairs of gates, water under ice and a lever behind a gate, since 0.36.0 six with ballistas and brambles, and since 0.37.0 three with gongs and three with war banners, which cannot be solved without the banner, and since 0.39.0 six that need two of these things together (gong and boards, gong and ballista, gong and post, two kegs between webs), since 0.42.0 six with boulders, and since 0.44.0 three on red sand, which cannot be solved without it, and three with ponds and storm jars (2 to 6 ways, at most 9 % of the first turns), and since 0.45.0 three with frost pots and three with lodestones (4 to 30 ways, at most 8 % of the first turns), and since 1.5.0 two with doors of fire and four with fear (6 to 62 ways, at most 8 % of the first turns; nothing good was found for raising the fallen or enchanted weapons), and since 1.7.0 four with a lodestone or a gong between currents and gates (5 to 46 ways, at most 8 %), and since 1.9.0 three with mushrooms and three with columns, none of which can be solved without a flight or a fall (`--need`, and a test; 3 to 21 ways, at most 6 %). None with cauldrons or runes: a puzzle is over after one round, before poison or a rune can do anything. Found by a program that plays through everything a round can bring and then gives the enemies just as much health Since 2026-12-29 nine more, three each with rope bridges, avalanches and mirrors, none of which can be solved without (5 to 124 ways, at most 8 % of the first turns); none with rafts, because they only drift once a round is over.
as that takes away (`npm run puzzles -- --find <map> --with squadFell`), chosen by hand. 2 to 53 ways to win, at most 11 % of the first turns are right (the second six: 3 to 215 ways, at most 8 %; the third: 7 to 32, at most 9 %; the fourth: 3 to 25, at most 7 %; the fifth: 2 to 20, at most 7 %; the sixth: 9 to 32, at most 11 %; the seventh: 2 to 31, at most 7 %). A test proves on every check that all can still be
solved: whoever changes a unit or a rule finds out there, and adapts the puzzle. Since 1.10.0 nine more, three each with turntables, oil and dams, none of which can be solved without (4 to 126 ways, at most 8 % of the first turns). Since 1.12.0 three each with carts and seesaws in the same way (5 to 180 ways, at most 8 %), none with bees: they sting in the enemy's turn. Three with quicksand (2026-12-30): somebody is stuck there from the start (`sunk: 2`), and none can be solved without pulling them out (6 to 40 ways, at most 6 % of the first turns).
Three of 2026-12-30 are about a gate (`task` of a puzzle): two fighters, three blows to go, one keg. 1, 1 and 6 ways to win, 3 to 6 % of the first turns are right. Three with a cannon and two with a snapjaw (5 to 13 ways, at most 10 % of the first turns); those with the cannon cannot be solved without it. Five with dragons and snowballs, none of which can be solved without (6 to 10 ways, at most 9 % of the first turns). Four with trading stones, none of which can be solved without (3 to 116 ways, at most 4 % of the first turns); in one of them the stone fetches a friend. None with bombs: they go off when the round ends, and the puzzle is over by then. Hourglasses make no puzzle: only one side has turns there, and waiting changes the order as well.
Four of 2026-12-31: three with dolls (10, 8 and 21 ways to win, 4 to 8 % of the first turns are right), one with a totem (8 ways, 3 %). None can be solved without them.

**Onslaught** (`onslaught` in `arenas.ts`): from the same places. Eight waves on one of four large boards (ramparts, springs, heights, columns), the first for 12 gems, each further one for 4 more, the last one with a
leader; every six rounds at the latest; 16 health back for a cleared field. The factions take turns, but all come in the colours of the first. Measured on 2026-12-26 with `npm run onslaught`, the
army one begins with (46 of 60 gems), player "hard", three battles each: humans, orcs 6 to 7, necromancers 5 to 6, dark elves 4 to 7, demons, dwarves 4 to 5. With a leader in wave 4 every army ended there or one later.
After each cleared wave three of nine boons are on offer (`boons` in `arenas.ts`): aegis (shield 12), feast (60 % health), second life (60 %), war horn (one more order), or one of five pieces of equipment.
With them, two battles each: orcs 7 to 8, necromancers 7, humans, dark elves 6 to 7, demons 6, dwarves 4 to 5. Nobody beat the leader of wave 8 yet.

**Battle of the day** (`src/core/ladderDaily.ts`): from the same places. The date draws both factions, the place and the size of a free battle, the enemy is always "normal". Everybody has the same one,
luck included, as often as they like. One star for the victory, two if half of the army still stands, three if it also has half of its health. The device remembers the best result of the day and
how many days in a row were won. "Challenge friends" passes on a text with the result.

**Earlier armies** (`src/core/ladderChronicle.ts`): whoever begins anew finds the army that has gone below the choice of a faction, with how far it got and its three best fighters. Each faction says
how far the player has come with it: that is what to beat next, or a reason to try another one. An army without a victory leaves nothing.

## 2. Boards

Asked for by the maintainer on 2026-12-25: every battle has a new board, fair for both sides. The place of a battle says what can lie there
(`boards` in `arenas.ts`), a seed says where (`src/core/battle/board.ts`). Everything comes in pairs, one turned half way around the middle, and the enemies are
deployed as if they came from the left and then turned. Since 1.35.0 the second of a pair also lies up to four rows further up or down (`loose`, D196): both sides
have the same things as far away, but the halves no longer look alike. Nothing lies where the armies stand, and
there are always two ways across. After a defeat the board is another one; whoever leaves a battle halfway finds the same again.
Look at some: `npm run ladder -- --boards --faction orcs --steps 5 --games 3`.

| Board | Size | What it teaches |
|---|---|---|
| Practice yard | 9 × 6 | Kick a barrel before the enemy does |
| The brink | 11 × 8 | Push enemies into the chasm; do not stand beside it |
| The frozen lake | 12 × 8 | Whoever is pushed slides over the ice, into a hole or far away from their own |
| Ramparts | 13 × 8 | Walls halve shots; fighters have to go around them |
| The heights | 14 × 8 | Up on the hill one hits harder, but there is room for few |
| The bridges | 14 × 10 | Narrow ways, and everyone wants to push |
| The gates | 14 × 10 | Behind the enemy with one step. And who comes out behind oneself? |
| The healing springs | 14 × 10 | Who comes first, and who needs it most? |
| Powder store | 15 × 10 | One barrel sets off the next |
| The rotten walkways | 15 × 10 | Good ground for one turn only. Who has to stand there twice? |
| The rapids | 15 × 10 | Attack first, and let the water take you where you want to be |
| Field of pillars | 16 × 10 | Long ways, slow ground that gives cover |
| The stone circle | 14 × 10 | Not everybody has to fall: four points for the middle win |
| The three altars | 14 × 10 | Never enough fighters for all three places, but two are enough |
| The starfall | 14 × 10 | The mark on the ground says where not to be when the round ends, and where to shove somebody |
| The throne court | 14 × 10 | Whoever loses their captain has lost: guard one, or hunt the other? |
| The clockwork | 14 × 10 | Spikes rise and sink every two rounds: count along, and shove somebody to where they come next |
| The icy river | 14 × 10 | The water carries somebody onto the ice, and the ice carries on |
| The windy ridge | 14 × 10 | Where will everybody stand after the gust? Behind a wall, or defend and lose the blow |
| The crossroads | 14 × 10 | The fastest come in round 3, between the armies: strike before that, or wait for the own ones? |
| The dungeons | 14 × 10 | One fighter more, or one blow more? And who gets to the second cage first? |
| The misty moor | 14 × 10 | Two rounds in which archers rule, then two in which they do not: when to come close? |
| The arsenal | 14 × 10 | Who stands in a line with whom? And who comes at the ballista from behind? |
| The wild garden | 14 × 10 | Where will there still be a place to stand in four rounds? Who burns the brambles down at the right moment? |
| The temple of gongs | 14 × 10 | What lies behind whom? And who stands beside the gong first, or defends in time? |
| The field of banners | 14 × 10 | Hold the place beside the banner, shove somebody out of it, or burn it down so that nobody has it? |
| The witch's kitchen | 14 × 10 | Let the poison do its work and keep away, or strike before it does? |
| The quarry | 14 × 10 | Who stands in a line with a boulder, and who gets behind it first? |
| The field of runes | 14 × 10 | Fetch a gift, or strike whoever does? |
| The thunder ponds | 14 × 10 | Straight through the water, or round it? |
| The ice cellar | 14 × 10 | Which way does the slide go, and who makes it? |
| The lodestone rocks | 14 × 10 | What lies between the stone and whoever it draws? |
| The tideway | 14 × 10 | Where does the water carry somebody now, and where after the next round? |
| The mushroom ruins | 14 × 10 | Who stands in one line with the columns, and what lies behind whoever shoves? |
| The oil mill | 14 × 10 | Who brings the fire, and who stands in the oil by then? |
| The turning works | 14 × 10 | What lies one hex on, clockwise, around each wheel? |
| The dry valley | 14 × 10 | Who breaks the dam, and who is in the river beds by then? |
| The old mine | 14 × 10 | Who has to cross the rails while somebody stands behind the cart? |
| The fun fair | 14 × 10 | Who comes to the other end of the seesaw, and what lies behind whoever stands on it? |
| The bee garden | 14 × 10 | Who is nearest when a hive breaks, and how far is it to the pond? |
| The gorge | 14 × 10 | Is the short way worth it while somebody can get to the post? |
| The snowy slope | 14 × 10 | Who is below it when somebody strikes the gong? |
| The lake with the rafts | 14 × 10 | Who rides along to the other shore, and who shoots the keg first? |
| The geyser field | 14 × 10 | Which one boils, and who stands on it when the round ends? |
| The quicksand | 14 × 10 | Through it, or around? And who stands beside you when you are stuck? |
| The hall of mirrors | 14 × 10 | Who gets to the mirror first, and who is in the light then? |
| Coliseum | 17 × 10 | Everything at once |
| The trade road | 14 × 10 | Open a way for the priest, or clear the road first? |
| The old watchtower | 14 × 10 | Where do eight rounds pass more slowly: behind the walls, or in front of them? |
| The castle gate | 14 × 10 | Through the guards to the gate, or a keg over their heads? |
| The war camp | 14 × 10 | Who runs with the banner, and who stays to hold them back? |
| The smokehouse | 14 × 10 | Whose archers stand beside the pots? |
| The hall of hours | 14 × 10 | Who is quicker, and who gets to the glass last? |
| The swap meet | 14 × 10 | Whose archers stand in line with a stone? |
| The doll's house | 14 × 10 | Who is nearest to a doll just now, and who should be? |
| The vale of totems | 14 × 10 | Is it worth a blow to win it, and who keeps the others away? |
| The snowball field | 14 × 10 | Is there time to make it bigger, or does it only help the others? |
| The dragon's den | 14 × 10 | Who hits the third time, and who still stands there? |
| The travelling circus | 14 × 10 | Who climbs in, and are they alone among the enemies then? |
| The hothouse | 14 × 10 | Who feeds the plants, and who gets past while they chew? |
| The toy shop | 14 × 10 | Who stands in one line with a box and a hole? |
| The goat farm | 14 × 10 | Who hides beside the goat, and who spends its patience? |
| The pastry shop | 14 × 10 | Who is worth a turn, and who stands in line with the stand? |
| The bathhouse | 14 × 10 | Where will everybody slide to, and what is there? |
| The hunting ground | 14 × 10 | Who is on the triangle, and who stands safely in its middle? |
| The dormitory | 14 × 10 | Who can afford to sleep now, and who watches over them? |
| The fishing pond | 14 × 10 | Who is the first in the line, and what lies between them and the rod? |
| The field kitchen | 14 × 10 | Who has time to eat before the enemy is there? |
| The bomb workshop | 14 × 10 | Who pushes it on last before the round ends? |

**Spikes** on the ramparts, in the field of pillars and in the coliseum: 8 health for whoever is pushed in or ends a turn there, as much as a blow. Slow to cross.

**Ice** on the frozen lake (battle 4, and in free battles): a shove that ends on it goes on until the ice ends. Measured on 2026-12-26, battle 4, both sides "normal": 24 of 30 won, 20 of 30
on the brink, where it was fought before.

**Healing springs** (battle 9, and in free battles): eight hexes in the middle, each heals 10 health once for whoever ends a turn there hurt, and then is moss. Measured on
2026-12-26, battle 9, both sides "normal": about seven of the eight are used in each battle. The board is
easier for the player than the bridges were (43 of 48 won, 32 of 48 there), whatever the springs heal, so there is one more enemy: 20 of 30.

**The heights** (battle 7, and in free battles): two hills for each side, one level high (`height` of a feature). High ground gives 15 %, going up costs a step more, kegs do not roll up. Measured on
2026-12-26, battle 7, both sides "normal", 30 battles: 12 won after 8.4 rounds, on the ramparts before 13 after 9.7.
Since 0.35.0 whoever has a range of 2 or more also attacks one hex further from up there, asked for by the maintainer. Measured on 2026-12-26, battles 4, 7 and 9, both sides "normal": 49 of 89 won, without it 61 of 96 with
the same seeds; against an army of shooters (plan "volley"), battles 7 and 9, 19 of 36, without it 14 of 31. So it helps both sides alike and no kind of army more than others.

**The gates** (battle 5, in the leagues as the other way, and in free battles): a pair of moon gates and one of sun gates, each from one half into the other. Measured on 2026-12-26, battle 5, both sides
"normal", 30 battles: 3.5 times somebody passes in each battle, 19 won after 8.2 rounds. The bridges, which were here before, stay in the leagues.

**The rotten walkways** (battle 10, and in free battles): planks hold whoever comes to rest on them once, by themselves or by a shove, and break under the next one. Measured on
2026-12-26, battle 10, both sides "normal", 30 battles each: 16 won in the powder store before. With twice as many planks 8 won, and 7.7 squads fell in each battle, nearly all of them shoved.
With small patches and one enemy less 19 won, and 4.4 fell.

**The rapids** (battle 11, in the leagues as the other way, and in free battles): currents that take whoever stays in them two hexes along, up and down along the middle and forward from each side. Measured on 2026-12-26, battle 11,
both sides "normal", 18 battles: 24 times in each somebody is taken along, 2.7 falls, 11 won after 8.8 rounds. The field of pillars, which was here before, stays in the leagues (4 of 12, 11.6 rounds).

**The stone circle** (battle 8, the second battle of each league, and in free battles): four points win. Measured on 2026-12-26, battle 8, both sides "normal", 30 battles each: with three points
20 won after 4.9 rounds, most of them without a point for the other side; with four 16 won after 6.4 rounds. No battle ended with somebody giving up.
In the circle heads count: in league 1 the player won 18 of 18 with ten against eight, 13 of 18 since there are ten on both sides.

**The three altars** (fourth battle of each league, and in free battles): three circles in a line between the armies, the one in the middle smaller. Whoever holds more of them when a round ends gets a point, four
win. Measured on 2026-12-26, league 1, battle 4, both sides "normal", 18 battles, ten against ten: 9 won after 6.8 rounds, 4.9 points in each, so the other side nearly always gets some too. The bridges, which were
here before, stay in the leagues as the other way.

**The starfall** (in place of others from battle 5 on, in the leagues, and in free battles): stones fall when a round ends, on hexes that are marked a round before, and leave craters. Measured on 2026-12-26,
battles 5, 7, 9 and 10, both sides "normal", 24 battles: 17 won, 7.9 stones and 5.3 squads hurt in each.

**The throne court** (in place of others in battles 5, 8 and 9, in three battles of each league, and in free battles): captains with 36 more shield. Measured on 2026-12-26, battles 5, 7, 8 and 9, both sides "normal": with 12
more shield 8 of 24 won, with 24 more 21 of 48, with 36 more 25 of 48 after 4 to 8 rounds. In battles 5, 8 and 9 alone, where it takes place, 21 of 36; battle 7 is harder there (4 of 12) and has the place only as the other of two ways. The AI never appoints
anybody else, so a person has one more choice than was measured.

**The clockwork** (in place of others in battles 5 and 9, in two battles of each league, and in free battles): after every second round grates become spikes and spikes grates (`rhythm`), and whoever
stands wrong then loses 8 health at once. Measured on 2026-12-26, battles 5, 7 and 9, both sides "normal": 13 of 20 won, the ground changes 3 times in each.

**The icy river** (in place of others in battles 7 and 11, in one battle of each league, and in free battles): currents in the middle with ice beside them, so whoever is carried along slides on. Measured on 2026-12-26,
battles 5, 7, 9 and 11, both sides "normal": 17 of 24 won, 11 times somebody is carried along in each, 1.4 falls.

**The windy ridge** (in place of others in battles 10 and 11, in one battle of each league, and in free battles): after every second round a gust of two hexes, across the way to the enemy. Measured on 2026-12-26, battles 10 and 11,
both sides "normal": 16 of 23 won, 2.8 falls in each. In battles 5 and 9 it was too easy (21 of 22), in battle 7 too hard (0 of 6).

**The crossroads** (in place of others in battles 5, 9 and 10, in two battles of each league, and in free battles): the fastest third of each side comes in round 3. Measured on 2026-12-26, battles 5, 7, 9 and 10, both sides "normal":
31 of 48 won after 9 rounds.

**The dungeons** (in place of others in battles 5 and 9, in two battles of each league, and in free battles): two cages in the middle. Whoever opens one has a champion of the first rank of their own people with 60 % health from the next round on.
Measured on 2026-12-26, battles 5, 7 and 9, both sides "normal": 20 of 36 won after 7.8 rounds, and both cages are opened in every battle.

**The misty moor** (in place of others in battles 7 and 9, in one battle of each league, and in free battles): after two clear rounds mist for two, in which nobody reaches further than 2 hexes, then clear again. Measured on 2026-12-26, battles 5, 7,
9 and 11, both sides "normal": 26 of 41 won; in battle 11 it took 11.4 rounds, too long, so it is not used there.

**The arsenal** (in place of others in battles 9 and 10, in one battle of each league, and in free battles): two ballistas for each side between the armies, two bolts each. Measured on 2026-12-26, battles 5, 9 and 10, both sides "normal":
26 of 36 won after 8.3 rounds, and 5.9 of the eight bolts are fired in each battle. In battle 5 it was harder (5 of 12).

**The wild garden** (in place of others in battles 7 and 9, in one battle of each league, and in free battles): brambles (5 health) that grow one hex further over the grass after every second round, but not over the stone paths. Fire from a keg or a blast turns all that hangs
together into ash. Measured on 2026-12-26, battles 5, 7, 9 and 10, both sides "normal": 17 of 24 won after 9.5 rounds, they grow 2.9 times and burn down 2.3 times in each battle. In battle 10 it took 11 rounds, too long, so it is not used there.

**The temple of gongs** (in place of others in battles 7 and 10, in one battle of each league, and in free battles): two gongs for each side, two strokes each, between holes, spikes and a spiked post. Measured on 2026-12-27, battles 5, 7, 9, 10 and 11, both sides
"normal": 22 of 30 won after 7.3 rounds, 4.3 strokes and 4.4 falls in each. Battle 5 is too easy there (6 of 6) and does not have it.

**The field of banners** (in place of others in battles 5, 7 and 11, in one battle of each league, and in free battles): two war banners for each side in the middle, with kegs near them. Measured on 2026-12-27, battles 5, 7, 9, 10 and 11, both sides "normal":
24 of 30 won after 8 rounds. Battles 9 and 10 are too easy there (12 of 12) and do not have it; in the others 12 of 18.

**The witch's kitchen** (in place of others in battles 7 and 11, in one battle of each league, and in free battles): three cauldrons for each side, a spring, webs, and little cover. Measured on 2026-12-27, battles 5, 7 and 11, both sides "normal":
31 of 41 won, all six cauldrons boil over in each battle, 4.6 times somebody is poisoned.

**The trade road and the old watchtower** (in place of others in battles 9 and 10, in one battle of each league, on the other way, and in free battles against the AI): on the road a priest comes along and has to get to the other edge
(`escort`), at the watchtower it is enough to hold out for eight rounds (`hold`). Measured on 2026-12-30, battles 7 and 10, both sides "normal", 48 battles each (±13 %): road 32 won after 7.1 rounds, watchtower 38 after 7.8, and the springs for
comparison 35 after 8.1. In 4 of 10 battles the task decides, in the others a rout as ever.

**The castle gate and the war camp** (in place of others where the trade road is): at the gate it is enough to break it (`raze`), in the camp to bring a banner home (`fetch`). Measured on 2026-12-30, battles 7 and 10, both sides "normal", everything
unlocked, as many as were played in a minute (±20 to 25 %): gate 14 of 26 won after 8.9 rounds, and it decides 3 of 10; camp 9 of 14 after 7.5, the banner is taken up 1.7 times and decides 5 of 10. With the gate in front of the guards it was 30 of 31,
with the banner right beside them 5 of 12, and nobody got it home.

**The smokehouse and the hall of hours** (in place of others where the trade road is, the hall not in battle 10): two or three smoke pots for each side, and an hourglass each. Measured the same way: smokehouse 18 of 23 won after 8.2 rounds, 4.1 pots
burst; hall 9 of 12 in battle 7 after 8.5, a glass is turned 7.9 times. In battle 10 it was 14 of 14, so it is not on offer there.

**The swap meet and the bomb workshop** (in place of others where the hall of hours is, not in battle 10): two trading stones and two bombs for each side. A bomb hits with 16 within two hexes, a keg with 14 within one and burns.
Battles 5, 7 and 9, both sides "normal", everything unlocked: swap meet 26 of 36 won after 8.9 rounds, 5.0 trades and 1.1 lost in the abyss; workshop 27 of 36 after 8.0, 4.0 go off and hurt 3.8.

**The doll's house and the vale of totems** (2026-12-31, in place of others where the swap meet is): two dolls with two needles each, and one or two totems, for each side. Battles 5, 7 and 9, "normal" against a player on "hard", everything unlocked, as
many as fit into 22 seconds: 8 of 10 and 9 of 10 won, 4.6 pricks and 4.1 times a totem changes sides in each battle.

**The snowball field and the dragon's den** (2026-12-31): two small snowballs and a large one, and one sleeping dragon, for each side. Battles 5, 7 and 9, "normal" against a player on "hard", everything unlocked, 25 seconds each: 7 of 11 and 9 of 11 won.

**The travelling circus and the hothouse** (2026-12-31): two cannons with two charges each, and two or three snapjaws, for each side. The same measurement: 8 of 9 and 8 of 9 won.

**The toy shop and the goat farm** (2026-12-31): two boxes with two charges each, and two goats, for each side. The same measurement: 8 of 10 and 10 of 10 won, 2.6 gloves and 5.0 spared blows in each battle. The plans toymakers and goatherds, battles 5, 7 and 9: 8 of 9 and 6 of 6 won. The laws surprise party and someone to blame, battles 3 and 5 in the first division: 3 of 6 each; 1.5 gloves, 3.8 spared blows.

**The pastry shop and the bathhouse** (2027-01-01): two stands with three cakes each, and three tubs, for each side. Battles 5 and 9, both with every faction once: 9 and 6 of 12 won, 3.6 cakes and 2.3 tubs in each battle, 5.8 squads washed away. The plans confectioners and bath attendants, battles 5 and 7: 11 and 9 of 12 won. The laws cake fight and spring cleaning, battles 3 and 5 in the first division: 5 of 10 each; 3.1 cakes, 1.8 tubs. Twelve battles say little (±28): they only show that both are used and nobody wins all or nothing.

**The hunting ground and the dormitory** (2027-01-01): two racks and two beds for each side. Battles 5 and 9, both with every faction once: 10 and 11 of 12 won, 8.7 throws and 3.3 naps in each battle. The plans boomerang throwers and sleepyheads, battles 5 and 7: 8 of 12 and 21 of 24 won. The laws many happy returns and siesta, battles 3 and 5 in the first division: 5 of 8 and 8 of 12; 0.8 throws, 1.2 naps.

**The fishing pond and the field kitchen** (2027-01-01): rods and pots for each side. Battles 5 and 9, both with every faction once: 10 and 12 of 12 won, 2.8 casts and 7.8 spoonfuls in each battle. The plans anglers and chilli cooks, battles 5 and 7: 10 and 11 of 12 won, 2.8 casts and 4.0 spoonfuls. The laws catch of the day and extra hot, battles 3 and 5 in the first division: 6 of 8 each, as many casts and spoonfuls.

The AI trades about once in two rounds there, in 7 of 10 cases with an enemy, and 8 % are traded back at once (44 free battles), so it needs no price as the hourglass does.

**How long the AI thinks** (`npm run thinking`, 2026-12-30): the first 40 commands of a fray at each of the 53 places, "hard", on the computer: median 15 to 153 ms, the slowest command 539 ms (bomb workshop) and 527 ms (crossroads).
On 2026-12-31 the two new places: at most 139 ms (doll house) and 215 ms (totem vale); the slowest of all measured was the crossroads with 513 to 538 ms.

**The quarry** (in place of others in battles 7, 10 and 11, in one battle of each league, and in free battles): three boulders for each side, a hole, a wall and room to roll. Measured on 2026-12-27, battles 5, 7, 9, 10 and 11, both sides
"normal", everything unlocked: 26 of 33 won after 7.6 rounds, boulders are kicked 8 times in each battle and hit something 4 times. Battle 9 is too easy there (9 of 9) and does not have it.

**The field of runes** (in place of others in battles 5, 7, 9 and 11, in one battle of each league, and in free battles): one rune of each kind for each side. Blue: shield 12. Red: the next attack does twice the damage. Gold: the next hit does nothing.
Measured on 2026-12-27, battles 5, 7, 9, 10 and 11, both sides "normal", everything unlocked: 24 of 30 won after 7.8 rounds, and all six runes are fetched in each battle. Battle 10 is too easy there (6 of 6) and does not have it; in the others 18 of 24.

**The thunder ponds** (in place of others where the field of runes is, and in free battles): two ponds and two or three storm jars for each side. Measured on 2026-12-27, battles 5, 7, 9 and 11, both sides "normal", everything unlocked: 20 of 24 won after 8.3 rounds; without anything unlocked 5.6 jars and kegs go off in each battle.
The storm callers (shooters with a pond and jars): battle 6, 17 of 18 won, so an easy plan that shows the rule.
Whether water that carries lightning and blasts that break planks (D112) make the lake, the walkways and the rapids harder was measured on 2026-12-27 against the same game without the two rules, battles 4, 10 and 11, both sides "normal": 57 of 75 won with them, 62 of 82 without. No difference.

**The red pit** (in place of others where the field of runes is, and in free battles): red sand in the middle, on which everybody does 30 % more damage and takes 30 % more. Measured on 2026-12-27, battles 7, 9, 10 and 11, both sides "normal", everything unlocked: 15 of 21 won after about 7 rounds.

**The grove of the healing trees** (in place of others where the field of runes is, and in free battles): four trees that give 5 health to whoever ends a turn beside them, and burn. Measured the same way, battles 9, 10 and 11: 13 of 18 won after about 8 rounds, 21 times somebody is healed (heroes and springs included), one tree or other obstacle is lost.

**The ice cellar** (in place of others where the red pit is, and in free battles): two or three frost pots for each side, a hole, spikes and a spiked post. Measured on 2026-12-27, battles 5, 7, 9, 10 and 11, both sides "normal", everything unlocked: 17 of 30 won after 8.7 rounds, 4.8 pots go off and 2 squads fall in each battle.

**The lodestone rocks** (in place of others in battles 7 and 11, in one battle of each league, and in free battles): two lodestones for each side, two calls each, with spikes, a hole and a keg near them. Measured the same way: battles 7, 10 and 11 11 of 18 won after about 8 rounds, 5.6 calls and 13 squads drawn in each battle. Battles 5 (2 of 6) and 9 (0 of 6) are too hard there and do not have it.

**The tideway** (wherever the lodestone rocks are): two rivers with holes near them, and after every second round the water runs the other way (`rhythm` with two currents: no rule of its own). Measured on 2026-12-28, battles 5, 7, 9, 10 and 11,
both sides "normal", everything unlocked: 18 of 23 won after about 7 rounds, the water turns 2.9 times in each battle and carries somebody 23 times.

**The mushroom ruins** (wherever the tideway is): one or two rows of columns for each side, a hex between each two (`spaced` in the recipe), and two mushrooms each, with holes near them. Measured on 2026-12-28 the same way: 19 of 30 won after about 9 rounds, 5.8 columns fall and 1.1 squads
are thrown back in each battle. Battle 9 (2 of 6) is too hard there and does not have it.

**The oil mill** (wherever the mushroom ruins are): two oil kegs for each side, powder and wood beside them, and a hole at the end of the slide. Measured on 2026-12-29, battles 5, 7 and 9, both sides "normal", everything unlocked: 11 of 18 won after about 8 rounds, ground burns down 4.8 times in each battle.

**Steam** (all water, 2026-12-29): the thunder ponds 11 of 14 won and 1.6 clouds of steam in each battle, the rapids 8 of 14 and 2.5.

**The turning works** (wherever the oil mill is): two turntables for each side between holes and spikes. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 13 of 18 won after about 8 rounds, 2.8 turns in each battle and 3.4 falls.

**The dry valley** (wherever the turning works are): two dry rivers for each side and one dam each. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 15 of 18 won after about 7 rounds, a dam breaks in every battle, 2.6 fall.

**The old mine** (wherever the dry valley is): two lines of rails for each side with a cart at the end of each. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 13 of 18 won after about 7 rounds, 2.2 are hit by a cart in each battle and 1.4 fall.

**The fun fair** (wherever the old mine is): two seesaws, holes and a gong for each side. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 15 of 18 won after about 8 rounds, 1.6 are thrown off a seesaw in each battle and 2.6 fall.

**The bee garden** (wherever the fun fair is): two or three hives, a pond and a thicket for each side. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 15 of 18 won after about 7 rounds, bees go for somebody 6.2 times in each battle and sting 5.7 times. With two ponds for each side they stung only 2.6 times.

**The gorge** (wherever the bee garden is): a hole with a rope bridge for each side. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 10 of 14 won after about 8 rounds, 1.9 bridges fall in each battle.

**The snowy slope** (wherever the gorge is): two slopes, a gong and kegs for each side. Measured on 2026-12-29, battles 5, 7 and 9, everything unlocked: 10 of 13 won, 3.2 avalanches in each battle.

**The lake with the rafts** (wherever the snowy slope is): a pond with a raft and a keg on it for each side. Measured on 2026-12-29, battles 1 and 12: 10 of 24 won (the gorge in the same battles: 7 of 12), the rafts drift 9 times in each battle, and about two squads are lost.

**The hall of mirrors** (wherever the lake is): a lamp and two mirrors for each side. Measured on 2026-12-29, battles 1 and 12: 8 of 12 won, 3.3 mirrors are turned in each battle.

**The geyser field** (wherever the lake is): two geysers for each side that take turns, one in front of a hole, the other one towards the enemy, and a gong. Measured on 2026-12-30, battles 1 and 12: 18 of 24 won, one squad falls in each battle.

**The quicksand** (wherever the geyser field is): two hollows of wet sand, up to four hexes wide, that nearly meet in the middle. On foot whoever takes three steps gets through the narrow parts with one turn in it, the wide ones need a friend on the other side or behind. Measured on 2026-12-30, battles 1 and 12: 20 of 24 won, one friend is pulled out in each battle.

**The edge** turns into lava from round 10 on (7 health), ring by ring. Until 0.29.0 it was round 8, which was too early for the maintainer; the law "closing in" went from round 5 to 7 with it.
With round 10, battles 7 and 11, 24 battles: the longest took 15 rounds, 10 won. Before, with round 8, measured on 2026-12-26, battles 7 and 11, both sides "normal", 24 battles with the same seeds: the longest took 12 rounds
instead of 15 and 17, and as many were won (12). With a middle that stays safe battles took as long as before, also when it began in round 6.

**Levers and spike grates** in the same three places: a lever beside each army brings up the spikes of every grate and lets those down that are up. Each works once. Measured on 2026-12-25,
battles 7 and 8, AI on both sides, 22 battles: 30 pulled, 22 of them hurt somebody.

**Fire:** kegs (5 health) and the blasts of the demons (4) leave the ground burning until the end of the next round. Bombs of the dwarves, grenades and plague do not: that way
fire stays the mark of the demons, and a blast in the middle of the enemies is worth more than the hit alone. Measured on 2026-12-25, battles 6, 8, 10 and 12, both sides "normal": 39 of 74 won with spikes and fire, 34 of 59 in 0.22.0, which is no difference
at this number.

**Wood** (palisades, crates, spiked posts), asked for by the maintainer: burns down as soon as fire reaches it, and all around it burns (5 health) until the end of the next round. Palisades stand in the powder store, on the misty moor and where the law "palisades" holds.
Measured on 2026-12-26, powder store, battles 6, 9 and 10, both sides "normal": 21 of 29 won, 6.7 obstacles lost in each, before with the same seeds 21 of 30; law "palisades", league 1, battles 3 and 5, 15 of 22.

Measured on 2026-12-25, strong AI against normal: battles 2 to 12 78 % won (188 battles), on the fixed boards before 73 % (132). The first battle 56 %, before 83 %
(120 each): on the fixed practice yard the player had the better place.

| Obstacle | Rule |
|---|---|
| Powder keg | Rolls 4 hexes when kicked. Blows up when it hits something, is shot at, or another blast reaches it: 14 attack on it and around it, friend and foe |
| Poison cauldron | Rolls 3 hexes when kicked. Boils over when it hits something, is shot at, or a blast reaches it: poisons everybody on it and around it, 4 in each of three turns, friend and foe |
| Frost pot | Rolls 4 hexes when kicked. Bursts like a keg, but with 7 attack: the ground on it and around it turns into ice, and fire there goes out |
| Oil keg | Rolls 4 hexes when kicked. Bursts like a keg and hurts nobody: the ground on it and around it turns into oil, which is slippery and burns down at once wherever fire reaches it (7 health, one more round) |
| Bouncy mushroom | Whoever is shoved, pulled or blown against it, also from right beside it, flies 3 hexes back over everything. It hurts nobody by itself |
| Wobbly column | Whoever stands next to it can push it over: it falls 2 hexes away from them, attack 14 for friend and foe there, and takes the next column along. A blast beside it does the same. 25 % less damage from shots while it stands |
| Turntable | Whoever stands next to it can turn it: everybody on the six hexes around it moves on by one, clockwise and at once, friend and foe, also whoever turns it. Whoever defends stays and is in the way. Two turns |
| Dam | Whoever stands next to it can break it, a blast does it as well: all dry river beds fill up, become currents and take along whoever stands in them. Both dams go at once |
| Mine cart | Whoever stands next to it can push it away from them: it follows the rails to their end, hits everybody on the way once with 6 attack and 2 more for each hex it has come, friend and foe, and shoves them before it. Whoever defends stops it. It stays and can be pushed back |
| Beehive | Any blow, shot, blast or shove against it breaks it. The bees go for whoever is nearest, friend or foe, and cost 3 health at the start of each turn until that one walks through water or fire. If they fall, the bees go for the next one |
| Bridge post | Holds a rope bridge. Whoever stands next to it, but not on the bridge, can cut it loose, and so does a blast; fire on the bridge does it as well: all of it falls, with everybody on it |
| Lodestone | Whoever stands next to it can wake it: everybody else up to 3 hexes around is drawn 2 hexes towards it, friend and foe, unless they defend. Two calls |
| Boulder | Rolls 5 hexes when kicked and stays. Hits whoever is in its way with 5 attack and 3 more for each hex it has rolled, friend and foe, and pushes them one hex on. Needs a run-up of one hex |
| Wall | Half the damage from shots for whoever stands right behind it |
| Crates | In the way until a blast sweeps them away or fire burns them down |
| Palisade | As a wall, but made of wood |
| Cage | Whoever stands next to it can free a champion of their own people instead of attacking: 60 % health, fights from the next round on |
| Lever | Whoever stands next to it can pull it once: spike grates and spikes swap |
| Ballista | Whoever stands next to it can fire it: 13 attack for everybody within 5 hexes in a line, straight away from them, friend and foe. Two bolts. Made of wood |
| War banner | Whoever stands next to it does 25 % more damage, friend and foe. Made of wood and cloth |
| Gong | Whoever stands next to it can strike it: everybody else up to 2 hexes around flies 2 hexes away, friend and foe, unless they defend. Two strokes |
| Pillar | In the way, 25 % less damage from shots |
| Spiked post | 9 health for whoever is pushed or pulled against it, also from right beside it. On the ramparts, in the field of pillars and in the coliseum. Measured on 2026-12-26, battles 3 and 11, both sides "normal", 24 battles: 1.2 times in each |

## 3. Factions

The same roles everywhere, five from the beginning and four to unlock, so that whoever knows one faction knows what to expect of the next.

| Faction | Way to fight | Fighter | Shooter | Guard | Caster | Champion |
|---|---|---|---|---|---|---|
| Humans | Balanced, with a healer | Swordsman | Crossbowman | Shield guard (push 2) | Priest of light (heal) | Knight |
| Orcs | Hit hard, little armour, long shoves | Brawler | Axe thrower | Battering ram (push 3) | Shaman (poison) | Berserker |
| Dark elves | First to act, fragile | Blade dancer | Shadow archer | Chain warden (pull) | Storm witch (push from afar) | Assassin |
| Demons | Fire that hits everyone, pull enemies close | Imp | Fire spitter (blast) | Hornbearer (push 2) | Tormentor (pull 3) | Fiend |
| Dwarves | Slow, armoured, bombs, the only ones who stun and raise rocks | Axeman (later stuns) | Bolt marksman | Shieldbearer (rock wall) | Runesmith (shield) | Bombardier (blast) |
| Necromancers | Poison and mending | Skeleton warrior | Bone archer | Tomb guard (push 2) | Caller of the dead (raises the fallen) | Reaper |

**Balance between them** (`npm run peoples`, AI against AI, "normal", same roles on both sides, skirmish and fray in turn). Goal: 45–55 % in all, 35–65 % for each pairing.
Measured on 2026-12-27, percent won:

| | Humans | Orcs | Dark elves | Demons | Dwarves | Necromancers |
|---|---|---|---|---|---|---|
| Before, 160 battles each | 72 | 53 | 61 | 38 | 14 | 63 |
| After, 240 battles each | 48 | 50 | 57, then one health less for the blade dancer: 52 | 47 | 48 | 50 |
| 2026-12-28, each with what only it can do and 1–5 % more or less health, 120 battles each | 53 | 43 | 54 | 47 | 55 | 48 |
| 2026-12-29, two seeds, about 250 battles each (±6) | 51 | 52 | 53 | 54 | 42 | 46 |
| 2026-12-29, with 1.12.0, one seed, 80 battles each (±11) | 48 | 55 | 28 | 60 | 55 | 55 |
| 2026-12-29, with bridges, snow, rafts and light, three seeds, about 117 battles each (±9) | 55 | 51 | 45 | 47 | 52 | 51 |
| 2026-12-30, with geysers, quicksand and seesaws that throw everybody, four seeds, about 240 battles each (±6) | 50 | 42 | 57 | 55 | 48 | 47 |
| 2026-12-30, with smoke pots and hourglasses, four seeds, about 130 battles each (±9), humans 318 (±6) | 47 | 57 | 53 | 53 | 53 | 46 |
| 2026-12-30, with trading stones and bombs, three seeds, 240 battles each (±6) | 55 | 50 | 44 | 51 | 56 | 45 |
| 2026-12-31, with voodoo dolls and totems, three seeds cut short, about 144 battles each (±8) | 51 | 54 | 53 | 39 | 59 | 44 |
| 2027-01-01, with cakes and tubs, three seeds cut short, about 98 battles each (±10), humans 240 more by themselves (±6) | 52 | 43 | 47 | 53 | 41 | 47 |
| 2027-01-01, with boomerangs and beds, only orcs and dwarves by themselves, two seeds, about 160 battles each (±8) | | 55 | | | 48 | |
| 2027-01-01, with fishing rods and chilli, the other four by themselves, two seeds, about 160 battles each (±8), demons 130 (±9) | 51 | | 52 | 46 | | 49 |

The 28 % of the dark elves were mostly the seed: 53 % in 160 battles with another one, 48 % in 450 in the same eight places with other boards, 45 % in 287 in the three new places, so 46 % in 977. No value was changed. But the place matters much for them:
73 % at the brink and 66 % on the heights, 32 % in the quarry and 20 % in the misty moor (50 to 60 battles each), where their archers see nobody.

In the last row the humans had 39 % after those four seeds and 52 % in 189 battles of their own with two others, so no value was changed. Orcs seemed to win 69 % against humans (some 60 battles).
Measured again with nothing but this pairing (`--against`): 61 % of 129, 63 % of all 215 (±7), at the edge of the goal, so no value was changed.

With the four rules after 1.12.0 no value was changed either: single seeds gave the dark elves 58, 53 and 25 % and the demons 39, 53 and 48 %, all three together stay within the goal.

The 42 % of the orcs and the 57 % of the dark elves on 2026-12-30 did not come back when each was measured alone, 160 battles each (±8): 55 and 54 %. No value was changed.

The 39 % of the demons and the 59 % of the dwarves on 2026-12-31 did not come back either when each was measured alone with another seed, 160 battles each (±8): 51 and 52 %.
All battles together give about 45 and 55 %, at the edge of the goal. No value was changed; look at these two first next time.

The dwarves once more with a third seed, 160 battles: 50 %, so 45 % in 410 (±5), and with 5 % more health 51 %. No value was changed: a single run of 80 battles is off by up to 11.

What made the difference: dwarves had less armour than humans although they are slow, now they have more. The battles of the tournament are as hard as before (76 of 120 won, both times),
but dwarves win 14 of 20 there instead of 7. Whoever changes values has to run `npm run puzzles` and `npm run lessons` too: the enemies there have their own health.

To unlock (`look/unlocked.ts`):

| Faction | Skirmisher | Specialist | Far shooter | Colossus |
|---|---|---|---|---|
| Humans | Lancer | Grenadier (blast) | Archmage | Iron giant |
| Orcs | Spear hunter (later pulls) | Brewmaster (heal) | Rock hurler | Troll (heals itself) |
| Dark elves | Knife thrower | Veil weaver (barrier) | Night hunter | Obsidian colossus (pull) |
| Demons | Lasher (later pulls) | Blood priest (heal) | Warlock | Behemoth (breathes fire) |
| Dwarves | Hammer thrower (stuns) | Hook thrower (pull) | Cannoneer | Stone golem |
| Necromancers | Vampire (drains life; its id is `wraith`) | Plague bearer (blast) | Lich | Bone giant |

**Traps:** from the second rank on (talent "Craft"), five kinds who shove, pull or throw bombs learn to set one beside themselves, ready again after two turns: grenadier and tomb
guard 8 harm, battering ram and chain warden 10, bombardier 12. The demons have none, fire is their way. What to try: pull or push somebody into it, or bar a bridge.
Measured on 2026-12-25, battle 7, AI on both sides, 32 battles: 47 traps set, 8 stepped into. Most of them bar a way.

**Ranks and talents** (`factions/ranks.ts`), in percent of the first rank. Enemies always have the first talent of each rank.

| Rank | Talent | Health | Attack | Besides |
|---|---|---|---|---|
| 2 | Craft; stamina for kinds that have nothing to learn | 122 | 115 | Craft: a new ability |
| 2 | Might | 114 | 132 | |
| 3 | Plate | 148, after might 140 | 132, after might 150 | Armour +1 |
| 3 | Haste | 134, after might 126 | 132, after might 150 | Speed +1, initiative +3 |
| 3 | Mastery, for whoever has an ability | 134, after might 126 | 132, after might 150 | Every ability a third stronger, one hex further, ready a turn sooner |
| 3 | Craft, after might | 126 | 150 | Learns after all what the others learned on the second rank |
| 3 | Long sight, for shooters without an ability | 134, after might 126 | 132, after might 150 | Range +1 |
| 3 | Frenzy, for fighters without an ability | 134, after might 126 | 152, after might 170 | |

So everybody has three to choose from on the third rank, and there are six ways to get there. Measured on 2026-12-25, league 1, battles 2, 3 and 5, both sides "normal", 54
battles each: plate 46 won, haste 41, the third talent 42, which is no difference at this number.

Forms of the same rank look the same.

## 4. Look

Toy figures on a floating island in the evening. Faction colours: humans blue, orcs green, dark elves violet, demons red, dwarves gold, necromancers
teal. Put together from free parts (`docs/ASSETS.md`) in `look/models.ts`; higher ranks are larger and carry helmets, capes and better shields.

**Outlines.** Whoever is seen from afar is known by the shape, not by the colour. Each of the nine roles has its own (`look/roles.ts`), each faction makes it in
its style, and it grows with the rank: a crest for fighters, a quiver for shooters, broad shoulders and a small head for guards, a robe down to the ground for
casters, a tabard for champions, a pennant for skirmishers, a pack for specialists, floating lights or a heavy load for far shooters, arms like trunks for colossi.
Those who have merged have a shape by what they are called (`look/forms.ts`): heralds carry something that towers on their back, bulwarks are built like a
building or a rock, strikers ride or crawl. Legends have two of these and a crown, titans all three. See them: `npm run figures -- --story arena --rank 3`.

| | Herald | Bulwark | Striker |
|---|---|---|---|
| Humans | wings of feathers | castle | horse |
| Orcs | drums | rock with grass on it | boar |
| Dark elves | crescent moon | crystals | spider |
| Demons | wings of a bat | gate of hell | snake |
| Dwarves | organ and horns | vault with runes | steam wagon |
| Necromancers | bells | gravestone | horse of bones |

**Light** (`look/moods.ts`): each board has its time of day. Yard: before noon. Brink: cold morning with mist. Ramparts: sunset. Bridges: full moon. Powder: embers.
Columns: high noon. Coliseum: gold of the evening.

**Effects** (`look/effects.ts`): each kind of magic has its colour: holy gold, spirits green, dark elves violet, demons blood and fire, runes blue, the dead teal. Gunpowder
smokes, colossi raise dust, a spark on the barrel says that it can burst. Bubbles rise from whoever is poisoned, lights circle whoever has a shield.

**Sound** (`look/sounds.ts`): steel by default; orcs and demons growl, bones rattle, dwarves fire guns, wardens clink with chains, colossi stamp.

**Music** (`look/music.ts`): one piece for each faction. In the camp one's own is heard, in battle first that of the enemy, then one's own, in turn. Silence for the blow that
decides, so that victory and defeat are heard.

**Title screen** (`look/skits.ts`, `look/skitsMore.ts`, `look/skitsThings.ts`, `look/skitsWinter.ts`, `look/skitsCircus.ts`): twenty-five short scenes without words, about 12 seconds each. The chase (whoever hunts is hunted next), the keg (it does go off), the cure (healing hurts
the dead), the shrunk troll, the thief (takes the chest and its sleeping guard), the dance, the apple, the steps (the small one stamps loudest); since 0.39.0 the hiccups (out of the cauldron), the echo of a gong, the duel (and whoever heals it), the cage (one good turn),
the cannonball (the world is round), the statues (nobody has moved) and the ball; since 1.21.0 the potato (a bomb nobody wants), the trade (the place of the other one is always better), the slow one with the hourglass, and the vanishing trick. A figure that is tapped jumps, at the third
tap it falls over. When somebody heavy stamps, the letters of the name hop. Look at them: `npm run skits`.

**Before a battle** (`look/preludes.ts`, animals and things in `look/animals.ts`, since 1.7.0): about once in ten battles somebody is on the field who has nothing to do with it, until
the armies march in. The deer (the fawn hears it last), the skeleton in the sun (comes back for its parasol), three orcs and the duck they run from, the archmage with a map, the dwarf who counts
sheep (and falls asleep), the orc who has just swept the field, the ducklings (nobody is left behind) and the dwarf with the horn (it was not him);
since 1.20.0 (`look/preludesMore.ts`) the dwarf with the hourglass (and an egg on the fire), the witch who opens a smoke pot, the guard who only turns his back to the banner once, and the skeleton that lets go of a boulder; since 1.24.0 the witch whose doll does hurt somebody, and the totem that has been won too often. Only peoples that do not fight. Any tap ends it;
none in puzzles, lessons, the tutorial, online, with the speed "off" or with reduced motion, and none on boards without a free, level row. Look at them: `npm run skits -- deer`, without the armies.

## 5. Ideas

Bosses larger than one hex (D56 says why they are not)

### What only one faction can do

Asked for by the maintainer on 2026-12-27: the factions share nearly all abilities, so they play too much alike. Each gets something nobody else has. It replaces
what is there, because two abilities for each fighter stay the limit. One small package for each row, measured with `npm run peoples` before and after, and the AI has to understand it first.
Puzzles and exercises are checked again each time. Built so far: both rows of the dwarves, the vampire (necromancers 51 % instead of 52 %, 200 battles each, ±7) and the battle rage
(orcs 51 % instead of 48 %; 55 % before all of them got 4 % less health). The others came together and were evened out together (table in §3): one after the other, each had
moved those before it. The AI darkened and scared rarely at first; since `BEYOND` in `src/ai/battle/choose.ts` it does so in every other battle.

| Faction | Its own | What keeps it fair |
|---|---|---|
| Dwarves ✅ | Stun: the enemy loses the next turn. Hammer thrower from the beginning (two hexes), axeman from the second rank on (beside them) | Reloads for three turns, never twice in a row for the same one, never against leaders and others who are steady |
| Dwarves ✅ | Rock walls, an idea of the maintainer: three hexes in an arc, up to three away, to part enemies from their friends. The shieldbearer, and masters among the dwarves, instead of the barrier that the dark elves have as well | They stop both sides, crumble after the next round, and blasts sweep them away |
| Humans ✅ | Morale, in the game “courage”: every hit brings 1, every routed enemy 2 more, and with 14 the next attack strikes twice. **Decided: no chance in it** | Everybody sees how full it is |
| Humans ✅ | Enchanted weapons for two attacks of an ally: fire (6 more damage past armour) or, from the second rank on, ice (no answer). The archmage, instead of a shield | It costs the archmage a turn, reloads for two. No extra against the undead or demons yet: the choice of faction should not decide a battle |
| Necromancers ✅ | Vampire, in place of the wraith, who poisoned from afar like four others: fast, strikes beside the enemy, and half of the health it takes is its own | 26 health, so a shield, a guard or two at once stop it |
| Necromancers ✅ | Raise the fallen, friend or foe, as rattlebones (`factions/summoned.ts`): the caller of the dead, instead of a poison | Each of the fallen once, 12 health at every rank, up to three hexes away, reloads for two turns |
| Orcs ✅ | Bloodlust, in the game “battle rage”, because their first order has the other name already: whoever falls, on either side, makes all orcs 4 % stronger (`rage` in `fused.ts`) | 20 % at most, so that whoever leads does not run away with it |
| Orcs ✅ | Fear: an enemy runs two hexes away and strikes nobody back in this round. The shaman from the second rank on, instead of a shield | Never leaders and others who are steady, reloads for two turns |
| Demons ✅ | Call an emberling: the tormentor from the second rank on, instead of a poison | One for each caller, gone with the caller, 12 health |
| Demons ✅ | Teleport, from and to burning hexes: the fiend, who had nothing of its own (`firewalks`). Fire does not hurt it either | The enemy can stand on them, and there has to be a fire on both sides |
| Dark elves ✅ | Darken everything up to two hexes around a place, so that nobody just walks out of it: whoever stands there only reaches close by. The storm witch from the second rank on, instead of a poison | Until the end of the next round; nothing is hidden, and it counts for both sides |

Order: stun, vampire and bloodlust; then raising and calling, which are the same rule; then darkness, morale, fear, teleport and weapons.

## 6. Concept: gems, talents, a team that grows

Asked for by the maintainer on 2026-12-25, with Idle Heroes as the picture in mind, but with battles fought by hand. That is why we take only half of it:
collecting over many battles would soon be work. **Every victory has to lead to a decision.**

| Part | Rule | Step |
|---|---|---|
| Team | 10 fighters at most. Also shortens the last battles | 1 ✅ |
| Rising | With enough experience nobody rises by themselves any more: it costs gems, more for a higher rank | 1 ✅ |
| Talents | With every rank one of two | 1 ✅ |
| Gems | Before a battle the player chooses between easier and harder enemies; harder ones bring more | 1 ✅ |
| Recruiting | Costs the same gems, open choice, nothing is drawn at random. So the question is always: somebody new, or somebody better? | 1 ✅ |
| Levels | On the third rank and for whoever has merged: 50 experience, 15 more for each further level, 10 levels at most. Each: shield 2 at the start of each battle and a choice of health 4, attack 1 or initiative 2 | 2 ✅ |
| Team that stays | After the tournament on into the leagues, six battles each, against ever harder enemies | 2 ✅ |
| Larger talent trees | A third talent on the third rank (§3) | 3 ✅ |
| Merging | Two of different roles, both at least of the second rank, become a colossus of the third for 3 gems, or a master, a legend, a titan (below) | 3 ✅ |
| Equipment | One piece each, for whoever needs it most (§7) | 4 ✅ |
| Talent tree | From level 5 on, three branches of three talents, 1, 2 and 3 points, 5 talents each at most (`perks.ts`) | 6 ✅ |
| Bosses | Lead three kinds of battles (§8) | 5 ✅ |
| Seals | A second currency that only bosses bring (§9) | 5 ✅ |

**The catch of step 2, and the answer.** Fixed enemies become too easy, and if they simply grow along, levels mean nothing. So both sides grow, but only the team has a limit:
10 levels. The enemies get one level more in each league, and from the second one on a fifth more of them come a rank higher. At first the team pulls ahead, later the
enemies do. The question is how far it gets. A new tournament still begins with nothing: what is unlocked stays choice, not an advantage.

**Levels by experience** (since 0.41): before, 5 levels for gems. Now gems are for merging and experience for levels. Whoever had levels can choose for each of them. Measured on 2026-12-27, everything
unlocked, both sides "normal", without merging, 12 to 16 battles each (± 25 points): league 2 won 13 of 16, league 4 11 of 14, league 6 8 of 12. Without training enemies nobody lost before league 7.

**Why a level is a shield** and not health or attack: it needs no new rule and no new save format, the AI and the forecast know it already, and everybody sees it (⛨).

Measured on 2026-12-25, both sides "normal", 36 battles for each league (24 for the sixth; about ± 8 points, for the sixth ± 10): league 1 about 70 % won, league 2 69 %, league 3 81 %, league 6
29 %. `npm run ladder -- --division 2 --player normal`. In the code a league is a `division`, because "league" is a faction of the Great Ebb.

**Relics** (`heirlooms.ts`, since 0.43, suggested by the maintainer): before battles 4, 7 and 10 and at the beginning of each league the player takes one of three for the whole army, six at most, each once. Twelve in all: small gains
for everybody (initiative 3, health 6, shield 6, a gem for each victory, 30 % more experience), gains with a price (armour, speed, attack, nobody can be shoved), and three that change every board for both sides (kegs, water and storm jars, boulders). The enemies have none.
Measured on 2026-12-27, battles 8 and 11, both sides "normal", everything unlocked: 8 of 12 won with relics, 7 of 12 without (± 28 points). `npm run ladder -- --relics any`.

**The tally** (`core/ladderTally.ts`, `titles` in `arenas.ts`, since 0.43): what an army has done in all its battles, at the end of a tournament and under "More": battles, who fell, enemies in the chasm, the largest blast, the strongest blow. Six titles for whoever
does something often (10 in the chasm, 8 beaten by the ground, 15 hits warded off, 4 leaders, 4 in one blast, a blow of 60). An army from before 0.43 begins to count now.

**Two currencies, two sources:** everything usual competes for gems. Seals come only from bosses and buy only what gems cannot (§9). The rules count in any resources of the
pack (`purse`, `cost`), so it was data only.

**No events for now**, as the maintainer wishes.

**Merging** (measured on 2026-12-25, 180 battles each, about ± 7 points): two squads in one place are only worth it as a colossus of the *third* rank (43 % won
against 44 % without merging); of the second rank it is 29 %, of the first 20 %. With 10 places it makes more sense than before, because it frees one. It would be a special way
to rise: from two *different* roles, never "three of the same", which would be collecting, not deciding.

**Built like this** (`merges` in `arenas.ts`, `src/core/ladderMerge.ts`): only once the colossus itself is unlocked and its battle has come, so nothing is given away early.
The player chooses the last talent. Experience begins anew, the higher level of the two stays. Measured on 2026-12-25, league 1, battles 2, 3
and 5, everything unlocked, both sides "normal", 54 battles each: 43 won without merging, 47 with merging whenever the army is full.

The whole overview for players, by faction and with names: [arena-units.md](arena-units.md), made by `npm run unit-pages`.

**Masters, legends, titan** (`factions/fused.ts`, `look/fused.ts`): the same roles with the same gift in every faction, so that whoever knows one knows what is coming. The other
ability comes from the people. None of them can be recruited or has ranks; what they can still get are levels and equipment.

| Tier | Role | From | Gift | Battle | Gems |
|---|---|---|---|---|---|
| Master | Herald | Caster or specialist, with any other | Rouses: the next attack of somebody else is worth double | 5 | 6 |
| Master | Bulwark | Guard or colossus, with any other | Wards off the next 3 hits | 5 | 6 |
| Master | Striker | Fighter, champion, skirmisher or a shooter, with any other | Gathers force for 3 turns, then hits three times as hard | 5 | 6 |
| Legend | Guardian | Herald and bulwark | Rouses and wards | 8 | 14 |
| Legend | Marshal | Herald and striker | Rouses and gathers force | 8 | 14 |
| Legend | Conqueror | Bulwark and striker | Wards and gathers force | 8 | 14 |
| Titan | Titan | Two different legends | All three, force after 2 turns, cannot be shoved | 12 | 30 |

Each tier is one star and one more thing to do: masters ✦ have two (the gift and what their people can do), legends ✦✦ three, a titan ✦✦✦ four.

Warding off pauses 8 turns: with 3 to 5 some battles took 30 rounds, because three hits in four turns make somebody nearly invulnerable against a single enemy.

A pair that fits several masters chooses. A titan is eight fighters and more than 130 gems, so it is a goal for the leagues. First measurement on 2026-12-27, league 1, battles 2, 3 and 5,
everything unlocked: 13 of 17 won without merging, 17 of 18 with merging whenever possible (`--merge all`; a small sample, about ± 20 points).

**Talent tree** (`perks.ts`): wrath (attack, at the end gathering force), bastion (health and armour, at the end warding off 2 hits from oneself), command (speed, at the end rousing others). Points:
1 for each leader in the tournament, in each league 1 for the third battle and 2 for the leader, 3 with long odds. So a whole branch takes two leagues, and the points are a reason
to dare more. An old fighter who never merges can get a master's gift this way.

**Enemies merge too** (`merged` of the division): from the second league on one master, then two, a legend, a legend and a master, a titan, at last all three tiers. Each takes the place of the enemy with
the lowest rank; in the place of two it changed nothing (14 of 20 won against 15 of 22). Measured on 2026-12-27, everything unlocked, both sides "normal", 11 to 18 battles each (± 20 points or more):
league 4 without merging 12 of 18, with merging 10 of 11 in 10 rounds; league 9 without merging 0 of 12, with merging 4 of 8, but in 21 rounds, which is long.
Two charged titans waited for each other: whoever came close first got four times the blow. Since then lava, attacks and answers get 50 % harder with each round from round 10 on (`rage`): league 9 with
merging 15 rounds, 18 at most. With 20 % for the attacks alone nothing changed.
After that whoever merged won 22 of 24 in leagues 9 and 12, so two titans come from league 9 on and three from league 11: leagues 8 and 9 10 of 11, leagues 10 to 14 11 of 15 (5 battles
each). Without merging league 6 5 of 7, league 9 0 of 6 already before that: from there on nobody gets by without it.

**Enemies who adapt** (`balance` in `arenas.ts`, only in the leagues, D174; suggested by the maintainer, whose humans had become too strong in league 4): the enemies are merged and trained until they are as strong as
the own army. After each victory they get 5 % stronger, after each defeat 10 % weaker, from 35 % below to 60 % above. Measured on 2026-12-31, humans, both sides "normal", everything unlocked, 16 to 22 battles each
(± 25 points): before, league 1 44 of 48, league 2 47 of 48, league 4 41 of 42 and league 6 34 of 34 won; since then league 1 15 of 22, league 2 9 of 20, league 4 12 of 18, league 7 8 of 16.
Two people: with the own armies of the measurement the weaker one won 2 of 18 without upgrades and 12 of 17 with them (D175).

## 7. Equipment

Between the battles the player buys pieces and gives them to fighters (`items` and `ladder.gear` in `arenas.ts`, `src/core/ladderGear.ts`). There is one of each, a fighter
carries one at most, and all of them can be handed out anew before each battle. So the question is never "more", but "who needs it today?".

| Piece | Gems | From battle | |
|---|---|---|---|
| Honed blade | 2 | 3 | Attack +3 |
| Heavy mail | 2 | 3 | Armour +2, initiative −2 |
| Feather boots | 2 | 4 | Speed +1, initiative +3 |
| Heartstone | 3 | 5 | Health +12 |
| Mask of wrath | 3 | 6 | Attack +6, armour −2 |
| Falcon glass | 3 | 7 | Range +1, only for shooters |

Measured on 2026-12-25, battles 5, 8 and 11, both sides "normal", 54 battles each: 36 won without equipment, 32 when a third of the purchases go into it as soon as half of the
army is there, which is no difference at this number. Bought from the beginning it was 29: early on, two gems are missing for one more fighter. So a piece is a choice and not a
must; it pays for itself once the ten places are taken (`npm run ladder -- --gear`).

## 8. Bosses

Battles 6 and 12 and the last one of each league are led by the leader of the faction (`factions/bosses.ts`, `look/bosses.ts`). Each shows with two abilities what the
faction is about. They cannot be shoved, and below half health they do more damage. They have fewer others with them than a usual battle would.

| Leader | Health | Abilities | Below half health |
|---|---|---|---|
| Iron King | 105 | Pushes 3, shields others | +20 % |
| Warlord | 125 | Pushes 4, heals himself | +40 % |
| Shadow Queen | 85 | Pulls 3, poisons, strikes from two hexes | +20 % |
| Ember Lord | 105 | Breathes fire, pulls 3 | +30 % |
| Rune Lord | 100 | Throws bombs, sets traps (14) | +20 % |
| King of the Dead | 100 | Poisons, heals others | +20 % |

With the blow that takes them below half health, the ground around them breaks (`upheaval`), under friend and foe:

| Leader | Ground | Up to | What it means |
|---|---|---|---|
| Iron King | Rubble | 2 hexes | Slow, and cover for whoever stays |
| Warlord | Mud | 2 hexes | Slow: nobody gets away from him quickly |
| Shadow Queen | Webs | 2 hexes | Costs 3 movement, and she strikes from two hexes |
| Ember Lord | Fire | 2 hexes | 5 health for each turn in it, until the end of the next round |
| Rune Lord | Spikes | 1 hex | 8 health for each turn in it |
| King of the Dead | Graves | 2 hexes | 5 health for each turn in it |

Measured on 2026-12-26 with it: battle 6 won 13 of 18 times, battle 12 11 of 18, the last one of league 1 9 of 24 (10 of 24 without it, same seed). So it changes how such a
battle goes, not how hard it is.

Every other round each of them announces a blow (`omen`, GD §6) on the nearest enemy and everybody beside that place, about as hard as one of their own:

| Leader | Reaches | Attack |
|---|---|---|
| Iron King | 5 hexes | 14 |
| Warlord | 4 hexes | 17 |
| Shadow Queen | 6 hexes | 12 |
| Ember Lord | 5 hexes | 14 |
| Rune Lord | 6 hexes | 15 |
| King of the Dead | 5 hexes | 13 |

Measured on 2026-12-27, battles 6 and 12, `--veteran`, both sides as usual: won 18 of 21 with it, 18 of 22 without. Battle 6 takes longer (9.4 instead of 7.7 rounds), because everybody moves away. Too few battles to see a small difference.

What helps against them: poison and ground that hurts go past the armour, traps hold them, and with two at once each one flanks.
Measured on 2026-12-25, both sides "normal", 18 battles each, before the ground broke: battle 6 won 14 times, battle 12 12 times, the last one of league 1 13 times. With larger escorts it had been 3 and 8.

## 9. Seals

Whoever beats a leader gets their seal: 1 in battle 6, 2 in battle 12 and at the end of each league, half as much again against the odds (so 3 instead of 2). Seals buy pieces of
equipment (§7) that let anybody do what otherwise only some kinds can. They are for sale from battle 6 on, so that everybody knows what the first leader is worth.

| Piece | Seals | |
|---|---|---|
| Grappling chain | 1 | Pulls 2 hexes, range 3, ready again after two turns |
| Iron jaws | 1 | Sets a trap with 10 harm beside oneself, after two turns |
| Runestone | 1 | Shield 10 for somebody within 3 hexes, after two turns |
| Phoenix feather | 1 | Heals oneself by 16, after three turns |
| Ember heart | 2 | Blast with attack 11, range 3, leaves fire, after three turns |
| Crown of the defeated | 2 | Health +15, attack +4, armour +1 |

8 seals buy everything: 3 in the tournament, 2 in each league, so it takes until the third league, or less for whoever dares more. After the first leader there is one seal and
four pieces to choose from. Measured on 2026-12-25, both sides "normal", 18 battles each with equipment: battle 8 won 8 times, battle 11 16 times.
