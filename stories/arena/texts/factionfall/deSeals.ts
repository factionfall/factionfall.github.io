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

  "act.six-seals.tally":
    "Seit ihr es wisst, in den Staub geschickt: {count}. Sie stehen wieder auf. Aber jeder von ihnen wartet jetzt auch hinter den Siegeln.",
  ...numbered(
    "line.six-seals.turn",
    "Zwei Sätze haben wir, und den Schluss kann ich mir denken. Klauseln gehen immer gleich aus. Soll ich vorlesen?",
    "Lies, Kleiner.",
    "„Niemand stirbt in der Arena. Es wird ihm gestundet. Was gestundet ist, halten sechs Siegel. Sind sie voll, so zahlt ein Volk für alle. Das ist der Factionfall.“",
    "Am Feuer ist es lange still.",
    "Dann stehen sie alle dahinter. Jeder, der je gefallen ist. Und jeder, den wir morgen umwerfen, stellt sich dazu.",
    "Dreihundert Jahre. Wir haben gelacht, wenn einer umgefallen ist.",
    "Ab heute zähle ich mit.",
  ),

  "map.seal-mine": "Die Siegelkammer",
  "person.runelord": "Halvar",
  "chapter.hot-stone": "Der Riss im Stein",
  "chapter.hot-stone.aim":
    "Dagna will an das Siegel der Zwerge, und ihr Fürst will das nicht. Sie braucht sechs Runden in der Kammer. Haltet so lange den Stollen.",
  ...numbered(
    "line.hot-stone.before",
    "Tief im alten Bergwerk liegt das Siegel der Zwerge. Die Luft davor flimmert wie über einer Esse.",
    "Kein Fremder fasst das Siegel an. Und du auch nicht, Dagna. Du hast den Berg verlassen.",
    "Ihr habt mich hinausgeworfen, Halvar. Weil ich gesagt habe, dass es einen Riss hat.",
    "Es hat keinen Riss. Es hat eine Verzierung.",
    "Ich brauche sechs Runden mit Hammer und Meißel. Danach könnt ihr mich noch einmal hinauswerfen.",
    "Geh schon vor. Wir bleiben im Stollen und reden mit ihnen über die Verzierung.",
  ),
  ...numbered(
    "remark.hot-stone",
    "Es ist heiß hier drin! Und es klopft jemand. Von innen!",
    "Gleich fertig! Haltet sie noch einen Augenblick auf!",
  ),
  ...numbered(
    "line.hot-stone.after",
    "Der Riss geht ganz durch. Ich kann ihn verkeilen, dann hält es ein paar Jahre. Heilen kann ich ihn nicht.",
    "Unser Satz aus dem Vertrag heißt: „Was gestundet ist, halten sechs Siegel.“ Halten, Dagna. Zwerge halten.",
    "Es war nie für immer gedacht. Unsere Ahnen haben es gewusst, es steht in ihren Zeichnungen. Unten rechts, ganz klein.",
    "Oben warten viertausend Zwerge. Was sage ich ihnen?",
    "Das kommt darauf an, was ich jetzt mit diesem Keil mache.",
  ),
  "choice.cracked-seal": "Der Keil liegt in Dagnas Hand. Was tut sie?",
  "choice.cracked-seal.mended": "Sie verkeilt den Riss. Der Berg soll ruhig schlafen.",
  "choice.cracked-seal.told": "Sie legt den Keil weg. Der Berg soll es wissen.",
  ...numbered(
    "line.hot-stone.fire",
    "Verzeihung, Dagna. Das Klopfen von innen: War es ein Klopfen oder ein Pochen?",
    "Ein Klopfen. Seit der Keil sitzt, ist es leiser. Ich weiß nicht, ob das besser ist.",
    "Ein Klopfen. Als ich den Riss gezeigt habe, haben es alle gehört. Halvar hat die Mütze abgenommen.",
    "Für mein Gedicht: Was reimt sich auf Riss?",
    "Beschiss.",
  ),
};
