import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

export const enSeals: TextTable = {
  "act.six-seals": "Act two: Six seals",

  "map.clan-camp": "The camp of the clans",
  "person.warlord": "Grolm",
  "chapter.red-banner": "The colours of the clans",
  "chapter.red-banner.aim":
    "Among the orcs only those who hold the clan colours have a say. Fetch them from the red pit and carry them to your edge. You need not win the fight for that.",
  ...numbered(
    "line.red-banner.before",
    "The red pit. Brogh's shield hangs on the warlord's tent, and beside it a bucket for his goats.",
    "Tarka! You are late. And you bring people who wash.",
    "We have to see your seal, Grolm. And we have to talk.",
    "Whoever holds the colours may talk here. They are back there. My best people are in front of them.",
    "That is the first code of procedure I have understood at once.",
    "Then we fetch them. Nobody has to be left lying for that.",
  ),
  ...numbered(
    "remark.red-banner",
    "Do not stand on the red sand, little one! Or do. It is all right with me.",
  ),
  ...numbered(
    "line.red-banner.after",
    "Well carried. You may see the seal: it has been warm since Brogh fell. It used to be cold.",
    "Did anybody tell you what the last page means?",
    'Each people keeps one sentence of it. Ours goes: "One people pays for all six." That is all I know.',
    "Now you. Who struck the blow, Tarka? My people want a name.",
    "Tarka. You do not have to do this for me.",
  ),
  "choice.who-struck": "Hedda is standing beside her. What does Tarka tell her people?",
  "choice.who-struck.silent": '"Nobody knows."',
  "choice.who-struck.told": '"She did. And it was not her fault."',
  ...numbered(
    "line.red-banner.fire",
    "You lied for me.",
    "I lied for the goats. The clans would have eaten you, and then I would have the bucket.",
    "You told them. And then Grolm gave me his hand.",
    "He squeezed. That means he is still thinking about it.",
    "One people for all six. I have read many sentences. I do not like that one.",
    "Neither do I, little one. Eat something.",
  ),
};
