# Was der Maintainer ausprobieren könnte

Fragen, die nur beim Spielen zu beantworten sind, die neuesten zuerst. Nichts davon hält die Arbeit auf. Beantwortete werden gestrichen,
was daraus folgt, steht in ROADMAP. Nie ganz lesen: `node scripts/agent/md-section.mjs docs/PLAYTEST.md "1.26.0"`.

## 1.35.0

**Aussehen** (nach den Bildern in `tmp/artwork-examples/`): Bretter als Inseln im Himmel, fließendes Wasser, Lichtkanten an den Figuren, kräftigere Farben, Helden auf der Startseite, Wappen der Völker. Trifft es den Ton der Bilder? Ist etwas zu viel, lenkt etwas vom Kampf ab?
**Läuft es auf dem Telefon noch flüssig?** Nicht gemessen. Am besten im letzten Kampf des Turniers und am Wasserfall (Ort „Der See mit den Flößen“), mit „Messwerte anzeigen“.
**Lager:** Auf der Seite „Kampf“ steht jetzt das Heer auf dem Platz, Figuren und Häuser lassen sich antippen. Findet man das von selbst? Nimmt es zu viel Platz weg?
**Feuer** schadet jetzt für jedes brennende Feld auf dem Weg, Dämonen gar nicht. Sieht man das vorher? Sind Dämonen zu stark? Gemessen gewinnen sie 56 % (± 8).
**Bretter** sind auf beiden Seiten verschieden. Abwechslungsreicher, oder wirkt es manchmal ungerecht?

## 1.34.0

**Startseite:** Arena und Geschichte sind jetzt zwei Karten. Findet man beides sofort? **Menügröße** (Startseite unten, Lager → „Mehr“): Auf dem Telefon ist alles 20 % kleiner. Richtig so, oder noch kleiner (70 %)? Ist etwas zu klein zum Lesen?
**Totenrufer der Nekromanten:** Gekreuzte Knochen zeigen, wo er jemanden erwecken kann. Versteht man das Beschwören jetzt?
Szenen vor dem Kampf ohne Heranzoomen: Erkennt man noch, was passiert?

## 1.33.0

**Angelrute** (Übung „Petri Heil“, Ort „Der Angelteich“): Sieht man vor dem Wurf, wer anbeißt und wo er landet? Macht es Spaß, jemanden durch ein Loch zu ziehen? Erkennt man die Rute auf dem Telefon?
**Chilitopf** (Übung „Ganz schön scharf“, Ort „Die Feldküche“): Lohnt sich ein Zug fürs Essen? Gemessen wird dort fast achtmal je Kampf gelöffelt: zu oft?
**Was fliegt:** Bumerang, Torte, Boxhandschuh und Bolzen haben jetzt ihre eigene Gestalt. Groß genug, schnell genug?
Fünf neue Rätsel mit Ruten am Ende der Liste. Titelszenen „big-catch“ und „too-hot“: lustig? Die Schnur und das Schlucken sind nur gerechnet, nicht gehört.
**Ansturm:** Wer über das Menü geht, behält sein Ergebnis. Erwartet man das so, oder soll vorher eine Frage kommen?

## 1.32.0

**Bumerangständer** (Übung „Alles kommt zurück“, Ort „Die Jagdgründe“): Sieht man vor dem Wurf, wohin das Dreieck geht? Nutzt man die sichere Mitte? Er geht nie aus: In den Jagdgründen wird gut achtmal je Kampf geworfen, zu oft?
**Feldbett** (Übung „Ein Nickerchen“, Ort „Der Schlafsaal“): Lohnt sich das Schlafen, oder traut man sich nie? Fällt auf, dass das Bett nach zwei Schläfern hin ist?
Fünf neue Rätsel am Ende der Liste. Titelszenen „it-comes-back“ und „sweet-dreams“: lustig? Das Schwirren und das Schnarchen sind nur gerechnet, nicht gehört.
**Werkstatt für Rätsel:** Sind die Pfeile hinter Geysir, Floß, Spiegel verständlich?

## 1.31.0

**Tortenstand** (Übung „Torte für alle“, Ort „Die Konditorei“): Sieht man, wer in der Linie steht? Lohnt es, für eine Torte den eigenen Angriff herzugeben, oder nervt es, selbst auszusetzen? Drei Torten je Stand: zu viele?
**Waschzuber** (Übung „Badetag“, Ort „Das Badehaus“): Versteht man vorher, wie weit jemand rutscht? Merkt man, dass die Seife liegen bleibt? Gemessen gewinnt im Badehaus nur die Hälfte: zu gemein mit den Abgründen?
Fünf neue Rätsel am Ende der Liste: zu leicht, zu schwer? Titelszenen „last-piece“ und „bubble-bath“: lustig? Klatschen der Torte und das Wasser mit der Ente sind nur gerechnet, nicht gehört.

## 1.29.0

**Kampagne leichter** (Anwerben ohne Grenze, 10 Schritte, Gegner mit 80 %): Passt es jetzt, oder ist es zu leicht geworden? Die KI gewinnt fast alles. Die Grenzen sind zwei Zahlen: `limits` in `stories/arena/campaign.ts`. Ein laufender Spielstand geht weiter, die 10 Schritte gibt es ab der nächsten Runde.
Sind 20 Runden mit 10 Schritten noch nötig, oder ist am Ende nichts mehr zu tun? Ein Kampf braucht weiter alle Schritte auf: richtig so? Bosse (★): Räuberhauptmann, Marschallin, „Nicht einer“, König, Unter der Arena: die richtigen?
**Aufstieg durch Siege:** Merkt man, dass ein Trupp nach zwei Siegen kostenlos aufsteigen darf?

## 1.27.0

Springteufel (Übung „Überraschung!“, Ort „Der Spielzeugladen“) und Sündenbock (Übung „Der Sündenbock“, Ort „Der Ziegenhof“): Sieht man, wohin der Handschuh schlägt? Versteht man, warum ein Hieb die Ziege trifft, und ärgert es, dass sie auch dem Gegner hilft?
Fünf neue Rätsel damit (die letzten der Liste): zu leicht, zu schwer? Vier Szenen auf dem Titelbild und vor Kämpfen. Feder und Meckern sind nur gemessen, nicht gehört: Klingen sie gut?

## 1.26.0

**Trikots:** Menschen gegen die Leute des Königs sind jetzt Blau gegen Rot. Gefallen die Farben, auch bei den anderen Völkern (`away` in `look/theme.ts`)?
Zirkuskanone (Übung „Die lebende Kanonenkugel“, Ort „Der Wanderzirkus“) und Schnappkraut (Übung „Fütterungszeit“, Ort „Das Gewächshaus“): Fliegt man gern? Fünf neue Rätsel am Ende der Liste: zu schwer, zu leicht? Klingen Kanone (mit Kolbenflöte) und Zuschnappen gut (nur gerechnet, nicht gehört)? Titelszenen „flyer“, „loot“: lustig?

## 1.25.0

**Karte in Akt II der Kampagne:** Ist jetzt klar, wie die Heere ziehen (einmal tippen zeigt den Weg, noch einmal tippen geht ihn), oder stört das zweite Tippen? Sieht man auf einen Blick, wie weit das Heer noch kommt (gelbe Striche, helle Felder) und wo man noch bauen oder anwerben kann (oranges Zeichen, Liste „Das geht noch in dieser Runde“)? Sind die Wege schnell genug und an den richtigen Stellen? Dauert das Öffnen der Karte auf dem Telefon spürbar? Schneeball (Übung „Schneeballschlacht“, Ort „Die Schneeballwiese“) und schlafender Drache (Übung „Schlafende Drachen“, Ort „Der Drachenhort“): Versteht man, dass der Ball beim Rollen wächst und dass Lärm weckt? Fünf Rätsel damit am Ende der Liste: zu schwer, zu leicht? Klingen Schnee, Schnarchen und Brüllen gut (nur gerechnet, nicht gehört)?

## 1.24.0

Voodoo-Puppe (Übung „Nadelstiche“, Ort „Das Puppenhaus“): Versteht man, dass den Stich spürt, wer der Puppe am nächsten ist, und schickt man deswegen jemanden weg oder schubst? Totem (Übung „Auf wessen Seite?“, Ort „Das Tal der Totems“): Sieht man, wem es gehört (rund und blaugrün, eckig und rot), und lohnt es einen Zug? Rätsel „Der lange Arm“, „Platz da!“, „In der ersten Reihe“, „Geborgte Kraft“ am Ende der Liste: zu schwer, zu leicht? Klingen Nadel und Trommeln gut (nur gerechnet, nicht gehört)? Titelszenen „needle“, „mine“: lustig? Abzeichen der Kampagne (unten auf der Karte und am Lagerfeuer): Macht es neugierig, dass drei noch verborgen sind? Kampagnenkarte quer auf dem Telefon: genug Platz?

## 1.23.0 (Kampagne, zweiter Akt)

Weiß man, was man zuerst tun soll? Reichen 20 Runden, sind sie zu lang? Ist das Heer des Königs mit Vorbereitung zu schaffen und ohne nicht? Lohnt sich ein neues Dorf?

## 1.22.0

Ligen: Sind die Kämpfe mit der starken Menschen-Armee knapp, aber zu schaffen (Zahl im Lager: „Stärke“)? Zu leicht oder zu schwer: `percent`, `victory`, `defeat` unter `balance` in `stories/arena/arenas.ts`. Zwei Menschen mit eigenen Armeen: Macht das Aufrüsten des Schwächeren Spaß, oder dauert es zu lange?

## 1.21.0

Tauschstein (Übung „Guter Tausch“, Ort „Die Tauschbörse“): Sieht man, mit wem man tauscht? Bombe (Übung „Heiße Kartoffel“, Ort „Die Bombenwerkstatt“): Ist klar, dass sie erst am Ende der Runde hochgeht, und macht das Weiterschieben Spaß? Klingen Lunte, Bombe, Rauchtopf, Sanduhr und Tausch gut (nur am Spektrum geprüft, nicht gehört)? Titelszenen „potato“, „trade“, „slow“, „vanish“: lustig?

## 1.20.0

Ist das Rätsel des Tages am Montag leicht und am Sonntag knifflig genug? Burgtor und Kriegslager: Geht man auf das Ziel oder reibt man doch alle auf? Sanduhr (Übung „Die Letzten zuerst“): Versteht man „⇄ Langsame zuerst“, und lohnt das Umdrehen einen Zug? Rauchtopf (Übung „Dicke Luft“): Ist klar, dass der Rauch zu den Schützen gehört?

## 1.19.0

Akt III: Spürt man in der Arena, dass der Sieg wehtut? Ist der König (KI gegen KI 61 %) zu schwer? Merkt man bei „Unter dem Sand“, dass die Zahl der Besiegten zählt? Welches Ende nimmt man, und sind die Gründe für ein gesperrtes verständlich?

## 1.18.0

Akt II der Kampagne: Sind die sechs Ziele klar und verschieden genug? Fallen die Entscheidungen schwer? Ändert die Zahl der Besiegten im Lager, wie man kämpft? Messen: `npm run lessons -- --campaign --level normal --visits 3`.

## 1.17.0

Übungen „Klopf, klopf“ (Tor) und „Nur geliehen“ (Banner): Sind die Ziele klar, ist das Fass die bessere Idee als drei Hiebe, und macht das Tragen Spaß? Handelsstraße und Alter Wachturm (freier Kampf, Turnier ab Kampf 9): Beschützt man den Priester gern oder nervt er, sind acht Runden zu lang? Knopf „Was ist neu?“: erst beim nächsten Update zu sehen.

## 1.16.0

Kampagne (Turnierauswahl, oder Lager → „Mehr“ → „Geschichte: Factionfall“): Will man wissen, wie es weitergeht? Stimmt der Ton, sind die Gespräche zu lang oder zu kurz? Sind die vier Kämpfe auf „Normal“ richtig schwer? Versteht man, dass Tarka in Runde 3 die Seite wechselt? Übungen „Sicheres Geleit“ und „Keinen Schritt zurück“: Sind die Ziele klar?

## 1.14.0

Ort „Das Geysirfeld“ (freier Kampf): Sieht man sofort, welche Geysire als Nächste ausbrechen (orange), und stößt man Gegner darauf? Ist ein Hex weit genug? Übung „Aufwärts“: Versteht man den Aufzug?

## 1.13.0

Orte „Die Schlucht“, „Der Schneehang“, „Der See mit den Flößen“, „Der Spiegelsaal“ (freier Kampf): Traut man sich auf die Brücke, solange jemand am Pfosten steht? Sieht man, wohin der Schnee rutscht und wohin das Floß treibt? Ist der Lichtstrahl klar zu sehen, und lohnt es sich, den Spiegel zu drehen? Übungen „Seil ab“, „Unter Schnee“, „Alle an Land“, „Ein Licht geht auf“, neun Rätsel am Ende der Liste: zu schwer, zu leicht?

## 1.12.0

Orte „Das alte Bergwerk“, „Der Rummelplatz“, „Die Imkerei“ (freier Kampf): Wartet man mit der Lore, bis genug auf dem Gleis stehen? Versteht man die Wippe ohne Erklärung, und stört es, dass schon das Betreten wirft? Sieht man, wen die Bienen verfolgen, und geht man deswegen ins Wasser? Übungen „Alles einsteigen“, „Hoch mit dir“, „Fleißige Bienen“, sechs Rätsel am Ende der Liste, Pläne und Gesetze: zu schwer, zu leicht? Hält der Akku länger, fällt auf, dass das Brett beim Nachdenken seltener zeichnet?

## 1.10.0

Orte „Die Ölmühle“, „Das Drehwerk“, „Das trockene Tal“ (freier Kampf, Namen in `texts/de.ts`): Macht man das Öl absichtlich an, dreht man im richtigen Moment, versteht man die Pfeile vor der Flut? Stört der Dampf die Fernkämpfer spürbar? Vier Übungen, neun Rätsel (am Ende der Listen), drei Pläne, drei Gesetze: zu schwer, zu leicht?

## 1.9.0

Rätsel „Rückflug“, „Bumerang“, „Frei Haus“ (Pilze), „Kettenreaktion“, „Achtung, Säule!“, „Die letzte Stütze“ (Säulen), am Ende der Liste: zu schwer, zu leicht, macht der Flug über den eigenen Kopf Spaß?

## 1.3.0 (Umzug)

Ist die Armee auf dem Telefon mitgekommen? Google Search Console für die neue Adresse (ROADMAP R2).

## 1.2.0 (Zwerge)

Betäuben (Hammerwerfer sofort, Axtkämpfer ab Rang 2): Lohnt es sich gegen einen Hieb, sieht man, wer aussetzt (✷, blass in der Reihenfolge)? Felswände (Schildträger, auch in der Übung „Im Schatten“): Trennt man damit wirklich Gegner, ist eine weitere Runde das richtige Maß?

## 0.45.0

Tutorial (Einladung nur für Neue, sonst Lager → „Mehr“ → „Tutorial“): Reicht das für jemanden, der so ein Spiel nicht kennt? Eiskeller und Magnetfelsen (freier Kampf): Versteht man Frosttopf und Magnetstein ohne Erklärung? „Nachschlagen“ (Lager → „Mehr“): Fehlt etwas? CONTRIBUTING.md und Vorlagen für Meldungen auf GitHub: So gedacht?

## 0.44.0

Zug neu beginnen (Kampfmenü, Taste R, einmal je Kampf): Findet man es, ist einmal das richtige Maß? Aufstellung im Wechsel (freier Kampf): eine echte Wahl, zu zweit wie gegen die KI? Kampf als Datei (am Ende; ansehen im Lager unter „Mehr“): Klappt das Weitergeben auf dem Telefon? Rote Grube und Heilbäume (freier Kampf): Versteht man beide ohne Erklärung? README auf GitHub: So gedacht?

## 0.43.0

Rätsel bauen (Rätsel → „Rätsel bauen“): Kommt man auf dem Telefon zurecht, geht der Link im Messenger auf? Anführer holen aus (Kampf 6 und 12, freier Kampf „Mit Anführern“): Sieht man die Felder rechtzeitig, schubst man Gegner hinein? Relikte (vor Kampf 4, 7, 10): eine echte Wahl? Gewitterteiche (freier Kampf): Versteht man, dass Wasser den Blitz weiterträgt? Blick von oben (Knopf ⬡, Taste V): hilft er? Bilanz mit Titeln am Ende des Turniers; „Wer wird was?“ im Lager (unten bei der Armee): so gedacht?

## 0.41.0

Stufen bis 10 allein durch Erfahrung, mit einer Wahl je Stufe (Leben, Angriff, Tempo): eine echte Wahl, geht es schnell genug? Entscheidung ab Runde 10 (alles macht je Runde 50 % mehr Schaden): spannend oder unfair? Stammbaum auf der Kämpferseite, Wege als Bilder im Lager: hilfreich?

## 0.40.0

Verschmelzen (Lager, Armee): Sind die drei Stufen verlockend, die Preise (6, 14, 30 Gems) richtig? Sterne ✦: reicht das, um Verschmolzene zu erkennen? Anfeuern, Abwehren, Aufladen: versteht man sie im Kampf? Talentbaum: Kommt man in Liga 2 bis 3 dazu, fehlen Talente? Aktualisieren lädt erst nach dem Klick (greift ab dem Update nach v0.40.0).

## 0.39.0

Server: Einstellungsseite (Adresse steht im Programmfenster) klar? QR-Code vom Telefon lesbar? Betrieb über das Internet mit Passwort ist nur am eigenen Rechner geprüft. Abzeichen als Medaillen: schön? Ohne Aufstellen, Schützen und Heiler hinten: Fehlt etwas? Spielfeld nach dem Drehen wieder gerade? Hexenküche (freier Kampf, Turnier ab Kampf 5): Tritt man die Kessel, und ist Gift spürbar? Pläne Giftmischer, Torwächter, Netzspinner (der schwerste); Gesetze Hexengebräu, Spinnweben, Wildnis. Übungen 23 bis 26, Rätsel 37 bis 42. Titelbild: sieben neue Szenen, witzig?

## 0.38.0

Server auf dem Mac starten (Startseite → „Server für macOS“, Anleitung dort): Kommt man an der Warnung von macOS vorbei? Auf dem Telefon die Adresse aus dem Fenster öffnen: Lässt die Firewall es durch? Eine Partie über mehrere Tage: Findet man sie wieder, führt der Knopf neben dem Menü gut zur nächsten? Ein Windows-Rechner ist ungetestet. PayPal: Ist der Hinweis auf der Startseite und nach einem Turnier (höchstens alle 90 Tage) dezent genug?

## 0.36.0

Zeughaus (freier Kampf, Turnier ab Kampf 9): Versteht man, dass der Bolzen gerade von einem weg fliegt, und kämpft man um die Ballisten? Sind 13 Angriff und zwei Bolzen richtig? Wilder Garten (freier Kampf, Turnier ab Kampf 7): Drängen die Ranken genug, und brennt man sie gezielt nieder? Pläne Belagerer, Dornenhüter, Spiegelbild; Gesetze Belagerung, Gekrönte Häupter, Trommelschlag: Ändert eines, wie man spielt? Übungen 15 bis 18 (Balliste, Hecke, Nebel, Bohlen): klar? Rätsel 25 bis 30: wieder genau richtig?

## 0.33.0

Tempo 1× auf dem MacBook: jetzt richtig (wer selbst ½× gewählt hat, behält es: Taste T)? Uhrwerk (freier Kampf): Zählt man mit und stößt Gegner auf die nächsten Stacheln? Eisfluss (freier Kampf): spannend oder zu zufällig? Pläne Sturmtrupp, Sprengmeister, Festung (ab Kampf 5): Stellt man sich darauf ein? Gesetze Erschöpfung, Stille, Palisaden (freier Kampf): Ändert eines, wie man spielt?

## 0.32.0

Fühlen sich zwei Turniere jetzt verschieden an, oder fehlt noch etwas? Pläne der Gegner (ab Kampf 5, im Lager angekündigt): Stellt man seine Armee darauf ein? Sternenfall (freier Kampf): Sieht man rechtzeitig, wo Steine fallen? Thronhof (freier Kampf): Ist „Hauptmann schützen oder jagen“ spannend, oder geht es zu schnell? Findet man den Knopf „Zum Hauptmann“ in der Aufstellung? Feld antippen: Fehlt eine Angabe?

## 0.30.0

Gaben im Ansturm (eine von drei nach jeder geschlagenen Welle): eine echte Wahl, und kommt man damit weiter (KI: eine halbe bis ganze Welle)? Zweiter Befehl je Volk (ab Kampf 4 im Lager): Wählt man je nach Gegner? Stachelpfosten (Kampf 3 und 11) und Stromschnellen (Kampf 11): Stößt man Gegner hinein, versteht man die Pfeile im Wasser? Lava ab Runde 10 statt 8: jetzt richtig?

## 0.20.0

Macht das Ausgeben der Gems Spaß, ist „neuer Kämpfer oder Aufstieg?“ eine echte Frage? Sind die Talente klar und verschieden genug?

## Beantwortet und noch offen aus älteren Versionen

**Beantwortet am 2026-12-25 (Telefon):** Arena läuft super, macht Spaß, alles ist gut zu unterscheiden, „Normal“ ist am Anfang gut spielbar; three.js bleibt (D46). **Offen aus v0.16.0:** Wie schwer ist „Normal“ in den Kämpfen 7 bis 12? Bildrate im letzten Kampf (Schalter „Messwerte“)? Lohnen Fässer, Mauern und Abgründe? Soll auch die Große Ebbe in 3D? **Offen aus älteren Versionen, Kampf:** Ist die Tastatur bequem (Tab, Pfeile, Enter, Esc)? Sind 15 % Zufall spannend (`LUCK` in `src/core/battle/luck.ts`)? Kampfbericht hilfreich? Fragen zur Weltkarte sind mit ihr entfallen (alter Stand: Tag `v0.31.0`).
