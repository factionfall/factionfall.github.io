import type { TextTable } from "../../../../src/story/types.ts";

/** Lines of a conversation, or of what is said during a battle, one after the other. */
export const numbered = (start: string, ...lines: readonly string[]): TextTable =>
  Object.fromEntries(lines.map((line, index) => [`${start}.${index + 1}`, line]));

export const de: TextTable = {
  "campaign.old-treaty": "Factionfall",
  "campaign.old-treaty.intro":
    "Seit dreihundert Jahren führen die sechs Völker keinen Krieg mehr. Wer sich streitet, trägt es in der Arena aus, und wer dort fällt, steht danach wieder auf. So war es immer.\nBis heute.",
  "act.the-well": "Erster Akt: Der Brunnen",
  "faction.outcasts": "Gefährten",
  "map.old-well": "Der alte Brunnen",
  "map.king-dungeon": "Der Kerker des Königs",
  "map.night-crossroads": "Die Kreuzung",
  "map.king-armoury": "Das Zeughaus",

  "person.hedda": "Hedda",
  "person.hedda.about": "Sie hat den Schlag geführt und will wissen, warum er der letzte war.",
  "person.tarka": "Tarka",
  "person.tarka.about": "Broghs Schwester. Geht lieber durch eine Wand als außen herum.",
  "person.dagna": "Dagna",
  "person.dagna.about": "Ihre Ahnen haben die sechs Siegel gemacht. Sie hat ein paar Fragen an sie.",
  "person.vesh": "Vesh",
  "person.vesh.about": "Will nichts. Sagt er.",
  "person.clause": "Klausel",
  "person.clause.about": "Hat den ganzen Vertrag gelesen. Bis auf eine Seite.",
  "person.ossip": "Ossip",
  "person.ossip.about": "Höflich zu jedem, auch zu Lebenden.",
  "person.poet": "Der Dichter",
  "person.wido": "Wido",
  "person.brogh": "Brogh",

  "chapter.well-quarrel": "Streit um den Brunnen",
  "chapter.well-quarrel.aim":
    "Menschen und Orks wollen denselben Brunnen. Zwei gegen zwei, wie es Brauch ist. Wer verletzt ist, trinkt einen Schluck.",
  ...numbered(
    "line.well-quarrel.before",
    "Ein Brunnen zwischen zwei Dörfern. Im einen wohnen Menschen, im anderen Orks, und der Sommer ist trocken.",
    "Schildfrau! Wenn ich gewinne, trinken meine Ziegen zuerst. Und du trägst die Eimer.",
    "Und wenn ich gewinne, wäschst du dich, bevor du trinkst.",
    "Müssen wir das wirklich auskämpfen? Der Brunnen ist groß genug für alle.",
    "Das sagst du jedes Mal, Wido. Und danach sitzen wir jedes Mal alle zusammen am Rand.",
    "So ist es Brauch. Fallen, aufstehen, trinken. Fangt an!",
  ),
  ...numbered(
    "line.well-quarrel.after",
    "Der Kampf ist vorbei. Wer gefallen ist, steht auf und klopft sich den Staub ab. Nur Brogh nicht.",
    "Komm schon, Brogh. Deine Ziegen schauen zu.",
    "Hedda. Er atmet nicht.",
    "Das kann nicht sein. Hier steht jeder wieder auf. Jeder!",
    "Seit dreihundert Jahren ist in keiner Arena jemand gestorben. Am Abend sitzt Hedda im Kerker des Königs.",
  ),

  "chapter.cell-door": "Nichts wie raus",
  "chapter.cell-door.aim":
    "Jemand hat Heddas Zelle geöffnet. Bringt sie durch das Tor, bevor die ganze Wache auf den Beinen ist.",
  ...numbered(
    "line.cell-door.before",
    "Mitten in der Nacht dreht sich ein Schlüssel im Schloss. Davor steht kein Wächter.",
    "Guten Abend. Ossip, Totenrufer. Sind Sie die Dame, neben der jemand liegen geblieben ist?",
    "Kommst du mich holen?",
    "Aber nein, Sie leben ja. Ich habe mit vielen Toten gesprochen, nur noch nie mit einem von hier. Das lässt mir keine Ruhe.",
    "Dein Gerippe trägt den Helm verkehrt herum.",
    "Er war zu Lebzeiten Dichter. Zum Tor geht es dort entlang.",
  ),
  ...numbered("remark.cell-door", "Nur bis zum Tor, Hedda! Gewinnen können wir ein andermal."),
  ...numbered(
    "line.cell-door.after",
    "Am Tor steht Wido, allein, den Riegel in der Hand.",
    "Der König sagt, du hättest Brogh vergiftet. Ich stand daneben, Hedda. Du hast ihn mit dem Schild getroffen, wie hundertmal vorher.",
    "Dann komm mit.",
    "Einer muss hierbleiben und zuhören. Geh schon. Ich habe niemanden gesehen.",
    "Ein höflicher junger Mann. Seine Knie klappern lauter als die von meinem Dichter.",
  ),
  ...numbered(
    "line.cell-door.fire",
    "Warum hilfst du mir, Ossip? Die Wahrheit.",
    "Wenn ich jemanden rufe, dann kommt er. Immer. Am Abend nach dem Kampf habe ich Brogh gerufen.",
    "Und?",
    "Nichts. Als hielte ihn jemand fest. Und dahinter war ein Gedränge, Hedda. Ein sehr großes Gedränge.",
  ),

  "chapter.blood-for-blood": "Blut für Blut",
  "chapter.blood-for-blood.aim":
    "An der Kreuzung wartet Broghs Schwester, und auf der Straße kommen die Männer des Königs. Haltet sechs Runden durch, dann ist es dunkel.",
  ...numbered(
    "line.blood-for-blood.before",
    "An der Kreuzung wartet jemand. Sie gibt sich keine Mühe, sich zu verstecken.",
    "Ich bin Tarka. Brogh war mein Bruder. Heb den Schild, ich schlage niemanden, der nicht hinsieht.",
    "Ich weiß nicht, warum er nicht aufgestanden ist. Sonst würde ich es dir sagen.",
    "Das glaube ich dir sogar. Es ändert nur nichts.",
    "Verzeihung. Hinter Ihnen, auf der Straße: Das sind Männer des Königs, und sie haben es eilig.",
  ),
  ...numbered(
    "remark.blood-for-blood",
    "Die zielen auf uns beide! Zu mir, Orks! Mit der Schildfrau rechne ich später ab.",
    "Noch zwei Runden, dann ist es dunkel. Bleibt zusammen!",
  ),
  ...numbered(
    "line.blood-for-blood.after",
    "Als es dunkel ist, ziehen die Männer des Königs ab. Ihre Pfeile bleiben liegen, und nicht alle haben auf Hedda gezielt.",
    "Der König will gar nicht dich. Er will, dass keiner mehr fragt.",
    "Dann fragen wir jetzt zu dritt.",
    "Ich habe dir nicht verziehen.",
    "Ich mir auch nicht.",
  ),
  ...numbered(
    "line.blood-for-blood.fire",
    "Brogh hat beim Kochen gesungen. Furchtbar. Die Ziegen sind davongelaufen.",
    "Voriges Jahr hat er mir den Arm ausgekugelt. Danach hat er mir Suppe gebracht.",
    "War die Suppe gut?",
    "Nein.",
    "Nein. Die war nie gut.",
  ),

  "chapter.torn-page": "Die fehlende Seite",
  "chapter.torn-page.aim":
    "Hinter dem Zeughaus liegt der Vertrag der sechs Völker. Das Tor ist mit Kisten verrammelt: Schlagt sie ein und bringt Dagna an die Tür des Archivs.",
  ...numbered(
    "line.torn-page.before",
    "Vor dem Zeughaus des Königs stehen eine Zwergin mit einem Werkzeugkasten und ein sehr kleiner Dämon mit einem sehr großen Buch.",
    "Paragraf vier! Jedes Volk darf den Vertrag einsehen, jederzeit. Und die Wache sagt: heute nicht. Das ist doch keine Uhrzeit!",
    "Meine Ahnen haben die sechs Siegel gemacht. Eines hat einen Riss, so lang wie mein Arm. Ich muss wissen, was sie zuhalten sollen.",
    "Da drinnen steht es? Dann haben wir denselben Weg.",
    "Klausel, sehr erfreut. Gegen Gewalt bin ich natürlich. Außer nach Paragraf elf, Notfälle.",
    "Den Kleinen mag ich.",
  ),
  ...numbered("remark.torn-page", "Kisten sind keine Siegel, ich habe nachgesehen. Haut sie kaputt!"),
  ...numbered(
    "line.torn-page.after",
    "Hier. Der Vertrag, mit allen sechs Siegeln. Und hinten fehlt ein Blatt.",
    "Herausgerissen. Aus einem Vertrag! Mir wird schlecht.",
    "Im Verzeichnis steht noch, wie sie heißt. Letzte Klausel: Factionfall.",
    "Und was soll das heißen?",
    "Dass der Eiserne König das Blatt hat. Und dass ihr seit heute in sechs Ländern gesucht werdet. Vesh, angenehm. Ich stehe schon eine Weile hier.",
    "Sechs Völker, sechs Siegel. Einer von denen wird uns sagen, was da steht.",
  ),
  ...numbered(
    "line.torn-page.fire",
    "Ich heiße genau wie das, was fehlt. Das ist doch Zufall? Sagt mir bitte, dass das Zufall ist.",
    "Schlaf jetzt, Kleiner.",
    "Falls jemand fragt, was ich hier schreibe: ein Gedicht.",
    "Mein Dichter hat mitgelesen. Er sagt, es reimt sich nicht.",
  ),
};
