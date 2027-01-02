# The Arena: Who becomes whom

[auf Deutsch](arena-units.de.md)

All fighters of the game, how they rise and what two of them become together. This page is made from the data of the game (`npm run unit-pages`).

[Humans](#humans) · [Orcs](#orcs) · [Dark elves](#dark-elves) · [Demons](#demons) · [Dwarves](#dwarves) · [Necromancers](#necromancers)

## How it works

- **Rising:** with experience and gems each recruited fighter rises twice, to ★ and to ★★. Each time you choose one talent.
- **Merging:** two *different* fighters become one. For the first step both need at least ★. What they have learned from talents and experience begins anew, the higher level stays.
- **Tiers:** ✦ master, ✦✦ legend, ✦✦✦ titan. It works the same way in every faction.
- The whole way to a titan takes 8 fighters, and 82 gems for merging alone.

## Humans

```mermaid
flowchart LR
  g1["Priest of light<br>Grenadier"] -->|"with anybody else, both from ★ on"| r9["Banneret ✦"]
  g2["Shield guard<br>Iron giant"] -->|"with anybody else, both from ★ on"| r10["Castellan ✦"]
  g3["Swordsman<br>Knight<br>Lancer<br>Crossbowman<br>Archmage"] -->|"with anybody else, both from ★ on"| r11["Dragon slayer ✦"]
  r9["Banneret ✦"] --> r12["Grand master ✦✦"]
  r10["Castellan ✦"] --> r12["Grand master ✦✦"]
  r9["Banneret ✦"] --> r13["Field marshal ✦✦"]
  r11["Dragon slayer ✦"] --> r13["Field marshal ✦✦"]
  r10["Castellan ✦"] --> r14["Lion knight ✦✦"]
  r11["Dragon slayer ✦"] --> r14["Lion knight ✦✦"]
  r12["Grand master ✦✦"] --> r15["Sun emperor ✦✦✦"]
  r13["Field marshal ✦✦"] --> r15["Sun emperor ✦✦✦"]
  r14["Lion knight ✦✦"] --> r15["Sun emperor ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Iron giant ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 75 | 17 | 1 | Push |
| **Banneret ✦** | Priest of light or Grenadier, with anybody else, both from ★ on | 6 Gems | 5 | 56 | 13 | 3 | Rouse, Heal |
| **Castellan ✦** | Shield guard or Iron giant, with anybody else, both from ★ on | 6 Gems | 5 | 76 | 13 | 1 | Ward off, Push |
| **Dragon slayer ✦** | Swordsman, Knight, Lancer, Crossbowman, or Archmage, with anybody else, both from ★ on | 6 Gems | 5 | 62 | 15 | 2 | Push, Gather force |
| **Grand master ✦✦** | Banneret ✦ and Castellan ✦ | 14 Gems | 8 | 112 | 18 | 2 | Rouse, Ward off, Heal |
| **Field marshal ✦✦** | Banneret ✦ and Dragon slayer ✦ | 14 Gems | 8 | 98 | 21 | 2 | Rouse, Heal, Gather force |
| **Lion knight ✦✦** | Castellan ✦ and Dragon slayer ✦ | 14 Gems | 8 | 118 | 21 | 1 | Ward off, Push, Gather force |
| **Sun emperor ✦✦✦** | two of Grand master ✦✦, Field marshal ✦✦, Lion knight ✦✦ | 30 Gems | 12 | 190 | 30 | 2 | Rouse, Ward off, Gather force |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Swordsman | 28 / 34 / 41 | 10 / 12 / 13 | 1 | – |
| Crossbowman | 20 / 24 / 30 | 9 / 10 / 12 | 4 | – |
| Shield guard | 35 / 43 / 52 | 8 / 9 / 11 | 1 | Push |
| Priest of light | 20 / 24 / 30 | 6 / 7 / 8 | 2 | Heal |
| Knight | 35 / 43 / 52 | 12 / 14 / 16 | 1 | – |
| Lancer | 25 / 31 / 37 | 9 / 10 / 12 | 2 | – |
| Grenadier | 24 / 29 / 36 | 8 / 9 / 11 | 2 | Blast |
| Archmage | 17 / 21 / 25 | 11 / 13 / 15 | 5 | Weapon of flames |
| Iron giant | 51 / 62 / 75 | 13 / 15 / 17 | 1 | – |

## Orcs

```mermaid
flowchart LR
  g1["Shaman<br>Brewmaster"] -->|"with anybody else, both from ★ on"| r9["War drummer ✦"]
  g2["Battering ram<br>Troll"] -->|"with anybody else, both from ★ on"| r10["Stonehide ✦"]
  g3["Brawler<br>Berserker<br>Spear hunter<br>Axe thrower<br>Rock hurler"] -->|"with anybody else, both from ★ on"| r11["Skull splitter ✦"]
  r9["War drummer ✦"] --> r12["Father of the clan ✦✦"]
  r10["Stonehide ✦"] --> r12["Father of the clan ✦✦"]
  r9["War drummer ✦"] --> r13["Blood caller ✦✦"]
  r11["Skull splitter ✦"] --> r13["Blood caller ✦✦"]
  r10["Stonehide ✦"] --> r14["Mountain breaker ✦✦"]
  r11["Skull splitter ✦"] --> r14["Mountain breaker ✦✦"]
  r12["Father of the clan ✦✦"] --> r15["World eater ✦✦✦"]
  r13["Blood caller ✦✦"] --> r15["World eater ✦✦✦"]
  r14["Mountain breaker ✦✦"] --> r15["World eater ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Troll ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 89 | 20 | 1 | Heal, Battle rage |
| **War drummer ✦** | Shaman or Brewmaster, with anybody else, both from ★ on | 6 Gems | 5 | 60 | 15 | 3 | Rouse, Poison, Battle rage |
| **Stonehide ✦** | Battering ram or Troll, with anybody else, both from ★ on | 6 Gems | 5 | 82 | 15 | 1 | Ward off, Push, Battle rage |
| **Skull splitter ✦** | Brawler, Berserker, Spear hunter, Axe thrower, or Rock hurler, with anybody else, both from ★ on | 6 Gems | 5 | 67 | 17 | 2 | Push, Gather force, Battle rage |
| **Father of the clan ✦✦** | War drummer ✦ and Stonehide ✦ | 14 Gems | 8 | 121 | 20 | 2 | Rouse, Ward off, Poison, Battle rage |
| **Blood caller ✦✦** | War drummer ✦ and Skull splitter ✦ | 14 Gems | 8 | 106 | 24 | 2 | Rouse, Poison, Gather force, Battle rage |
| **Mountain breaker ✦✦** | Stonehide ✦ and Skull splitter ✦ | 14 Gems | 8 | 127 | 24 | 1 | Ward off, Push, Gather force, Battle rage |
| **World eater ✦✦✦** | two of Father of the clan ✦✦, Blood caller ✦✦, Mountain breaker ✦✦ | 30 Gems | 12 | 205 | 34 | 2 | Rouse, Ward off, Gather force, Battle rage |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Brawler | 37 / 45 / 55 | 11 / 13 / 15 | 1 | Battle rage |
| Axe thrower | 24 / 29 / 36 | 11 / 13 / 15 | 3 | Battle rage |
| Battering ram | 41 / 50 / 61 | 9 / 10 / 12 | 1 | Push, Battle rage |
| Shaman | 20 / 24 / 30 | 7 / 8 / 9 | 3 | Poison, Battle rage |
| Berserker | 36 / 44 / 53 | 16 / 18 / 21 | 1 | Battle rage |
| Spear hunter | 28 / 34 / 41 | 10 / 12 / 13 | 2 | Battle rage |
| Brewmaster | 30 / 37 / 44 | 8 / 9 / 11 | 1 | Heal, Battle rage |
| Rock hurler | 22 / 27 / 33 | 13 / 15 / 17 | 4 | Battle rage |
| Troll | 60 / 73 / 89 | 15 / 17 / 20 | 1 | Heal, Battle rage |

## Dark elves

```mermaid
flowchart LR
  g1["Storm witch<br>Veil weaver"] -->|"with anybody else, both from ★ on"| r9["Moon singer ✦"]
  g2["Chain warden<br>Obsidian colossus"] -->|"with anybody else, both from ★ on"| r10["Shadow guard ✦"]
  g3["Blade dancer<br>Assassin<br>Knife thrower<br>Shadow archer<br>Night hunter"] -->|"with anybody else, both from ★ on"| r11["Blade storm ✦"]
  r9["Moon singer ✦"] --> r12["Night judge ✦✦"]
  r10["Shadow guard ✦"] --> r12["Night judge ✦✦"]
  r9["Moon singer ✦"] --> r13["Star prince ✦✦"]
  r11["Blade storm ✦"] --> r13["Star prince ✦✦"]
  r10["Shadow guard ✦"] --> r14["Thorn prince ✦✦"]
  r11["Blade storm ✦"] --> r14["Thorn prince ✦✦"]
  r12["Night judge ✦✦"] --> r15["Eclipse ✦✦✦"]
  r13["Star prince ✦✦"] --> r15["Eclipse ✦✦✦"]
  r14["Thorn prince ✦✦"] --> r15["Eclipse ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Obsidian colossus ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 65 | 17 | 1 | Pull |
| **Moon singer ✦** | Storm witch or Veil weaver, with anybody else, both from ★ on | 6 Gems | 5 | 49 | 14 | 3 | Rouse, Push |
| **Shadow guard ✦** | Chain warden or Obsidian colossus, with anybody else, both from ★ on | 6 Gems | 5 | 67 | 14 | 1 | Ward off, Pull |
| **Blade storm ✦** | Blade dancer, Assassin, Knife thrower, Shadow archer, or Night hunter, with anybody else, both from ★ on | 6 Gems | 5 | 55 | 16 | 2 | Pull, Gather force |
| **Night judge ✦✦** | Moon singer ✦ and Shadow guard ✦ | 14 Gems | 8 | 99 | 19 | 2 | Rouse, Ward off, Push |
| **Star prince ✦✦** | Moon singer ✦ and Blade storm ✦ | 14 Gems | 8 | 86 | 22 | 2 | Rouse, Push, Gather force |
| **Thorn prince ✦✦** | Shadow guard ✦ and Blade storm ✦ | 14 Gems | 8 | 104 | 22 | 1 | Ward off, Pull, Gather force |
| **Eclipse ✦✦✦** | two of Night judge ✦✦, Star prince ✦✦, Thorn prince ✦✦ | 30 Gems | 12 | 167 | 31 | 2 | Rouse, Ward off, Gather force |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Blade dancer | 27 / 33 / 40 | 11 / 13 / 15 | 1 | – |
| Shadow archer | 19 / 23 / 28 | 10 / 12 / 13 | 4 | – |
| Chain warden | 31 / 38 / 46 | 9 / 10 / 12 | 1 | Pull |
| Storm witch | 22 / 27 / 33 | 10 / 12 / 13 | 3 | Push |
| Assassin | 34 / 41 / 50 | 16 / 18 / 21 | 1 | – |
| Knife thrower | 25 / 31 / 37 | 11 / 13 / 15 | 2 | – |
| Veil weaver | 21 / 26 / 31 | 8 / 9 / 11 | 3 | Bar the way |
| Night hunter | 15 / 18 / 22 | 12 / 14 / 16 | 5 | – |
| Obsidian colossus | 44 / 54 / 65 | 13 / 15 / 17 | 1 | Pull |

## Demons

```mermaid
flowchart LR
  g1["Tormentor<br>Blood priest"] -->|"with anybody else, both from ★ on"| r9["Whisperer ✦"]
  g2["Hornbearer<br>Behemoth"] -->|"with anybody else, both from ★ on"| r10["Hellgate ✦"]
  g3["Imp<br>Fiend<br>Lasher<br>Fire spitter<br>Warlock"] -->|"with anybody else, both from ★ on"| r11["Soul ripper ✦"]
  r9["Whisperer ✦"] --> r12["Archdemon ✦✦"]
  r10["Hellgate ✦"] --> r12["Archdemon ✦✦"]
  r9["Whisperer ✦"] --> r13["Lord of ashes ✦✦"]
  r11["Soul ripper ✦"] --> r13["Lord of ashes ✦✦"]
  r10["Hellgate ✦"] --> r14["Devourer ✦✦"]
  r11["Soul ripper ✦"] --> r14["Devourer ✦✦"]
  r12["Archdemon ✦✦"] --> r15["World fire ✦✦✦"]
  r13["Lord of ashes ✦✦"] --> r15["World fire ✦✦✦"]
  r14["Devourer ✦✦"] --> r15["World fire ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Behemoth ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 87 | 20 | 1 | Blast, Fireproof |
| **Whisperer ✦** | Tormentor or Blood priest, with anybody else, both from ★ on | 6 Gems | 5 | 55 | 14 | 3 | Rouse, Pull, Fireproof |
| **Hellgate ✦** | Hornbearer or Behemoth, with anybody else, both from ★ on | 6 Gems | 5 | 74 | 14 | 1 | Ward off, Push, Fireproof |
| **Soul ripper ✦** | Imp, Fiend, Lasher, Fire spitter, or Warlock, with anybody else, both from ★ on | 6 Gems | 5 | 61 | 16 | 2 | Push, Gather force, Fireproof |
| **Archdemon ✦✦** | Whisperer ✦ and Hellgate ✦ | 14 Gems | 8 | 110 | 19 | 2 | Rouse, Ward off, Pull, Fireproof |
| **Lord of ashes ✦✦** | Whisperer ✦ and Soul ripper ✦ | 14 Gems | 8 | 96 | 22 | 2 | Rouse, Pull, Gather force, Fireproof |
| **Devourer ✦✦** | Hellgate ✦ and Soul ripper ✦ | 14 Gems | 8 | 116 | 22 | 1 | Ward off, Push, Gather force, Fireproof |
| **World fire ✦✦✦** | two of Archdemon ✦✦, Lord of ashes ✦✦, Devourer ✦✦ | 30 Gems | 12 | 186 | 32 | 2 | Rouse, Ward off, Gather force, Fireproof |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Imp | 31 / 38 / 46 | 11 / 13 / 15 | 1 | Fireproof |
| Fire spitter | 22 / 27 / 33 | 9 / 10 / 12 | 3 | Blast, Fireproof |
| Hornbearer | 42 / 51 / 62 | 9 / 10 / 12 | 1 | Push, Fireproof |
| Tormentor | 23 / 28 / 34 | 8 / 9 / 11 | 3 | Pull, Fireproof |
| Fiend | 35 / 43 / 52 | 14 / 16 / 18 | 1 | Walks through fire |
| Lasher | 28 / 34 / 41 | 9 / 10 / 12 | 2 | Fireproof |
| Blood priest | 26 / 32 / 38 | 8 / 9 / 11 | 2 | Heal, Fireproof |
| Warlock | 19 / 23 / 28 | 11 / 13 / 15 | 5 | Fireproof |
| Behemoth | 59 / 72 / 87 | 15 / 17 / 20 | 1 | Blast, Fireproof |

## Dwarves

```mermaid
flowchart LR
  g1["Runesmith<br>Hook thrower"] -->|"with anybody else, both from ★ on"| r9["Horn blower ✦"]
  g2["Shieldbearer<br>Stone golem"] -->|"with anybody else, both from ★ on"| r10["Rune armour ✦"]
  g3["Axeman<br>Bombardier<br>Hammer thrower<br>Bolt marksman<br>Cannoneer"] -->|"with anybody else, both from ★ on"| r11["Steam hammer ✦"]
  r9["Horn blower ✦"] --> r12["Throne guard ✦✦"]
  r10["Rune armour ✦"] --> r12["Throne guard ✦✦"]
  r9["Horn blower ✦"] --> r13["Forge king ✦✦"]
  r11["Steam hammer ✦"] --> r13["Forge king ✦✦"]
  r10["Rune armour ✦"] --> r14["Storm anvil ✦✦"]
  r11["Steam hammer ✦"] --> r14["Storm anvil ✦✦"]
  r12["Throne guard ✦✦"] --> r15["First mountain ✦✦✦"]
  r13["Forge king ✦✦"] --> r15["First mountain ✦✦✦"]
  r14["Storm anvil ✦✦"] --> r15["First mountain ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Stone golem ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 90 | 16 | 1 | Shield |
| **Horn blower ✦** | Runesmith or Hook thrower, with anybody else, both from ★ on | 6 Gems | 5 | 60 | 12 | 3 | Rouse, Shield |
| **Rune armour ✦** | Shieldbearer or Stone golem, with anybody else, both from ★ on | 6 Gems | 5 | 82 | 12 | 1 | Ward off, Raise a wall |
| **Steam hammer ✦** | Axeman, Bombardier, Hammer thrower, Bolt marksman, or Cannoneer, with anybody else, both from ★ on | 6 Gems | 5 | 67 | 14 | 2 | Raise a wall, Gather force |
| **Throne guard ✦✦** | Horn blower ✦ and Rune armour ✦ | 14 Gems | 8 | 121 | 17 | 2 | Rouse, Ward off, Shield |
| **Forge king ✦✦** | Horn blower ✦ and Steam hammer ✦ | 14 Gems | 8 | 106 | 20 | 2 | Rouse, Shield, Gather force |
| **Storm anvil ✦✦** | Rune armour ✦ and Steam hammer ✦ | 14 Gems | 8 | 127 | 20 | 1 | Ward off, Raise a wall, Gather force |
| **First mountain ✦✦✦** | two of Throne guard ✦✦, Forge king ✦✦, Storm anvil ✦✦ | 30 Gems | 12 | 205 | 28 | 2 | Rouse, Ward off, Gather force |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Axeman | 37 / 45 / 55 | 11 / 13 / 15 | 1 | – |
| Bolt marksman | 24 / 29 / 36 | 9 / 10 / 12 | 4 | – |
| Shieldbearer | 41 / 50 / 61 | 9 / 10 / 12 | 1 | Raise a wall |
| Runesmith | 27 / 33 / 40 | 7 / 8 / 9 | 2 | Shield |
| Bombardier | 28 / 34 / 41 | 9 / 10 / 12 | 1 | Blast |
| Hammer thrower | 29 / 35 / 43 | 10 / 12 / 13 | 2 | Stun |
| Hook thrower | 34 / 41 / 50 | 9 / 10 / 12 | 1 | Pull |
| Cannoneer | 23 / 28 / 34 | 12 / 14 / 16 | 5 | – |
| Stone golem | 61 / 74 / 90 | 12 / 14 / 16 | 1 | – |

## Necromancers

```mermaid
flowchart LR
  g1["Caller of the dead<br>Plague bearer"] -->|"with anybody else, both from ★ on"| r9["Bell ringer ✦"]
  g2["Tomb guard<br>Bone giant"] -->|"with anybody else, both from ★ on"| r10["Walking tomb ✦"]
  g3["Skeleton warrior<br>Reaper<br>Vampire<br>Bone archer<br>Lich"] -->|"with anybody else, both from ★ on"| r11["Soul scythe ✦"]
  r9["Bell ringer ✦"] --> r12["Crypt king ✦✦"]
  r10["Walking tomb ✦"] --> r12["Crypt king ✦✦"]
  r9["Bell ringer ✦"] --> r13["Ghost duke ✦✦"]
  r11["Soul scythe ✦"] --> r13["Ghost duke ✦✦"]
  r10["Walking tomb ✦"] --> r14["Bone mill ✦✦"]
  r11["Soul scythe ✦"] --> r14["Bone mill ✦✦"]
  r12["Crypt king ✦✦"] --> r15["Endless night ✦✦✦"]
  r13["Ghost duke ✦✦"] --> r15["Endless night ✦✦✦"]
  r14["Bone mill ✦✦"] --> r15["Endless night ✦✦✦"]
```

### What two of them become

| Becomes | From | Price | From battle | Health | Attack | Reach | Can |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Bone giant ★★** | any two from ★ on | 3 Gems | 8, after 14 wins | 78 | 18 | 1 | Poison |
| **Bell ringer ✦** | Caller of the dead or Plague bearer, with anybody else, both from ★ on | 6 Gems | 5 | 56 | 13 | 3 | Rouse, Poison |
| **Walking tomb ✦** | Tomb guard or Bone giant, with anybody else, both from ★ on | 6 Gems | 5 | 76 | 13 | 1 | Ward off, Push |
| **Soul scythe ✦** | Skeleton warrior, Reaper, Vampire, Bone archer, or Lich, with anybody else, both from ★ on | 6 Gems | 5 | 62 | 15 | 2 | Push, Gather force |
| **Crypt king ✦✦** | Bell ringer ✦ and Walking tomb ✦ | 14 Gems | 8 | 112 | 18 | 2 | Rouse, Ward off, Poison |
| **Ghost duke ✦✦** | Bell ringer ✦ and Soul scythe ✦ | 14 Gems | 8 | 98 | 21 | 2 | Rouse, Poison, Gather force |
| **Bone mill ✦✦** | Walking tomb ✦ and Soul scythe ✦ | 14 Gems | 8 | 118 | 21 | 1 | Ward off, Push, Gather force |
| **Endless night ✦✦✦** | two of Crypt king ✦✦, Ghost duke ✦✦, Bone mill ✦✦ | 30 Gems | 12 | 190 | 31 | 2 | Rouse, Ward off, Gather force |

### Fighters you can recruit

Values with the first talent of each choice, without levels and equipment.

| Fighter | Health ☆ / ★ / ★★ | Attack ☆ / ★ / ★★ | Reach | Can |
| --- | --- | --- | --- | --- |
| Skeleton warrior | 30 / 37 / 44 | 10 / 12 / 13 | 1 | – |
| Bone archer | 20 / 24 / 30 | 9 / 10 / 12 | 4 | – |
| Tomb guard | 35 / 43 / 52 | 9 / 10 / 12 | 1 | Push |
| Caller of the dead | 23 / 28 / 34 | 9 / 10 / 12 | 3 | Summon |
| Reaper | 37 / 45 / 55 | 15 / 17 / 20 | 1 | – |
| Vampire | 25 / 31 / 37 | 12 / 14 / 16 | 1 | Drains life |
| Plague bearer | 25 / 31 / 37 | 8 / 9 / 11 | 2 | Blast |
| Lich | 18 / 22 / 27 | 11 / 13 / 15 | 5 | – |
| Bone giant | 53 / 65 / 78 | 14 / 16 / 18 | 1 | – |
