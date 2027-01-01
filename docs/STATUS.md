# Status – Einstieg für jede Session
Stand: 2027-01-01 · Version 1.31.0. Was jede Version gebracht hat: `CHANGELOG.de.md`.
Wird je Session **ersetzt** (≤ 30 kurze Zeilen). „weiter“ = erstes Paket unten (Einzelheiten: ROADMAP), das nicht auf den Maintainer wartet.
## Wo wir stehen
- **Arena** (Turnier, Ligen, freie Kämpfe, Rätsel, Übungen, Ansturm) ist fertig und veröffentlicht, zuletzt in 1.31.0 mit Tortenstand und Waschzuber (D191).
- **Kampagne „Factionfall“** ist ganz spielbar: Akt II ist eine Karte mit 20 Runden, seit 1.25.0 gemalt wie die Schlachtfelder, mit Wegen, Farben der Besitzer und Anzeige der Schritte (Wünsche des Maintainers vom 2026-12-31, die Karte wird gerade gespielt). Seit 1.26.0 mit Banditenlagern, Beute, Dörfern mit Auftrag und vier eigenen Banditen-Kämpfern; gleiche Völker tragen im Kampf verschiedene Farben (D184–D186). Seit 1.27.0 lässt sich die Karte zoomen, seit 1.28.0 stehen die Namen der Orte darauf. Seit 1.29.0 deutlich leichter (D188). Seit 1.30.0 geht man in die Siedlungen hinein und lässt Trupps direkt am Heer aufsteigen (D189, D190). Alle drei Akte sind auf Fehler durchgesehen.
- **Weltkarte** (Große Ebbe) ist im Repository, aber abgeschaltet (D83).
- Wo was im Code liegt, bekannte Fallen, Messen: `docs/CODEMAP.md`, nur den passenden Abschnitt lesen.
## Nächste Aufgaben
1. **Lager des Turniers wie die Städte umbauen, sobald dem Maintainer die Städte aus 1.30.0 gefallen:** Heer als Reihe von Figuren (`armyPanel.ts` als Muster), Anwerben und Ausrüstung als Orte zum Antippen (ROADMAP Phase 6).
2. **Kampagne nachziehen, sobald er sie gespielt hat:** zu leicht? Stärke: `limits` in `stories/arena/campaign.ts`, Tempo und Preise `campaignRealm.ts`, messen mit `npm run realm`. Der KI blieben am Ende etwa 105 Holz und 79 Erz übrig.
3. **Bekannter werden (ROADMAP R4c), wartet auf den Maintainer:** Konto bei itch.io, Google/Bing, Show HN (`tmp/bekannter-werden.md`, nicht im Repo). Paket: `npm run build && npm run itch`. Nachsehen, ob jemand geantwortet hat: Trilarion/opensourcegames Issue 542, bobeff/open-source-games PR 201.
- Sonst ist nichts offen, was ohne den Maintainer geht. Bei „weiter“ eine gemischte Zehn wie in ROADMAP Phase 5b („Another mixed ten“) vorschlagen oder nach einem Thema fragen.
## Wartet auf den Maintainer
- Ausprobieren: `docs/PLAYTEST.md`, die neuesten Fragen zuerst. Am wichtigsten: ob man sich in den Städten sofort zurechtfindet, und ob die Kampagne jetzt richtig schwer ist.
- Thema der zweiten Story (ARCHITECTURE §16), nötig in Phase 5.
## Hinweise
- Höchstens drei Skripte mit Browser zugleich (`play`, `touch`, `offline`): sonst hängen sie bei „Lädt …“. `touch` startet selbst mehrere: allein laufen lassen, eine Größe je Lauf (50 s).
- Messungen (`ladder`, `peoples`, `sim`, `realm`) nie zugleich, und währenddessen nichts unter `stories/` oder `src/` ändern: Am 2026-12-31 lief eine Messung so ins Leere.
- Neues Feld im Zustand = neue Speicherversion mit Migration. Meist geht es ohne: ein anderes Hindernis statt eines Zählers (D172, D178).
- Neues Ereignis im Kampf: der Compiler zeigt fast alle Stellen, `src/view/after.ts` nicht immer. Ein Test wie „the display knows from the events alone“ in `test/core/battle/prick.test.ts` findet es.
- WebKit prüfen: `node scripts/build/check-browsers.mjs <Ordner mit playwright> --only webkit`. Firefox startet auf diesem Mac nicht.
- `npm run ladder` mit `--veteran --division 1 --law green-thumb --steps 9` wird auch in 420 s nicht fertig, schon in 1.26.0. Gesetze mit den Kämpfen 3 und 5 messen.
- Platz im Code: 367 von 375 KB (gzip, D189), einfache Quellen sind ausgeschöpft. Was three.js noch Unbenutztes mitbringt, steht in `scripts/lib/three.mjs` (D182).
