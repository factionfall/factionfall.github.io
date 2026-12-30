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

  "act.six-seals.tally":
    "Sent into the dust since you know: {count}. They get up again. But each of them now waits behind the seals as well.",
  ...numbered(
    "line.six-seals.turn",
    "We have two sentences, and I can guess the end. Clauses always end the same way. Shall I read it out?",
    "Read, little one.",
    '"Nobody dies in the Arena. It is put off. What is put off is held by six seals. Once they are full, one people pays for all. This is the Factionfall."',
    "For a long time nobody at the fire says a word.",
    "So they are all behind it. Everybody who ever fell. And everybody we knock down tomorrow will join them.",
    "Three hundred years. We used to laugh when somebody fell over.",
    "From today on I am counting.",
  ),

  "map.seal-mine": "The chamber of the seal",
  "person.runelord": "Halvar",
  "chapter.hot-stone": "The crack in the stone",
  "chapter.hot-stone.aim":
    "Dagna wants to get at the seal of the dwarves, and their lord will not have it. She needs six rounds in the chamber. Hold the tunnel until then.",
  ...numbered(
    "line.hot-stone.before",
    "The seal of the dwarves lies deep in the old mine. The air before it shimmers as it does above a forge.",
    "No stranger touches the seal. And neither do you, Dagna. You have left the mountain.",
    "You threw me out, Halvar. Because I said that it has a crack.",
    "It has no crack. It has an ornament.",
    "I need six rounds with hammer and chisel. Then you may throw me out again.",
    "You go ahead. We will stay in the tunnel and talk to them about the ornament.",
  ),
  ...numbered(
    "remark.hot-stone",
    "It is hot in here! And somebody is knocking. From the inside!",
    "Nearly done! Keep them busy a moment longer!",
  ),
  ...numbered(
    "line.hot-stone.after",
    "The crack goes all the way through. I can wedge it, then it will hold for a few years. I cannot heal it.",
    'Our sentence of the treaty goes: "What is put off is held by six seals." Held, Dagna. Dwarves hold.',
    "It was never meant to last. Our forebears knew, it says so in their drawings. At the bottom right, very small.",
    "Four thousand dwarves are waiting up there. What do I tell them?",
    "That depends on what I do with this wedge now.",
  ),
  "choice.cracked-seal": "The wedge lies in Dagna's hand. What does she do?",
  "choice.cracked-seal.mended": "She wedges the crack. Let the mountain sleep in peace.",
  "choice.cracked-seal.told": "She puts the wedge away. Let the mountain know.",
  ...numbered(
    "line.hot-stone.fire",
    "Forgive me, Dagna. That knocking from the inside: was it a knocking or a throbbing?",
    "A knocking. It is quieter since the wedge is in. I do not know whether that is better.",
    "A knocking. When I showed them the crack, everybody heard it. Halvar took off his cap.",
    "For my poem: what rhymes with crack?",
    "Take it back.",
  ),
};
