import type { TextTable } from "../../../../src/story/types.ts";
import { enEnd } from "./enEnd.ts";
import { enRealm } from "./enRealm.ts";
import { enSeals } from "./enSeals.ts";
import { numbered } from "./numbered.ts";

export const en: TextTable = {
  ...enSeals,
  ...enRealm,
  ...enEnd,
  "campaign.old-treaty": "Factionfall",
  "campaign.old-treaty.intro":
    "For three hundred years the six peoples have waged no war. Whoever has a quarrel settles it in the Arena, and whoever falls there gets up again afterwards. It has always been like that.\nUntil today.",
  "act.the-well": "Act one: The well",
  "faction.outcasts": "Company",
  "map.old-well": "The old well",
  "map.king-dungeon": "The king's dungeon",
  "map.night-crossroads": "The crossroads",
  "map.king-armoury": "The armoury",

  "person.hedda": "Hedda",
  "person.hedda.about": "She struck the blow, and wants to know why it was the last one.",
  "person.tarka": "Tarka",
  "person.tarka.about": "Brogh's sister. Would rather go through a wall than around it.",
  "person.dagna": "Dagna",
  "person.dagna.about": "Her forebears made the six seals. She has a few questions for them.",
  "person.vesh": "Vesh",
  "person.vesh.about": "Wants nothing. Or so he says.",
  "person.clause": "Clause",
  "person.clause.about": "Has read the whole treaty. All but one page.",
  "person.ossip": "Ossip",
  "person.ossip.about": "Polite to everybody, even to the living.",
  "person.poet": "The Poet",
  "person.wido": "Wido",
  "person.brogh": "Brogh",

  "chapter.well-quarrel": "The quarrel over the well",
  "chapter.well-quarrel.aim":
    "Humans and orcs want the same well. Two against two, as is the custom. Whoever is hurt takes a sip.",
  ...numbered(
    "line.well-quarrel.before",
    "A well between two villages. Humans live in one, orcs in the other, and the summer is dry.",
    "Shield woman! If I win, my goats drink first. And you carry the buckets.",
    "And if I win, you wash before you drink.",
    "Do we really have to fight about it? The well is big enough for everybody.",
    "You say that every time, Wido. And every time we all end up sitting on its rim together.",
    "That is the custom. Fall, get up, drink. Let us begin!",
  ),
  ...numbered(
    "line.well-quarrel.after",
    "The fight is over. Whoever has fallen gets up and brushes off the dust. All but Brogh.",
    "Come on, Brogh. Your goats are watching.",
    "Hedda. He is not breathing.",
    "That cannot be. Everybody gets up again here. Everybody!",
    "Nobody has died in an arena for three hundred years. By evening Hedda sits in the king's dungeon.",
  ),

  "chapter.cell-door": "Out of here",
  "chapter.cell-door.aim":
    "Somebody has opened Hedda's cell. Get her through the gate before the whole guard is on its feet.",
  ...numbered(
    "line.cell-door.before",
    "In the middle of the night a key turns in the lock. It is not a guard who stands outside.",
    "Good evening. Ossip, caller of the dead. Would you be the lady beside whom somebody did not get up?",
    "Have you come to fetch me?",
    "Dear me, no, you are alive. I have talked to many of the dead, but never to one from here. It leaves me no peace.",
    "Your skeleton has its helmet on backwards.",
    "He was a poet when he was alive. The gate is that way.",
  ),
  ...numbered("remark.cell-door", "Only as far as the gate, Hedda! We can win some other time."),
  ...numbered(
    "line.cell-door.after",
    "Wido stands at the gate, alone, with the bolt in his hand.",
    "The king says you poisoned Brogh. I stood right there, Hedda. You hit him with your shield, as you had a hundred times before.",
    "Then come with us.",
    "Somebody has to stay here and listen. Go on. I have seen nobody.",
    "A polite young man. His knees rattle louder than those of my poet.",
  ),
  ...numbered(
    "line.cell-door.fire",
    "Why are you helping me, Ossip? The truth.",
    "When I call somebody, they come. Always. On the evening after the fight I called Brogh.",
    "And?",
    "Nothing. As if somebody were holding on to him. And behind him there was a crowd, Hedda. A very large crowd.",
  ),

  "chapter.blood-for-blood": "Blood for blood",
  "chapter.blood-for-blood.aim":
    "Brogh's sister is waiting at the crossroads, and the king's men are coming down the road. Hold out for six rounds, then it is dark.",
  ...numbered(
    "line.blood-for-blood.before",
    "Somebody is waiting at the crossroads. She makes no effort to hide.",
    "I am Tarka. Brogh was my brother. Raise your shield, I do not hit anybody who is not looking.",
    "I do not know why he did not get up. If I did, I would tell you.",
    "I even believe you. It changes nothing.",
    "Pardon me. Behind you, on the road: those are the king's men, and they are in a hurry.",
  ),
  ...numbered(
    "remark.blood-for-blood",
    "They are aiming at both of us! To me, orcs! I will settle with the shield woman later.",
    "Two more rounds, then it is dark. Stay together!",
  ),
  ...numbered(
    "line.blood-for-blood.after",
    "Once it is dark, the king's men withdraw. Their arrows stay behind, and not all of them were meant for Hedda.",
    "It is not you the king wants. He wants nobody to ask any more.",
    "Then there are three of us asking now.",
    "I have not forgiven you.",
    "Neither have I.",
  ),
  ...numbered(
    "line.blood-for-blood.fire",
    "Brogh used to sing when he cooked. Dreadful. The goats ran away.",
    "Last year he put my arm out of joint. Then he brought me soup.",
    "Was the soup any good?",
    "No.",
    "No. It never was.",
  ),

  "chapter.torn-page": "The missing page",
  "chapter.torn-page.aim":
    "The treaty of the six peoples lies behind the armoury. The gate is barred with crates: smash them, and get Dagna to the door of the archive.",
  ...numbered(
    "line.torn-page.before",
    "Outside the king's armoury stand a dwarf with a toolbox and a very small demon with a very large book.",
    "Section four! Every people may inspect the treaty at any time. And the guard says: not today. Not today is not a time!",
    "My forebears made the six seals. One of them has a crack as long as my arm. I have to know what they are meant to keep shut.",
    "And it says so in there? Then we are going the same way.",
    "Clause, delighted. I am against violence, of course. Except under section eleven, emergencies.",
    "I like the little one.",
  ),
  ...numbered("remark.torn-page", "Crates are not seals, I have looked it up. Smash them!"),
  ...numbered(
    "line.torn-page.after",
    "Here. The treaty, with all six seals. And there is a page missing at the back.",
    "Torn out. Of a treaty! I feel sick.",
    "The table of contents still says what it is called. Last clause: Factionfall.",
    "And what is that supposed to mean?",
    "That the Iron King has the page. And that as of today you are wanted in six countries. Vesh, a pleasure. I have been standing here for a while.",
    "Six peoples, six seals. One of them is going to tell us what it says.",
  ),
  ...numbered(
    "line.torn-page.fire",
    "I have the same name as the thing that is missing. That is a coincidence, is it not? Please tell me it is a coincidence.",
    "Go to sleep, little one.",
    "In case anybody asks what I am writing here: a poem.",
    "My poet has been reading over your shoulder. He says it does not rhyme.",
  ),
};
