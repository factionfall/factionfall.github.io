import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

/** The map of the second act, and the first two columns of the king. */
export const deRealm: TextTable = {
  "faction.kings-men": "Männer des Königs",
  "faction.robbers": "Banditen",
  "person.marshal": "Marschallin Odila",
  ...numbered(
    "line.six-seals.before",
    "Drei Tage später am alten Brunnen. In beiden Dörfern hat keiner geschlafen, nicht einmal die Ziegen.",
    "Der König zieht sein Heer zusammen. Er kommt hierher, zum Brunnen. In zwanzig Runden ist er da. Fragt nicht, woher ich das weiß.",
    "Hier wohnen vierhundert Leute, und die wenigsten können kämpfen.",
    "Dann holt jeder seine eigenen. Ich führe meine Orks, du deine Menschen, und keiner redet dem anderen hinein.",
    "Für Häuser braucht ihr Holz, für Waffen Erz. Rundherum gibt es Sägewerke und Minen. In manchen sitzen schon die Männer des Königs.",
    "Und es gibt Völker, die noch nicht wissen, auf wessen Seite sie stehen! Wer sie besucht, erfährt vielleicht auch, was auf der letzten Seite steht. Ich mache eine Liste.",
    "Zwanzig Runden. Fangen wir an.",
  ),

  "act.six-seals.goal": "Noch {count} Runden, dann steht das Heer des Königs am Brunnen",
  "act.six-seals.last": "Letzte Runde: Morgen steht das Heer des Königs am Brunnen",

  "settlement.well-town": "Brunnstadt",
  "settlement.goat-village": "Ziegenhang",
  "settlement.clan-village": "Clandorf",
  "settlement.mountain-town": "Bergstadt",
  "settlement.moor-village": "Moordorf",
  "settlement.geyser-village": "Geysirdorf",
  "settlement.grove-village": "Haindorf",
  "settlement.castle-town": "Schlossvorstadt",
  "settlement.charcoal-hamlet": "Köhlerdorf",
  "settlement.charcoal-hamlet.errand":
    "„Uns fehlen schon wieder zwei Karren Holzkohle und ein Esel. Vertreibt die Banditen aus dem Wald, und wir sind dabei. Den Esel dürfen sie behalten, der beißt.“",
  "settlement.tent-hamlet": "Zeltdorf",
  "settlement.tent-hamlet.errand":
    "„Banditen haben unser Erz geklaut. Und die Trommel! Holt euch das Erz, das könnt ihr behalten. Dann ziehen wir mit euch, notfalls ohne Musik.“",
  "settlement.new.humans": "Neues Menschendorf",
  "settlement.new.orcs": "Neues Orkdorf",
  "settlement.new.darkelves": "Neues Elfendorf",
  "settlement.new.demons": "Neues Dämonendorf",
  "settlement.new.dwarves": "Neues Zwergendorf",
  "settlement.new.necromancers": "Neues Totendorf",

  "place.old-sawmill": "Altes Sägewerk",
  "place.heath-mine": "Heidemine",
  "place.forest-sawmill": "Waldsägewerk",
  "place.snow-mine": "Schneemine",
  "place.north-sawmill": "Nordsägewerk",
  "place.ash-mine": "Aschenmine",
  "place.forest-robbers": "Banditen im Wald",
  "place.hill-robbers": "Banditen in den Hügeln",
  "place.desert-robbers": "Banditen in der Wüste",
  "place.snow-robbers": "Banditen im Schnee",
  "place.lost-cart": "Verlorener Karren",
  "place.ruined-tower": "Eingestürzter Turm",
  "place.raft-landing": "Floßlände",
  "place.toll-house": "Verlassenes Zollhaus",

  "structure.barracks": "Kaserne",
  "structure.barracks.about": "Schickt einfache Kämpfer für den Nahkampf.",
  "structure.shooting-range": "Schießplatz",
  "structure.shooting-range.about": "Schickt Schützen.",
  "structure.shrine": "Heiligtum",
  "structure.shrine.about": "Schickt Heiler und Zauberer.",
  "structure.great-hall": "Große Halle",
  "structure.great-hall.about": "Schickt die Besten eines Volkes. Sie kosten viel Erz.",
  "structure.training-yard": "Übungsplatz",
  "structure.training-yard.about":
    "Solange einer davon steht, kann jeder Trupp gegen Erz einen Rang aufsteigen und ein Talent wählen, wo er auch ist.",
  "structure.storehouse": "Lagerhaus",
  "structure.storehouse.about": "Bringt jede Runde etwas Holz und Erz.",
  "structure.infirmary": "Lazarett",
  "structure.infirmary.about": "Wer hier übernachtet, ist am Morgen gesund.",
  "structure.high-wall": "Wehrmauer",
  "structure.high-wall.about":
    "In jeder Heersäule des Königs fehlt einer: Er muss die Mauer bewachen. Eine Mauer genügt.",

  // What is called out of them, and what the goat on the roof thinks of it
  ...numbered(
    "structure.barracks.said",
    "Liegestütze! Nein, DU machst sie. Ich zähle.",
    "Wer hat schon wieder die Unterhosen mitgewaschen?",
  ),
  ...numbered(
    "structure.shooting-range.said",
    "Wir treffen alles. Nur die Scheiben nicht.",
    "Das Schild hat angefangen!",
  ),
  ...numbered(
    "structure.shrine.said",
    "Bitte leise. Hier meditiert jemand. Oder er schläft.",
    "Wunder heute nur bis 17 Uhr.",
  ),
  ...numbered(
    "structure.great-hall.said",
    "Schuhe aus! Der Teppich ist neu.",
    "Eintritt nur für Helden. Und für den Koch.",
  ),
  ...numbered(
    "structure.training-yard.said",
    "Die Strohpuppe ist seit 312 Kämpfen ungeschlagen.",
    "Der Eimer ist kein Helm. Aber sag es ihm nicht.",
  ),
  ...numbered(
    "structure.storehouse.said",
    "Alles gezählt! Bis auf den Käse. Der rollt.",
    "Wir haben zwei Sorten Holz: meins und deins.",
  ),
  ...numbered(
    "structure.infirmary.said",
    "Nur ein Kratzer. Der andere Arm ist ja noch dran.",
    "Die Medizin schmeckt scheußlich. Daran merkt man, dass sie wirkt.",
  ),
  ...numbered(
    "structure.high-wall.said",
    "Halt! Wer da? Ach, ihr wohnt hier.",
    "Der Schlüssel? Liegt sicher. Drinnen.",
  ),
  pet: "Die Ziege",
  ...numbered(
    "pet",
    "Määäh.",
    "Die Ziege hat den Bauplan gefressen. Er war gut.",
    "Niemand weiß, wie sie da hochkommt. Sie auch nicht.",
    "Mäh? Mäh!",
    "Sie möchte Bürgermeisterin werden. Die Umfragen sehen gut aus.",
    "Jetzt ist es aber genug gestreichelt.",
  ),

  "map.timber-yard": "Der Holzplatz",
  "map.robbers-hollow": "Die Räuberkuhle",
  "map.ore-pit": "Die Erzgrube",
  "map.dusty-road": "Die staubige Straße",
  "map.mill-field": "Das Mühlenfeld",

  "chapter.king-riders": "Die Vorhut",
  "chapter.king-riders.aim":
    "Die Reiter des Königs sind schneller als sein Heer. Schlagt sie auf der Straße, bevor der Rest da ist.",
  ...numbered(
    "line.king-riders.before",
    "Die zwanzig Runden sind um. Am Morgen steht Staub über der Straße.",
    "Zuerst kommen die Reiter. Er will, dass wir müde sind, wenn das Heer kommt.",
    "Dann machen wir das schnell. Wer geht?",
    "Ein Volk nach vorn, die anderen ruhen sich aus. Wir wechseln uns ab.",
  ),
  ...numbered(
    "line.king-riders.after",
    "Das waren also die Schnellen. Jetzt sind sie zu Fuß unterwegs.",
    "Freut euch leise. Das Heer ist gerade erst aus dem Wald gekommen.",
  ),

  "chapter.king-marshal": "Die Marschallin",
  "chapter.king-marshal.aim":
    "Das Heer führt Marschallin Odila. Fällt sie, legen ihre Leute die Waffen weg. Fällt euer Hauptmann, ist es umgekehrt.",
  ...numbered(
    "line.king-marshal.before",
    "Auf dem Mühlenfeld hält das Heer an. Eine Frau mit grauem Zopf reitet nach vorn, allein.",
    "Gebt den Brunnen frei. Zwei kleine Dörfer für alle anderen. Der König sagt, das ist ein guter Preis.",
    "Hat er die zwei Dörfer gefragt?",
    "Eine ausgezeichnete Frage! Ich schreibe auf, dass sie nicht beantwortet wurde.",
    "Ich mag es auch nicht. Aber ich habe seine Zahlen gesehen. Stellt euch auf.",
  ),
  ...numbered(
    "remark.king-marshal",
    "Ihr kämpft nicht wie Leute, die nur einen Brunnen verteidigen. Wofür denn noch?",
  ),
  ...numbered(
    "line.king-marshal.after",
    "Genug. Meine Leute gehen nach Hause. Der König nicht. Er kommt mit der Garde, und er hört auf keinen mehr.",
    "Dann stellen wir uns an die Mauer. Vor jeden Einzelnen.",
    "Ich sage den Kindern Bescheid. Sie halten mich für einen Märchenerzähler. Das ist gerade sehr nützlich.",
  ),
  ...numbered(
    "line.king-marshal.fire",
    "Wissen Sie, was mich am meisten stört? Dass er recht hat. Mit den Zahlen.",
    "Zahlen haben immer recht. Deshalb darf man sie nicht allein lassen.",
    "Das ist klug, Klausel. Steht das irgendwo?",
    "Dann schreiben wir es irgendwo hin.",
  ),
};
