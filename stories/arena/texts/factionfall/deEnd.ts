import type { TextTable } from "../../../../src/story/types.ts";
import { numbered } from "./numbered.ts";

export const deEnd: TextTable = {
  "act.reckoning": "Dritter Akt: Factionfall",
  "person.king": "Der Eiserne König",

  "map.great-arena": "Die große Arena",
  "chapter.great-tournament": "Das große Turnier",
  "chapter.great-tournament.aim":
    "Der Eiserne König hat alle sechs Völker in die große Arena gerufen. Wer Letzter wird, zahlt für alle. Und euer Gegner ist ein Volk, bei dem ihr nicht wart.",
  ...numbered(
    "line.great-tournament.before",
    "Die große Arena. Auf den Rängen sitzen sechs Völker, und zum ersten Mal seit dreihundert Jahren jubelt keiner.",
    "Ihr wisst, was auf der letzten Seite steht. Dann wisst ihr auch, dass ich nicht grausam bin. Ich habe nur nachgerechnet. Die Siegel halten noch neun Tage.",
    "Er hat die Frist richtig berechnet. Ich habe gehofft, er hat sich vertan.",
    "Die Orks stehen auf dem letzten Platz. Verlieren sie heute auch gegen euch, dann sind sie es, die zahlen.",
    "Die Zwerge stehen auf dem letzten Platz. Verlieren sie heute auch gegen euch, dann sind sie es, die zahlen.",
    "Die Dunkelelfen stehen auf dem letzten Platz. Verlieren sie heute auch gegen euch, dann sind sie es, die zahlen.",
    "Die Dämonen stehen auf dem letzten Platz. Verlieren sie heute auch gegen euch, dann sind sie es, die zahlen.",
    "Die Totenbeschwörer stehen auf dem letzten Platz. Verlieren sie heute auch gegen euch, dann sind sie es, die zahlen.",
    "Und wenn wir verlieren, zahlen wir. Sauber ausgedacht, alter Mann.",
    "Wir müssen im Turnier bleiben, sonst hört uns keiner zu. Danach stellen wir uns vor sie. Vor jeden Einzelnen.",
  ),
  ...numbered(
    "remark.great-tournament",
    "Seht sie euch an. Sie kämpfen um ihr Leben, zum ersten Mal. So sieht das aus.",
  ),
  ...numbered(
    "line.great-tournament.after",
    "Damit steht es fest. Ein Volk für fünf. Ich danke euch, ihr habt mir die Entscheidung abgenommen.",
    "Einspruch! Nach Paragraf vier darf jeder den Vertrag einsehen, bevor er vollstreckt wird. Das dauert mindestens bis Sonnenuntergang!",
    "Bis Sonnenuntergang also. Dann kommen meine Männer und holen sie.",
    "Dann müssen deine Männer an uns vorbei.",
    "Ich habe noch nie einen Kampf gewonnen und mich so geschämt.",
  ),
  ...numbered(
    "line.great-tournament.fire",
    "Wissen Sie, was mich am meisten stört? Dass er recht hat. Mit den Zahlen.",
    "Zahlen haben immer recht. Deshalb darf man sie nicht allein lassen.",
    "Das ist klug, Klausel. Steht das irgendwo?",
    "Dann schreiben wir es irgendwo hin.",
  ),

  "map.last-wall": "Die letzte Mauer",
  "chapter.not-one": "Nicht einer",
  "chapter.not-one.aim":
    "Die Männer des Königs kommen, um ein ganzes Volk zu holen. Steht nach sieben Runden noch jemand von euch vor ihnen, geht die Sonne unter, und die Frist ist verstrichen. In Runde 3 kommt Hilfe von allen, bei denen ihr wart.",
  ...numbered(
    "line.not-one.before",
    "Hinter der Mauer stehen Alte, Kinder und ein paar Ziegen, die keiner eingeladen hat. Davor stehen sechs.",
    "Geht zur Seite. Ich will euch nicht auch noch auf der Rechnung haben.",
    "Dreihundert Jahre lang sind wir füreinander umgefallen. Heute bleiben wir füreinander stehen.",
    "Ein schöner Satz. Fünf Völker werden an ihm sterben, wenn ihr recht behaltet.",
    "Mit Verlaub, Majestät: Das hat noch keiner die Toten gefragt.",
    "Genug geredet. An uns kommt keiner vorbei. Nicht einer!",
  ),
  ...numbered(
    "remark.not-one",
    "Ich habe heute Morgen ein paar Briefe verschickt. Keine Gedichte. Haltet durch!",
    "Schaut zur Mauer! Sie sind gekommen! Von überall!",
  ),
  ...numbered(
    "line.not-one.after",
    "Die Sonne ist weg. Auf der Mauer sitzen Leute aus Völkern, die sich gestern noch um Brunnen gestritten haben, und teilen sich Brot.",
    "Ich habe nur geschrieben, wo wir sind. Dass sie kommen sollen, stand nicht darin.",
    "Die Frist ist um. Dann bleibt mir nur eines: Ich gehe allein hinunter und mache es selbst. Haltet mich auf, wenn ihr eine bessere Rechnung habt.",
    "Er geht in den Thronsaal. Dort ist die Treppe. Unter dem vierten Teppich!",
    "Dann gehen wir auch. Alle sechs.",
  ),
  ...numbered(
    "line.not-one.fire",
    "Hast du gesehen? Ein Zwerg hat meine Ziege gefüttert.",
    "Hoffentlich nicht mit Schrauben.",
    "Ich habe heute zum ersten Mal vergessen, mir etwas zu merken.",
    "Das nennt man Feierabend, Vesh.",
  ),
};
