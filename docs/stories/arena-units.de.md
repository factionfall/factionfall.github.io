# Die Arena: Wer wird was?

[in English](arena-units.md)

Alle Kämpfer des Spiels, wie sie aufsteigen und was aus zweien zusammen wird. Die Seite entsteht aus den Daten des Spiels (`npm run unit-pages`).

[Menschen](#menschen) · [Orks](#orks) · [Dunkelelfen](#dunkelelfen) · [Dämonen](#dämonen) · [Zwerge](#zwerge) · [Nekromanten](#nekromanten)

## So geht es

- **Aufsteigen:** Mit Erfahrung und Gems steigt jeder angeworbene Kämpfer zweimal auf, zu ★ und zu ★★. Jedes Mal wählst du ein Talent.
- **Verschmelzen:** Aus zwei *verschiedenen* Kämpfern wird einer. Für den ersten Schritt brauchen beide mindestens ★. Talente und Erfahrung beginnen von vorn, die höhere Stufe bleibt.
- **Ränge darüber:** ✦ Meister, ✦✦ Legende, ✦✦✦ Titan. Das geht in jedem Volk gleich.
- Der ganze Weg bis zum Titan braucht 8 Kämpfer und allein für das Verschmelzen 82 Gems.

## Menschen

```mermaid
flowchart LR
  g1["Lichtpriester<br>Grenadier"] -->|"mit jemand anderem, beide ab ★"| r9["Bannerherr ✦"]
  g2["Schildwache<br>Eiserner Riese"] -->|"mit jemand anderem, beide ab ★"| r10["Burgwächter ✦"]
  g3["Schwertkämpfer<br>Ritter<br>Lanzer<br>Armbrustschütze<br>Erzmagier"] -->|"mit jemand anderem, beide ab ★"| r11["Drachentöter ✦"]
  r9["Bannerherr ✦"] --> r12["Hochmeister ✦✦"]
  r10["Burgwächter ✦"] --> r12["Hochmeister ✦✦"]
  r9["Bannerherr ✦"] --> r13["Feldmarschall ✦✦"]
  r11["Drachentöter ✦"] --> r13["Feldmarschall ✦✦"]
  r10["Burgwächter ✦"] --> r14["Löwenritter ✦✦"]
  r11["Drachentöter ✦"] --> r14["Löwenritter ✦✦"]
  r12["Hochmeister ✦✦"] --> r15["Sonnenkaiser ✦✦✦"]
  r13["Feldmarschall ✦✦"] --> r15["Sonnenkaiser ✦✦✦"]
  r14["Löwenritter ✦✦"] --> r15["Sonnenkaiser ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Eiserner Riese ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 75 | 17 | 1 | Wegstoßen |
| **Bannerherr ✦** | Lichtpriester oder Grenadier, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 56 | 13 | 3 | Anfeuern, Heilen |
| **Burgwächter ✦** | Schildwache oder Eiserner Riese, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 76 | 13 | 1 | Abwehren, Wegstoßen |
| **Drachentöter ✦** | Schwertkämpfer, Ritter, Lanzer, Armbrustschütze oder Erzmagier, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 62 | 15 | 2 | Wegstoßen, Kraft sammeln |
| **Hochmeister ✦✦** | Bannerherr ✦ und Burgwächter ✦ | 14 Gems | 8 | 112 | 18 | 2 | Anfeuern, Abwehren, Heilen |
| **Feldmarschall ✦✦** | Bannerherr ✦ und Drachentöter ✦ | 14 Gems | 8 | 98 | 21 | 2 | Anfeuern, Heilen, Kraft sammeln |
| **Löwenritter ✦✦** | Burgwächter ✦ und Drachentöter ✦ | 14 Gems | 8 | 118 | 21 | 1 | Abwehren, Wegstoßen, Kraft sammeln |
| **Sonnenkaiser ✦✦✦** | zwei von Hochmeister ✦✦, Feldmarschall ✦✦, Löwenritter ✦✦ | 30 Gems | 12 | 190 | 30 | 2 | Anfeuern, Abwehren, Kraft sammeln |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Schwertkämpfer | 28 / 34 / 41 | 10 / 12 / 13 | 1 | – |
| Armbrustschütze | 20 / 24 / 30 | 9 / 10 / 12 | 4 | – |
| Schildwache | 35 / 43 / 52 | 8 / 9 / 11 | 1 | Wegstoßen |
| Lichtpriester | 20 / 24 / 30 | 6 / 7 / 8 | 2 | Heilen |
| Ritter | 35 / 43 / 52 | 12 / 14 / 16 | 1 | – |
| Lanzer | 25 / 31 / 37 | 9 / 10 / 12 | 2 | – |
| Grenadier | 24 / 29 / 36 | 8 / 9 / 11 | 2 | Beschuss |
| Erzmagier | 17 / 21 / 25 | 11 / 13 / 15 | 5 | Flammenwaffe |
| Eiserner Riese | 51 / 62 / 75 | 13 / 15 / 17 | 1 | – |

## Orks

```mermaid
flowchart LR
  g1["Schamane<br>Braumeister"] -->|"mit jemand anderem, beide ab ★"| r9["Kriegstrommler ✦"]
  g2["Rammbock<br>Troll"] -->|"mit jemand anderem, beide ab ★"| r10["Felshaut ✦"]
  g3["Raufbold<br>Berserker<br>Speerjäger<br>Axtwerfer<br>Felswerfer"] -->|"mit jemand anderem, beide ab ★"| r11["Schädelspalter ✦"]
  r9["Kriegstrommler ✦"] --> r12["Stammesvater ✦✦"]
  r10["Felshaut ✦"] --> r12["Stammesvater ✦✦"]
  r9["Kriegstrommler ✦"] --> r13["Blutrufer ✦✦"]
  r11["Schädelspalter ✦"] --> r13["Blutrufer ✦✦"]
  r10["Felshaut ✦"] --> r14["Bergbrecher ✦✦"]
  r11["Schädelspalter ✦"] --> r14["Bergbrecher ✦✦"]
  r12["Stammesvater ✦✦"] --> r15["Weltenfresser ✦✦✦"]
  r13["Blutrufer ✦✦"] --> r15["Weltenfresser ✦✦✦"]
  r14["Bergbrecher ✦✦"] --> r15["Weltenfresser ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Troll ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 89 | 20 | 1 | Heilen, Kampfrausch |
| **Kriegstrommler ✦** | Schamane oder Braumeister, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 60 | 15 | 3 | Anfeuern, Vergiften, Kampfrausch |
| **Felshaut ✦** | Rammbock oder Troll, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 82 | 15 | 1 | Abwehren, Wegstoßen, Kampfrausch |
| **Schädelspalter ✦** | Raufbold, Berserker, Speerjäger, Axtwerfer oder Felswerfer, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 67 | 17 | 2 | Wegstoßen, Kraft sammeln, Kampfrausch |
| **Stammesvater ✦✦** | Kriegstrommler ✦ und Felshaut ✦ | 14 Gems | 8 | 121 | 20 | 2 | Anfeuern, Abwehren, Vergiften, Kampfrausch |
| **Blutrufer ✦✦** | Kriegstrommler ✦ und Schädelspalter ✦ | 14 Gems | 8 | 106 | 24 | 2 | Anfeuern, Vergiften, Kraft sammeln, Kampfrausch |
| **Bergbrecher ✦✦** | Felshaut ✦ und Schädelspalter ✦ | 14 Gems | 8 | 127 | 24 | 1 | Abwehren, Wegstoßen, Kraft sammeln, Kampfrausch |
| **Weltenfresser ✦✦✦** | zwei von Stammesvater ✦✦, Blutrufer ✦✦, Bergbrecher ✦✦ | 30 Gems | 12 | 205 | 34 | 2 | Anfeuern, Abwehren, Kraft sammeln, Kampfrausch |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Raufbold | 37 / 45 / 55 | 11 / 13 / 15 | 1 | Kampfrausch |
| Axtwerfer | 24 / 29 / 36 | 11 / 13 / 15 | 3 | Kampfrausch |
| Rammbock | 41 / 50 / 61 | 9 / 10 / 12 | 1 | Wegstoßen, Kampfrausch |
| Schamane | 20 / 24 / 30 | 7 / 8 / 9 | 3 | Vergiften, Kampfrausch |
| Berserker | 36 / 44 / 53 | 16 / 18 / 21 | 1 | Kampfrausch |
| Speerjäger | 28 / 34 / 41 | 10 / 12 / 13 | 2 | Kampfrausch |
| Braumeister | 30 / 37 / 44 | 8 / 9 / 11 | 1 | Heilen, Kampfrausch |
| Felswerfer | 22 / 27 / 33 | 13 / 15 / 17 | 4 | Kampfrausch |
| Troll | 60 / 73 / 89 | 15 / 17 / 20 | 1 | Heilen, Kampfrausch |

## Dunkelelfen

```mermaid
flowchart LR
  g1["Sturmhexe<br>Schleierweberin"] -->|"mit jemand anderem, beide ab ★"| r9["Mondsänger ✦"]
  g2["Kettenwächter<br>Obsidiankoloss"] -->|"mit jemand anderem, beide ab ★"| r10["Schattenpanzer ✦"]
  g3["Klingentänzer<br>Meuchler<br>Messerwerfer<br>Schattenschütze<br>Nachtjägerin"] -->|"mit jemand anderem, beide ab ★"| r11["Klingensturm ✦"]
  r9["Mondsänger ✦"] --> r12["Nachtrichter ✦✦"]
  r10["Schattenpanzer ✦"] --> r12["Nachtrichter ✦✦"]
  r9["Mondsänger ✦"] --> r13["Sternenfürst ✦✦"]
  r11["Klingensturm ✦"] --> r13["Sternenfürst ✦✦"]
  r10["Schattenpanzer ✦"] --> r14["Dornenfürst ✦✦"]
  r11["Klingensturm ✦"] --> r14["Dornenfürst ✦✦"]
  r12["Nachtrichter ✦✦"] --> r15["Finsternis ✦✦✦"]
  r13["Sternenfürst ✦✦"] --> r15["Finsternis ✦✦✦"]
  r14["Dornenfürst ✦✦"] --> r15["Finsternis ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Obsidiankoloss ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 65 | 17 | 1 | Heranziehen |
| **Mondsänger ✦** | Sturmhexe oder Schleierweberin, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 49 | 14 | 3 | Anfeuern, Wegstoßen |
| **Schattenpanzer ✦** | Kettenwächter oder Obsidiankoloss, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 67 | 14 | 1 | Abwehren, Heranziehen |
| **Klingensturm ✦** | Klingentänzer, Meuchler, Messerwerfer, Schattenschütze oder Nachtjägerin, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 55 | 16 | 2 | Heranziehen, Kraft sammeln |
| **Nachtrichter ✦✦** | Mondsänger ✦ und Schattenpanzer ✦ | 14 Gems | 8 | 99 | 19 | 2 | Anfeuern, Abwehren, Wegstoßen |
| **Sternenfürst ✦✦** | Mondsänger ✦ und Klingensturm ✦ | 14 Gems | 8 | 86 | 22 | 2 | Anfeuern, Wegstoßen, Kraft sammeln |
| **Dornenfürst ✦✦** | Schattenpanzer ✦ und Klingensturm ✦ | 14 Gems | 8 | 104 | 22 | 1 | Abwehren, Heranziehen, Kraft sammeln |
| **Finsternis ✦✦✦** | zwei von Nachtrichter ✦✦, Sternenfürst ✦✦, Dornenfürst ✦✦ | 30 Gems | 12 | 167 | 31 | 2 | Anfeuern, Abwehren, Kraft sammeln |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Klingentänzer | 27 / 33 / 40 | 11 / 13 / 15 | 1 | – |
| Schattenschütze | 19 / 23 / 28 | 10 / 12 / 13 | 4 | – |
| Kettenwächter | 31 / 38 / 46 | 9 / 10 / 12 | 1 | Heranziehen |
| Sturmhexe | 22 / 27 / 33 | 10 / 12 / 13 | 3 | Wegstoßen |
| Meuchler | 34 / 41 / 50 | 16 / 18 / 21 | 1 | – |
| Messerwerfer | 25 / 31 / 37 | 11 / 13 / 15 | 2 | – |
| Schleierweberin | 21 / 26 / 31 | 8 / 9 / 11 | 3 | Sperren |
| Nachtjägerin | 15 / 18 / 22 | 12 / 14 / 16 | 5 | – |
| Obsidiankoloss | 44 / 54 / 65 | 13 / 15 / 17 | 1 | Heranziehen |

## Dämonen

```mermaid
flowchart LR
  g1["Peiniger<br>Blutpriester"] -->|"mit jemand anderem, beide ab ★"| r9["Einflüsterer ✦"]
  g2["Hornträger<br>Behemoth"] -->|"mit jemand anderem, beide ab ★"| r10["Höllentor ✦"]
  g3["Kobold<br>Höllenfürst<br>Geißler<br>Feuerspucker<br>Hexenmeister"] -->|"mit jemand anderem, beide ab ★"| r11["Seelenreißer ✦"]
  r9["Einflüsterer ✦"] --> r12["Erzdämon ✦✦"]
  r10["Höllentor ✦"] --> r12["Erzdämon ✦✦"]
  r9["Einflüsterer ✦"] --> r13["Aschenfürst ✦✦"]
  r11["Seelenreißer ✦"] --> r13["Aschenfürst ✦✦"]
  r10["Höllentor ✦"] --> r14["Verschlinger ✦✦"]
  r11["Seelenreißer ✦"] --> r14["Verschlinger ✦✦"]
  r12["Erzdämon ✦✦"] --> r15["Weltenbrand ✦✦✦"]
  r13["Aschenfürst ✦✦"] --> r15["Weltenbrand ✦✦✦"]
  r14["Verschlinger ✦✦"] --> r15["Weltenbrand ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Behemoth ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 87 | 20 | 1 | Beschuss, Feuerfest |
| **Einflüsterer ✦** | Peiniger oder Blutpriester, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 55 | 14 | 3 | Anfeuern, Heranziehen, Feuerfest |
| **Höllentor ✦** | Hornträger oder Behemoth, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 74 | 14 | 1 | Abwehren, Wegstoßen, Feuerfest |
| **Seelenreißer ✦** | Kobold, Höllenfürst, Geißler, Feuerspucker oder Hexenmeister, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 61 | 16 | 2 | Wegstoßen, Kraft sammeln, Feuerfest |
| **Erzdämon ✦✦** | Einflüsterer ✦ und Höllentor ✦ | 14 Gems | 8 | 110 | 19 | 2 | Anfeuern, Abwehren, Heranziehen, Feuerfest |
| **Aschenfürst ✦✦** | Einflüsterer ✦ und Seelenreißer ✦ | 14 Gems | 8 | 96 | 22 | 2 | Anfeuern, Heranziehen, Kraft sammeln, Feuerfest |
| **Verschlinger ✦✦** | Höllentor ✦ und Seelenreißer ✦ | 14 Gems | 8 | 116 | 22 | 1 | Abwehren, Wegstoßen, Kraft sammeln, Feuerfest |
| **Weltenbrand ✦✦✦** | zwei von Erzdämon ✦✦, Aschenfürst ✦✦, Verschlinger ✦✦ | 30 Gems | 12 | 186 | 32 | 2 | Anfeuern, Abwehren, Kraft sammeln, Feuerfest |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Kobold | 31 / 38 / 46 | 11 / 13 / 15 | 1 | Feuerfest |
| Feuerspucker | 22 / 27 / 33 | 9 / 10 / 12 | 3 | Beschuss, Feuerfest |
| Hornträger | 42 / 51 / 62 | 9 / 10 / 12 | 1 | Wegstoßen, Feuerfest |
| Peiniger | 23 / 28 / 34 | 8 / 9 / 11 | 3 | Heranziehen, Feuerfest |
| Höllenfürst | 35 / 43 / 52 | 14 / 16 / 18 | 1 | Feuerläufer |
| Geißler | 28 / 34 / 41 | 9 / 10 / 12 | 2 | Feuerfest |
| Blutpriester | 26 / 32 / 38 | 8 / 9 / 11 | 2 | Heilen, Feuerfest |
| Hexenmeister | 19 / 23 / 28 | 11 / 13 / 15 | 5 | Feuerfest |
| Behemoth | 59 / 72 / 87 | 15 / 17 / 20 | 1 | Beschuss, Feuerfest |

## Zwerge

```mermaid
flowchart LR
  g1["Runenschmied<br>Hakenwerfer"] -->|"mit jemand anderem, beide ab ★"| r9["Hornbläser ✦"]
  g2["Schildträger<br>Steingolem"] -->|"mit jemand anderem, beide ab ★"| r10["Runenpanzer ✦"]
  g3["Axtkämpfer<br>Bombenwerfer<br>Hammerwerfer<br>Bolzenschütze<br>Kanonier"] -->|"mit jemand anderem, beide ab ★"| r11["Dampfhammer ✦"]
  r9["Hornbläser ✦"] --> r12["Thronwächter ✦✦"]
  r10["Runenpanzer ✦"] --> r12["Thronwächter ✦✦"]
  r9["Hornbläser ✦"] --> r13["Schmiedekönig ✦✦"]
  r11["Dampfhammer ✦"] --> r13["Schmiedekönig ✦✦"]
  r10["Runenpanzer ✦"] --> r14["Sturmamboss ✦✦"]
  r11["Dampfhammer ✦"] --> r14["Sturmamboss ✦✦"]
  r12["Thronwächter ✦✦"] --> r15["Urberg ✦✦✦"]
  r13["Schmiedekönig ✦✦"] --> r15["Urberg ✦✦✦"]
  r14["Sturmamboss ✦✦"] --> r15["Urberg ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Steingolem ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 90 | 16 | 1 | Schützen |
| **Hornbläser ✦** | Runenschmied oder Hakenwerfer, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 60 | 12 | 3 | Anfeuern, Schützen |
| **Runenpanzer ✦** | Schildträger oder Steingolem, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 82 | 12 | 1 | Abwehren, Wall errichten |
| **Dampfhammer ✦** | Axtkämpfer, Bombenwerfer, Hammerwerfer, Bolzenschütze oder Kanonier, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 67 | 14 | 2 | Wall errichten, Kraft sammeln |
| **Thronwächter ✦✦** | Hornbläser ✦ und Runenpanzer ✦ | 14 Gems | 8 | 121 | 17 | 2 | Anfeuern, Abwehren, Schützen |
| **Schmiedekönig ✦✦** | Hornbläser ✦ und Dampfhammer ✦ | 14 Gems | 8 | 106 | 20 | 2 | Anfeuern, Schützen, Kraft sammeln |
| **Sturmamboss ✦✦** | Runenpanzer ✦ und Dampfhammer ✦ | 14 Gems | 8 | 127 | 20 | 1 | Abwehren, Wall errichten, Kraft sammeln |
| **Urberg ✦✦✦** | zwei von Thronwächter ✦✦, Schmiedekönig ✦✦, Sturmamboss ✦✦ | 30 Gems | 12 | 205 | 28 | 2 | Anfeuern, Abwehren, Kraft sammeln |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Axtkämpfer | 37 / 45 / 55 | 11 / 13 / 15 | 1 | – |
| Bolzenschütze | 24 / 29 / 36 | 9 / 10 / 12 | 4 | – |
| Schildträger | 41 / 50 / 61 | 9 / 10 / 12 | 1 | Wall errichten |
| Runenschmied | 27 / 33 / 40 | 7 / 8 / 9 | 2 | Schützen |
| Bombenwerfer | 28 / 34 / 41 | 9 / 10 / 12 | 1 | Beschuss |
| Hammerwerfer | 29 / 35 / 43 | 10 / 12 / 13 | 2 | Betäuben |
| Hakenwerfer | 34 / 41 / 50 | 9 / 10 / 12 | 1 | Heranziehen |
| Kanonier | 23 / 28 / 34 | 12 / 14 / 16 | 5 | – |
| Steingolem | 61 / 74 / 90 | 12 / 14 / 16 | 1 | – |

## Nekromanten

```mermaid
flowchart LR
  g1["Totenrufer<br>Seuchenträger"] -->|"mit jemand anderem, beide ab ★"| r9["Totenglöckner ✦"]
  g2["Grabwächter<br>Knochenriese"] -->|"mit jemand anderem, beide ab ★"| r10["Wandelndes Grabmal ✦"]
  g3["Skelettkrieger<br>Schnitter<br>Vampir<br>Knochenschütze<br>Lich"] -->|"mit jemand anderem, beide ab ★"| r11["Seelensense ✦"]
  r9["Totenglöckner ✦"] --> r12["Gruftkönig ✦✦"]
  r10["Wandelndes Grabmal ✦"] --> r12["Gruftkönig ✦✦"]
  r9["Totenglöckner ✦"] --> r13["Geisterherzog ✦✦"]
  r11["Seelensense ✦"] --> r13["Geisterherzog ✦✦"]
  r10["Wandelndes Grabmal ✦"] --> r14["Knochenmühle ✦✦"]
  r11["Seelensense ✦"] --> r14["Knochenmühle ✦✦"]
  r12["Gruftkönig ✦✦"] --> r15["Ewige Nacht ✦✦✦"]
  r13["Geisterherzog ✦✦"] --> r15["Ewige Nacht ✦✦✦"]
  r14["Knochenmühle ✦✦"] --> r15["Ewige Nacht ✦✦✦"]
```

### Was aus zweien wird

| Wird zu | Aus | Preis | Ab Kampf | Leben | Angriff | Reichweite | Kann |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Knochenriese ★★** | zwei beliebige ab ★ | 3 Gems | 8, nach 14 Siegen | 78 | 18 | 1 | Vergiften |
| **Totenglöckner ✦** | Totenrufer oder Seuchenträger, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 56 | 13 | 3 | Anfeuern, Vergiften |
| **Wandelndes Grabmal ✦** | Grabwächter oder Knochenriese, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 76 | 13 | 1 | Abwehren, Wegstoßen |
| **Seelensense ✦** | Skelettkrieger, Schnitter, Vampir, Knochenschütze oder Lich, mit jemand anderem, beide ab ★ | 6 Gems | 5 | 62 | 15 | 2 | Wegstoßen, Kraft sammeln |
| **Gruftkönig ✦✦** | Totenglöckner ✦ und Wandelndes Grabmal ✦ | 14 Gems | 8 | 112 | 18 | 2 | Anfeuern, Abwehren, Vergiften |
| **Geisterherzog ✦✦** | Totenglöckner ✦ und Seelensense ✦ | 14 Gems | 8 | 98 | 21 | 2 | Anfeuern, Vergiften, Kraft sammeln |
| **Knochenmühle ✦✦** | Wandelndes Grabmal ✦ und Seelensense ✦ | 14 Gems | 8 | 118 | 21 | 1 | Abwehren, Wegstoßen, Kraft sammeln |
| **Ewige Nacht ✦✦✦** | zwei von Gruftkönig ✦✦, Geisterherzog ✦✦, Knochenmühle ✦✦ | 30 Gems | 12 | 190 | 31 | 2 | Anfeuern, Abwehren, Kraft sammeln |

### Kämpfer zum Anwerben

Werte mit dem jeweils ersten Talent der Auswahl, ohne Stufen und Ausrüstung.

| Kämpfer | Leben ☆ / ★ / ★★ | Angriff ☆ / ★ / ★★ | Reichweite | Kann |
| --- | --- | --- | --- | --- |
| Skelettkrieger | 30 / 37 / 44 | 10 / 12 / 13 | 1 | – |
| Knochenschütze | 20 / 24 / 30 | 9 / 10 / 12 | 4 | – |
| Grabwächter | 35 / 43 / 52 | 9 / 10 / 12 | 1 | Wegstoßen |
| Totenrufer | 23 / 28 / 34 | 9 / 10 / 12 | 3 | Beschwören |
| Schnitter | 37 / 45 / 55 | 15 / 17 / 20 | 1 | – |
| Vampir | 25 / 31 / 37 | 12 / 14 / 16 | 1 | Blutdurst |
| Seuchenträger | 25 / 31 / 37 | 8 / 9 / 11 | 2 | Beschuss |
| Lich | 18 / 22 / 27 | 11 / 13 / 15 | 5 | – |
| Knochenriese | 53 / 65 / 78 | 14 / 16 / 18 | 1 | – |
