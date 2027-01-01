# The campaign of the Arena (*Factionfall*)

Status: **decided on 2026-12-30** (§8): this scenario, with a mixed company. Built from the first battle to the endings, see ROADMAP, Phase 6. Contains spoilers, from the first line on.
It replaces the campaign of the Great Ebb, which needs the world map (switched off, D83) and other peoples. The six factions, their units, leaders and places stay as they are.

## 1. The idea in five sentences

For three hundred years the six peoples have waged no war: whoever quarrels over a well or a border settles it in the Arena, and whoever falls there gets up again afterwards.
One day, in a fight over a well, somebody falls and does not get up.
Every people suspects another, and you are the one who struck the blow.
What nobody wants to hear: those deaths were never prevented, only put off, all of them, for three hundred years, and the six seals that hold them back are full.
And the founders knew it: the last clause of their treaty, the *Factionfall*, says that one people shall fall for all the others.

**Why this one.** It explains what the game already shows instead of adding to it: why there are only battles, why the fallen are back in the next one, why leaders bring *seals*, and what the name
of the game means. Nobody is evil, and yet somebody has to be stopped. And the question of the story, "what does a victory cost?", can be asked by the rules (§4), not only by the texts.

## 2. Who

**Your company** is mixed: one of each people, outcasts by the end of the first act. No other mode has that: a priest of one people heals the ram of another. Each is a kind of unit that exists,
with a name of their own, and never leaves for good. Names are provisional.

| Who | Unit | Wants | What stands in the way |
|---|---|---|---|
| **Hedda**, human | Shield guard | To know why he did not get up. She struck the blow | Her own king knows the answer |
| **Tarka**, orc | Battering ram | Revenge for Brogh, her brother, the first of the dead | It was not Hedda's fault, and she sees that before she admits it |
| **Dagna**, dwarf | Runesmith | To repair the seals: her forebears made them | They were never meant to last |
| **Vesh**, dark elf | Assassin | Nothing, he says. He reports to the Shadow Queen | He begins to leave things out of his reports |
| **Clause** (*Klausel*), demon | Imp | That treaties are kept, to the letter. The comic one | He is the first to have read the last clause, and is ashamed of it |
| **Ossip**, necromancer | Caller of the dead | To let the dead rest at last | He has lived on their not doing so |

**The opponent** is the Iron King. He has known for years, has done the sums, and wants to save five peoples by the fall of one. He sends his army to the well, and whoever is beaten there
pays for everybody. He is right about the sums. The other five leaders are neither friends nor enemies: each has a seal, a fear and a price.

## 3. How it goes

Three acts, 15 battles written, and the small ones for mines and sawmills. Battles between equal companies of six take about 8 rounds (measured, 36 battles).
Every battle has a situation that is made by hand, most on boards that exist, and most a goal other than routing everybody.

**Act I, The well.** Four battles, one after the other. Teaches the company and the goals.

| # | Battle | Place | Goal | What happens |
|---|---|---|---|---|
| 1 | The quarrel over the well | First yard | Rout, two against two | Brogh falls and does not get up |
| 2 | Out of here | Dungeon | Get Hedda to the gate (escort) | Ossip opens her cell: he has never seen a dead man here before |
| 3 | Blood for blood | Crossroads | Hold out for six rounds | Tarka comes for Hedda. When the king's men attack both, she changes sides |
| 4 | The archive | Arsenal | Get Dagna to the door (escort), through a gate barred with crates | Dagna and Clause find the treaty. Its last page is torn out, and Vesh has been standing there for a while |

Built, in `stories/arena/campaign.ts`, with two more names: **Wido**, Hedda's comrade, who fights beside her in the first battle, lets her go in the second and stays behind to listen;
and **the Poet**, Ossip's skeleton. In battle 3 Tarka's orcs change sides in round 3 (`turncoats`). The company wears colours of its own (`outcasts`). Measured, AI against AI at "normal" and with nobody risen:
the company wins 16, 20, 19 and 20 of 20 battles (`npm run lessons -- --campaign --level normal`), since on 2027-01-01 the maintainer found the campaign too hard (§8).

**Act II, Twenty rounds.** Changed on 2026-12-31 (§8, 3): the visits alone were too little to do. Now there is a map, and in twenty rounds the king's army is at the well. Rules: GAME_DESIGN, "Raising armies".
Hedda leads the humans from the town at the well (8 plots), Tarka the orcs from a village (3 plots). Timber comes from sawmills, ore from mines; most are held by the king's men, a faction of their own (`kings-men`), so that
humans can stand on both sides. The six peoples live on the map and are won over by a visit, in any order and as many as there is time for. Each has a leader, a goal and a decision without a right answer.
After two visits Clause reads out the last page: from here on everybody knows what the fallen cost (§4).

| People | Place | Goal | Decision | Brings |
|---|---|---|---|---|
| Orcs | Red pit | Take the banner | Does Tarka tell them who struck the blow? | A settlement |
| Dwarves | Old mine | Hold out while Dagna works | Mend their seal for a while, or tell them that it cannot be mended | A settlement, and Dagna's army |
| Dark elves | Misty moor | Bring a witness across | Expose Vesh, or let him go on reporting, but what you want | A settlement, and Vesh's army |
| Demons | Geyser field | Win by a given round, as the contract says | Sign, or tear up the contract | A settlement, and Clause's army |
| Necromancers | Heal grove | The three circles | Let the oldest of the dead go, who knows the most | A settlement, and Ossip's army |
| Humans | Throne court | Captains | Tell the people, or spare them the truth | A settlement |

The leaders are **Grolm**, **Halvar**, **Nerith**, **Lord Levy** (*Fürst Zins*), **Ewald**, and for the humans captain **Reik**, because the king is away; the witness is **Tilda**, the king's scribe.
Each people keeps one sentence of the last page, and two are enough for Clause to guess the rest. Every decision is between what is **kind** (silent, mended, kept, signed, asked, spared) and what is **true** (told, told, exposed,
torn, freed, told); the endings ask how often it was which. The demons are the only ones where everybody has to be routed: that is their price.

Roads lead from the well over the three bridges to all six peoples; mines and most sawmills lie beside them.

**Bandits** (`robbers`, runaways of every people) camp in four places: in the forest (3 squads, 4 timber and 4 ore), in the hills (4; 8 and 8), in the desert (4; 10 ore) and in the snow (5 with their chief; 6 and 14).
Two villages want to be rid of them and join then: **Charcoal hamlet** (humans, with a storehouse) of those in the forest, **Tent village** (orcs, with a barracks) of those in the desert.
They have four fighters of their own (`factions/robbers.ts`, wish of the maintainer), none of them strong, each with a trick and something that helps against it:

| Fighter | Trick | Against it |
|---|---|---|
| Cutpurse | Takes shield, ward and rousing, strikes and runs two hexes before the answer (`snatches`) | Cut off its way: then it gets the answer |
| Highwayman | 60 % more damage on whoever stands alone (`preys`) | Stay together |
| Trapper | Shoots, and lays traps | Go around, or shoot back |
| Robber chief | Rouses the others, pulls somebody close, gets angry | Beat the others first, or him before he has roused them |

Measured AI against AI at "normal", 10 games of 45 seconds: 19 of 19 battles against bandits won (forest 8, desert 7, hills 4); nobody got as far as the snow.

Then the king's army comes in three columns, one battle each: the **riders** on the road, the **marshal** in the mill field, and **Not one**, where the wall has to be held for seven rounds and the peoples that were won over send help in round 3.

Built, in `stories/arena/campaignRealm.ts` (map, buildings, columns) and `campaignSeals.ts` (visits). Measured with `npm run realm`, both sides at "normal", 8 games, after the change of 2027-01-01 (§8): when the king comes all 14 places are held, all 6 visits done and 47 squads under arms;
48 of 51 visits are won (before: 48 of 76), the columns 21 of 21. Armies that did nothing for twenty rounds win 48 of 50 against the columns (`--ready`).

**Act III, Factionfall.** Two battles, each with the army of one people. The great tournament that used to begin this act is gone: the king's army takes its place.

| Battle | Place | Goal | What happens |
|---|---|---|---|
| The king | Throne court | The Iron King as leader | He does not give up, he hands over: "Then do the sums yourself" |
| Under the Arena | Columns, broken | Get to the middle and hold it | Those who come up are those whom *you* have routed, with Brogh in front |

Built, in `stories/arena/campaignEnd.ts`. Measured with `--ready`: the king 12 of 12, under the Arena 9 of 9.

**Three endings**, open according to who is your ally: the seals are renewed and everybody is safe, until the next three hundred years are over; one people falls, as it was agreed;
or everybody takes back their own dead, the Arena closes, and peace has to do without it. An epilogue of one picture and one line for each of the company.
As built: *renewed* needs two kind decisions, *released* two true ones, so four visits always leave at least one of them open. The one in the middle is always open: the treaty does not say how large a people has to be, and the company has
had colours of its own for a while. They are the seventh people, and they pay.

## 4. What the rules tell

- **What a victory costs.** From the middle of Act II a number stands in the camp: how many you have routed since. One for every nine of them is the army of the last battle, at least five and at most eight, all of them worn down.
  So holding, carrying, breaking a gate or letting somebody give up is worth something, without forbidding anybody to fight. It is announced, never a trap.
- **Whoever falls gets up again, but not at once.** One of the company who falls is hurt and misses the next battle, unless there would be fewer than three (Act I). In an army the fallen come back badly hurt. Nobody of the company is lost for good, and nothing has to be loaded again.
- **Hiring only at home.** The company rises through the story, with one of two talents each time. Everybody else is hired from the second act on, each people in its own settlements.
- **A defeat** repeats the battle, with an offer to make it easier. Nobody should miss the end of a story because of battle 9.

## 5. How it is told

- Before and after a battle: a conversation of at most six lines, faces from the figures (`view3d/portraits.ts`), one tap for each, "skip" always there. During a battle one line at most, when something happens.
- Now and then a scene on the board itself, as before battles today (D139): Brogh who does not get up is one of them.
- Tone: warm and dry, humour in the characters and never about the dead. About 14 × 14 lines in each language.
- Camp between battles: a fire, the company around it, one conversation for whoever wants it.

## 6. What has to be built

| Block | State |
|---|---|
| Mixed company | Works without any change: units of all six factions fought 36 battles to the end, AI against AI (25 won) |
| Goals: escort, hold out, gate, banners | All four are there, with a lesson each. Escort and hold out also in the tournament and in free battles |
| `campaign` in the pack: battles, conversations, decisions, what they lead to | New, as data; the engine knows no name of it. Saved like the ladder, as a setting, not in the format of saved games |
| Conversations and camp | New screens, HTML |
| Something said in the middle of a battle, somebody who changes sides (battle 3) | New, small |
| Figures, places, leaders, sounds | There |

Room: 328 of 350 KB of code are used. Engine and screens together should stay below 12 KB; texts belong to the pack, where there is room.

**Order**, and after the fourth package a release, because only then can anybody say whether it is any good:
1. Goals escort and hold out, with AI and a lesson each. 2. Campaign as data, course and saving. 3. Conversations and camp. 4. Act I complete. — 5. Gate and banners. 6. and 7. Act II. 8. Act III and the endings.

## 7. Other scenarios that were considered

| Scenario | For it | Against it |
|---|---|---|
| **Shards** (*Scherben*): the world has broken into floating islands that go on crumbling, six peoples and too few anchors | Also explains the name, the chasms, the edge that closes | Boards would need a new look to be believed. "The world is ending" is told often, and is about places more than about people |
| **The stolen crown**: before the great tournament the trophy disappears, a merry chase through all six peoples | Fits the scenes on the title screen, light, quickest to write | Nothing is at stake, so little pulls anybody into the next battle. Its tone lives on in Clause and in the camp |
| **The Great Ebb** | Worked out already | Other peoples, needs the world map |

## 8. Decided by the maintainer on 2026-12-30

1. The scenario: Factionfall, not Shards or the stolen crown.
2. A mixed company, not one people of the player's choice: that would need every conversation six times, or none with character.

Decided on 2026-12-31, after playing: the beginning is great. After it there have to be settlements to build in, new units, mines and sawmills to find, a goal to prepare for ("in 20 rounds an army of the king comes"),
and each people goes into battle only with its own fighters.

Decided on 2027-01-01, after playing on: it is too hard. Hire as many in a round as can be paid, 10 steps a round instead of 4, enemies with 80 % of the strength, and only certain bosses a match for the player.
Bosses are the robber chief, the marshal, *Not one*, the king and those under the Arena. Added to it: armies of 8 instead of 6, whoever has risen is never lost, and two victories let a squad rise for free, because too many died to ever rise.
