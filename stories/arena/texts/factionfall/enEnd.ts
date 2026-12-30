import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

export const enEnd: TextTable = {
  "act.reckoning": "Act three: Factionfall",
  "person.king": "The Iron King",

  "map.great-arena": "The great arena",
  "chapter.great-tournament": "The great tournament",
  "chapter.great-tournament.aim":
    "The Iron King has called all six peoples to the great arena. Whoever comes last pays for everybody. And your opponent is a people you have not visited.",
  ...numbered(
    "line.great-tournament.before",
    "The great arena. Six peoples sit in the stands, and for the first time in three hundred years nobody cheers.",
    "You know what the last page says. Then you also know that I am not cruel. I have only done the sums. The seals will hold for nine more days.",
    "He got the deadline right. I was hoping he had made a mistake.",
    "The orcs are in last place. If they lose to you today as well, it is they who pay.",
    "The dwarves are in last place. If they lose to you today as well, it is they who pay.",
    "The dark elves are in last place. If they lose to you today as well, it is they who pay.",
    "The demons are in last place. If they lose to you today as well, it is they who pay.",
    "The necromancers are in last place. If they lose to you today as well, it is they who pay.",
    "And if we lose, we pay. Neatly thought out, old man.",
    "We have to stay in the tournament, or nobody will listen to us. Afterwards we stand in front of them. In front of every single one.",
  ),
  ...numbered(
    "remark.great-tournament",
    "Look at them. They are fighting for their lives, for the first time. This is what it looks like.",
  ),
  ...numbered(
    "line.great-tournament.after",
    "So it is settled. One people for five. I thank you, you have taken the decision off my hands.",
    "Objection! Under article four anybody may inspect the treaty before it is carried out. That takes until sunset at the very least!",
    "Until sunset, then. After that my men will come and fetch them.",
    "Then your men will have to get past us.",
    "I have never won a fight and been so ashamed of it.",
  ),
  ...numbered(
    "line.great-tournament.fire",
    "Do you know what bothers me most? That he is right. About the numbers.",
    "Numbers are always right. That is why they must not be left alone.",
    "That is wise, Clause. Is it written anywhere?",
    "Then let us write it somewhere.",
  ),

  "map.last-wall": "The last wall",
  "chapter.not-one": "Not one",
  "chapter.not-one.aim":
    "The king's men are coming to fetch a whole people. If one of you still stands before them after seven rounds, the sun goes down and time is up. In round 3 help comes from everybody you have visited.",
  ...numbered(
    "line.not-one.before",
    "Behind the wall stand the old, the children and a few goats that nobody invited. In front of it stand six.",
    "Step aside. I do not want you on the bill as well.",
    "For three hundred years we have fallen down for each other. Today we stay on our feet for each other.",
    "A fine sentence. Five peoples will die of it if you get your way.",
    "With respect, Your Majesty: nobody has asked the dead about that yet.",
    "Enough talk. Nobody gets past us. Not one!",
  ),
  ...numbered(
    "remark.not-one",
    "I sent a few letters this morning. No poems. Hold on!",
    "Look at the wall! They have come! From everywhere!",
  ),
  ...numbered(
    "line.not-one.after",
    "The sun is gone. On the wall sit people who were still quarrelling over wells yesterday, and share their bread.",
    "I only wrote where we are. It did not say that they should come.",
    "Time is up. Then there is only one thing left for me: I go down alone and do it myself. Stop me if your sums are better than mine.",
    "He is going to the throne room. That is where the stairs are. Under the fourth carpet!",
    "Then so are we. All six of us.",
  ),
  ...numbered(
    "line.not-one.fire",
    "Did you see that? A dwarf fed my goat.",
    "Not with screws, I hope.",
    "Today, for the first time, I forgot to remember something.",
    "That is called an evening off, Vesh.",
  ),
};
