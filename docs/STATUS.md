# Status – Einstieg für jede Session
Stand: 2026-12-31 · Version 1.24.0. Was jede Version gebracht hat: `CHANGELOG.de.md`.
Wird je Session **ersetzt** (≤ 30 kurze Zeilen). „weiter“ = erstes Paket unten (Einzelheiten: ROADMAP), das nicht auf den Maintainer wartet.
## Wo wir stehen
- **Arena** (Turnier, Ligen, freie Kämpfe, Rätsel, Übungen, Ansturm) ist fertig und veröffentlicht, zuletzt mit Voodoo-Puppe und Totem.
- **Kampagne „Factionfall“** ist ganz spielbar: Akt II ist eine Karte mit 20 Runden, sieben Abzeichen. Der Maintainer hat begonnen, bis zum Ende gespielt hat sie noch niemand.
- **Weltkarte** (Große Ebbe) ist im Repository, aber abgeschaltet (D83).
- Wo was im Code liegt, bekannte Fallen, Messen: `docs/CODEMAP.md`, nur den passenden Abschnitt lesen.
## Nächste Aufgaben
1. **Kampagne nachziehen, sobald der Maintainer die 20 Runden gespielt hat:** Tempo, Preise, Schwierigkeit (Zahlen in `stories/arena/campaignRealm.ts`, messen mit `npm run realm`). Am Ende bleiben der KI viel Holz und Erz übrig: höhere Preise oder mehr zum Ausgeben.
2. **Bekannter werden (ROADMAP R4c), wartet auf den Maintainer:** Konto bei itch.io, Google/Bing, Show HN (`tmp/bekannter-werden.md`, nicht im Repo). Paket: `npm run build && npm run itch`. Nachsehen, ob jemand geantwortet hat: Trilarion/opensourcegames Issue 542, bobeff/open-source-games PR 201.
3. **Sonst ist nichts offen, was ohne den Maintainer geht.** Bei „weiter“ eine gemischte Zehn wie in ROADMAP Phase 5b („Another mixed ten“) vorschlagen oder nach einem Thema fragen.
## Wartet auf den Maintainer
- Ausprobieren: `docs/PLAYTEST.md`, die neuesten Fragen zuerst. Am wichtigsten: die Kampagne von Anfang bis Ende.
- Thema der zweiten Story (ARCHITECTURE §16), nötig in Phase 5.
## Hinweise
- Messungen (`ladder`, `peoples`, `sim`, `realm`) nie zugleich, und währenddessen nichts unter `stories/` oder `src/` ändern: Am 2026-12-31 lief eine Messung so ins Leere.
- Neues Feld im Zustand = neue Speicherversion mit Migration. Meist geht es ohne: ein anderes Hindernis statt eines Zählers (D172, D178).
- Neues Ereignis im Kampf: der Compiler zeigt fast alle Stellen, `src/view/after.ts` nicht immer. Ein Test wie „the display knows from the events alone“ in `test/core/battle/prick.test.ts` findet es.
- WebKit prüfen: `node scripts/build/check-browsers.mjs <Ordner mit playwright> --only webkit`. Firefox startet auf diesem Mac nicht.
