import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

export const deSeals: TextTable = {
  "act.six-seals": "Zweiter Akt: Sechs Siegel",

  "map.clan-camp": "Das Lager der Clans",
  "person.warlord": "Grolm",
  "chapter.red-banner": "Das Banner der Clans",
  "chapter.red-banner.aim":
    "Bei den Orks redet nur mit, wer das Clanbanner in der Hand hat. Holt es aus der Roten Grube und tragt es an euren Rand. Gewinnen müsst ihr dafür nicht.",
  ...numbered(
    "line.red-banner.before",
    "Die Rote Grube. Broghs Schild hängt am Zelt des Kriegsherrn, daneben ein Eimer für seine Ziegen.",
    "Tarka! Du kommst spät. Und du bringst Leute mit, die sich waschen.",
    "Wir müssen dein Siegel sehen, Grolm. Und wir müssen reden.",
    "Reden darf hier, wer das Banner hält. Es steht da hinten. Meine besten Leute stehen davor.",
    "Das ist die erste Verfahrensordnung, die ich sofort verstanden habe.",
    "Dann holen wir es. Keiner muss dafür liegen bleiben.",
  ),
  ...numbered(
    "remark.red-banner",
    "Nicht auf dem roten Sand stehen bleiben, Kleine! Oder doch. Mir ist es recht.",
  ),
  ...numbered(
    "line.red-banner.after",
    "Gut getragen. Das Siegel kannst du sehen: Es ist warm, seit Brogh liegt. Früher war es kalt.",
    "Hat dir jemand gesagt, was die letzte Seite bedeutet?",
    "Jedes Volk bewahrt einen Satz davon auf. Unserer geht so: „Es zahlt ein Volk für alle sechs.“ Mehr weiß ich nicht.",
    "Jetzt du. Wer hat den Schlag geführt, Tarka? Meine Leute wollen einen Namen.",
    "Tarka. Du musst das nicht für mich tun.",
  ),
  "choice.who-struck": "Hedda steht neben ihr. Was sagt Tarka ihrem Volk?",
  "choice.who-struck.silent": "„Das weiß keiner.“",
  "choice.who-struck.told": "„Sie hier. Und es war nicht ihre Schuld.“",
  ...numbered(
    "line.red-banner.fire",
    "Du hast für mich gelogen.",
    "Ich habe für die Ziegen gelogen. Sonst hätten sie dich gefressen, und dann hätte ich den Eimer.",
    "Du hast es ihnen gesagt. Und dann hat Grolm mir die Hand gegeben.",
    "Er hat zugedrückt. Das heißt, er denkt noch nach.",
    "Ein Volk für alle sechs. Ich habe viele Sätze gelesen. Der gefällt mir nicht.",
    "Mir auch nicht, Kleiner. Iss was.",
  ),
};
