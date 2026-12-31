# Status – Einstieg für jede Session
Stand: 2026-12-31 · veröffentlicht: 1.26.0. **1.27.0 ist fertig, geprüft und committet, aber nicht veröffentlicht** (siehe „Wartet auf den Maintainer“). Was jede Version gebracht hat: `CHANGELOG.de.md`.
Wird je Session **ersetzt** (≤ 30 kurze Zeilen). „weiter“ = erstes Paket unten (Einzelheiten: ROADMAP), das nicht auf den Maintainer wartet.
## Wo wir stehen
- **Arena** (Turnier, Ligen, freie Kämpfe, Rätsel, Übungen, Ansturm) ist fertig und veröffentlicht, in 1.27.0 mit Springteufel und Sündenbock (D187).
- **Kampagne „Factionfall“** ist ganz spielbar: Akt II ist eine Karte mit 20 Runden, seit 1.25.0 gemalt wie die Schlachtfelder, mit Wegen, Farben der Besitzer und Anzeige der Schritte (Wünsche des Maintainers vom 2026-12-31, die Karte wird gerade gespielt). Seit 1.26.0 mit Banditenlagern, Beute, Dörfern mit Auftrag und vier eigenen Banditen-Kämpfern; gleiche Völker tragen im Kampf verschiedene Farben (D184–D186). In 1.27.0 lässt sich die Karte zoomen. Alle drei Akte sind auf Fehler durchgesehen.
- **Weltkarte** (Große Ebbe) ist im Repository, aber abgeschaltet (D83).
- Wo was im Code liegt, bekannte Fallen, Messen: `docs/CODEMAP.md`, nur den passenden Abschnitt lesen.
## Nächste Aufgaben
1. **Kampagne nachziehen, sobald der Maintainer die 20 Runden gespielt hat:** Tempo, Preise, Schwierigkeit (Zahlen in `stories/arena/campaignRealm.ts`, messen mit `npm run realm`). Am Ende bleiben der KI viel Holz und Erz übrig: höhere Preise oder mehr zum Ausgeben.
2. **Bekannter werden (ROADMAP R4c), wartet auf den Maintainer:** Konto bei itch.io, Google/Bing, Show HN (`tmp/bekannter-werden.md`, nicht im Repo). Paket: `npm run build && npm run itch`. Nachsehen, ob jemand geantwortet hat: Trilarion/opensourcegames Issue 542, bobeff/open-source-games PR 201.
3. **Sonst ist nichts offen, was ohne den Maintainer geht.** Bei „weiter“ eine gemischte Zehn wie in ROADMAP Phase 5b („Another mixed ten“) vorschlagen oder nach einem Thema fragen.
## Wartet auf den Maintainer
- **Freigabe für das Release 1.27.0:** Der Auto-Modus hat es zweimal blockiert (Commit, Tag, Push von `main`). Changelog steht, danach Skill `release`. Die PRs 1 und 2 von Dependabot sind lokal übernommen und schließen sich danach.
- Ausprobieren: `docs/PLAYTEST.md`, die neuesten Fragen zuerst. Am wichtigsten: ob die Karte in Akt II von selbst verständlich ist, und ob die Banditen Spaß machen oder zu leicht sind.
- Thema der zweiten Story (ARCHITECTURE §16), nötig in Phase 5.
## Hinweise
- Messungen (`ladder`, `peoples`, `sim`, `realm`) nie zugleich, und währenddessen nichts unter `stories/` oder `src/` ändern: Am 2026-12-31 lief eine Messung so ins Leere.
- Neues Feld im Zustand = neue Speicherversion mit Migration. Meist geht es ohne: ein anderes Hindernis statt eines Zählers (D172, D178).
- Neues Ereignis im Kampf: der Compiler zeigt fast alle Stellen, `src/view/after.ts` nicht immer. Ein Test wie „the display knows from the events alone“ in `test/core/battle/prick.test.ts` findet es.
- WebKit prüfen: `node scripts/build/check-browsers.mjs <Ordner mit playwright> --only webkit`. Firefox startet auf diesem Mac nicht.
- `npm run ladder` mit `--veteran --division 1 --law green-thumb --steps 9` wird auch in 420 s nicht fertig, schon in 1.26.0. Gesetze mit den Kämpfen 3 und 5 messen.
- Platz im Code: 359 von 365 KB (gzip), einfache Quellen sind ausgeschöpft. Was three.js noch Unbenutztes mitbringt, steht in `scripts/lib/three.mjs` (D182).
