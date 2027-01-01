import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

/** The map of the second act, and the first two columns of the king. */
export const enRealm: TextTable = {
  "faction.kings-men": "King's men",
  "faction.robbers": "Bandits",
  "person.marshal": "Marshal Odila",
  ...numbered(
    "line.six-seals.before",
    "Three days later, at the old well. Nobody has slept in either village, not even the goats.",
    "The king is gathering his army. He is coming here, to the well. In twenty rounds he will be here. Do not ask how I know.",
    "Four hundred people live here, and hardly any of them can fight.",
    "Then each of us fetches our own. I lead my orcs, you lead your humans, and nobody tells the other what to do.",
    "Houses take timber, weapons take ore. There are sawmills and mines all around. The king's men are sitting in some of them already.",
    "And there are peoples who do not know yet whose side they are on! Whoever visits them may also learn what the last page says. I am making a list.",
    "Twenty rounds. Let us begin.",
  ),

  "act.six-seals.goal": "{count} rounds left until the king's army reaches the well",
  "act.six-seals.last": "Last round: tomorrow the king's army reaches the well",

  "settlement.well-town": "Welltown",
  "settlement.goat-village": "Goatbank",
  "settlement.clan-village": "Clan village",
  "settlement.mountain-town": "Mountain town",
  "settlement.moor-village": "Moor village",
  "settlement.geyser-village": "Geyser village",
  "settlement.grove-village": "Grove village",
  "settlement.castle-town": "Castle outskirts",
  "settlement.charcoal-hamlet": "Charcoal hamlet",
  "settlement.charcoal-hamlet.errand":
    "“Two more carts of charcoal are gone, and a donkey. Drive the bandits out of the forest and we are with you. They may keep the donkey. It bites.”",
  "settlement.tent-hamlet": "Tent village",
  "settlement.tent-hamlet.errand":
    "“Bandits have stolen our ore. And the drum! Go and get the ore, you may keep it. Then we march with you, without music if need be.”",
  "settlement.new.humans": "New human village",
  "settlement.new.orcs": "New orc village",
  "settlement.new.darkelves": "New elven village",
  "settlement.new.demons": "New demon village",
  "settlement.new.dwarves": "New dwarven village",
  "settlement.new.necromancers": "New village of the dead",

  "place.old-sawmill": "Old sawmill",
  "place.heath-mine": "Heath mine",
  "place.forest-sawmill": "Forest sawmill",
  "place.snow-mine": "Snow mine",
  "place.north-sawmill": "Northern sawmill",
  "place.ash-mine": "Ash mine",
  "place.forest-robbers": "Bandits in the forest",
  "place.hill-robbers": "Bandits in the hills",
  "place.desert-robbers": "Bandits in the desert",
  "place.snow-robbers": "Bandits in the snow",
  "place.lost-cart": "Lost cart",
  "place.ruined-tower": "Ruined tower",
  "place.raft-landing": "Raft landing",
  "place.toll-house": "Abandoned toll house",

  "structure.barracks": "Barracks",
  "structure.barracks.about": "Sends simple fighters for close combat.",
  "structure.shooting-range": "Shooting range",
  "structure.shooting-range.about": "Sends shooters.",
  "structure.shrine": "Shrine",
  "structure.shrine.about": "Sends healers and casters.",
  "structure.great-hall": "Great hall",
  "structure.great-hall.about": "Sends the best of a people. They cost a lot of ore.",
  "structure.training-yard": "Drill yard",
  "structure.training-yard.about":
    "As long as one of these stands, every squad can rise a rank for ore and choose a talent, wherever it is.",
  "structure.storehouse": "Storehouse",
  "structure.storehouse.about": "Brings a little timber and ore each round.",
  "structure.infirmary": "Infirmary",
  "structure.infirmary.about": "Whoever spends the night here is well in the morning.",
  "structure.high-wall": "Ramparts",
  "structure.high-wall.about":
    "Each column of the king is one short: somebody has to watch the wall. One wall is enough.",

  // What is called out of them, and what the goat on the roof thinks of it
  ...numbered(
    "structure.barracks.said",
    "Push-ups! No, YOU do them. I count.",
    "Who has put the long johns in the wash again?",
  ),
  ...numbered(
    "structure.shooting-range.said",
    "We hit everything. Except for the targets.",
    "The sign started it!",
  ),
  ...numbered(
    "structure.shrine.said",
    "Quiet, please. Somebody is meditating. Or asleep.",
    "Miracles only until 5 o'clock today.",
  ),
  ...numbered("structure.great-hall.said", "Shoes off! The carpet is new.", "Heroes only. And the cook."),
  ...numbered(
    "structure.training-yard.said",
    "The straw man has not lost in 312 fights.",
    "The bucket is no helmet. But do not tell him.",
  ),
  ...numbered(
    "structure.storehouse.said",
    "Everything is counted! Except for the cheese. It rolls.",
    "We have two kinds of timber: mine and yours.",
  ),
  ...numbered(
    "structure.infirmary.said",
    "Just a scratch. You still have the other arm.",
    "The medicine tastes awful. That is how you know it works.",
  ),
  ...numbered(
    "structure.high-wall.said",
    "Halt! Who goes there? Oh, you live here.",
    "The key? In a safe place. Inside.",
  ),
  pet: "The goat",
  ...numbered(
    "pet",
    "Baaaah.",
    "The goat has eaten the building plan. It was good.",
    "Nobody knows how she gets up there. Neither does she.",
    "Bah? Bah!",
    "She wants to be mayor. She is ahead in the polls.",
    "That is enough petting now.",
  ),

  "map.timber-yard": "The timber yard",
  "map.robbers-hollow": "Robbers' hollow",
  "map.ore-pit": "The ore pit",
  "map.dusty-road": "The dusty road",
  "map.mill-field": "The mill field",

  "chapter.king-riders": "The vanguard",
  "chapter.king-riders.aim":
    "The king's riders are faster than his army. Beat them on the road before the rest is here.",
  ...numbered(
    "line.king-riders.before",
    "The twenty rounds are over. In the morning there is dust above the road.",
    "The riders come first. He wants us to be tired when the army arrives.",
    "Then let us be quick about it. Who goes?",
    "One people to the front, the others rest. We take turns.",
  ),
  ...numbered(
    "line.king-riders.after",
    "So those were the fast ones. Now they are travelling on foot.",
    "Cheer quietly. The army has only just come out of the forest.",
  ),

  "chapter.king-marshal": "The marshal",
  "chapter.king-marshal.aim":
    "Marshal Odila leads the army. If she falls, her people lay down their arms. If your captain falls, it is the other way round.",
  ...numbered(
    "line.king-marshal.before",
    "The army halts on the mill field. A woman with a grey braid rides to the front, alone.",
    "Give up the well. Two small villages for everybody else. The king says that is a good price.",
    "Has he asked the two villages?",
    "An excellent question! I am noting down that it was not answered.",
    "I do not like it either. But I have seen his numbers. Take your places.",
  ),
  ...numbered(
    "remark.king-marshal",
    "You do not fight like people who are only defending a well. What else is it for?",
  ),
  ...numbered(
    "line.king-marshal.after",
    "Enough. My people are going home. The king is not. He is coming with his guard, and he no longer listens to anybody.",
    "Then we take our places at the wall. In front of every single one.",
    "I will tell the children. They think I am a teller of fairy tales. That is very useful just now.",
  ),
  ...numbered(
    "line.king-marshal.fire",
    "Do you know what bothers me most? That he is right. About the numbers.",
    "Numbers are always right. That is why they must not be left alone.",
    "That is wise, Clause. Is it written anywhere?",
    "Then let us write it somewhere.",
  ),
};
