# Contributing

Thank you for wanting to help. German is welcome too: write in the language you like, only code, comments and commits are in English.

## Without writing code

- **Something is broken?** [Report it](https://github.com/herotactics/herotactics.github.io/issues/new?template=bug.yml). For a battle that went wrong, attach its file: it replays the battle move by move. You find it at the end of the battle.
- **An idea, or something that is no fun?** [Tell us](https://github.com/herotactics/herotactics.github.io/issues/new?template=idea.yml). "Too hard from battle 7 on" helps as much as a new rule.
- **A puzzle?** Build it in the game, solve it once yourself, and [send the link](https://github.com/herotactics/herotactics.github.io/issues/new?template=puzzle.yml).
- **A text that sounds odd**, in German or English: the same form as for something broken.

## Set up

You need [Node.js](https://nodejs.org/) 24 or newer. [Go](https://go.dev/) only for the server of games over the network.

```sh
git clone https://github.com/herotactics/herotactics.github.io.git
cd herotactics.github.io
npm ci --ignore-scripts
npm run dev      # the game, renewed with every change
npm run check    # types, lint, stories, tests, build, size: the same as on GitHub
```

## Where things are

| Folder | What | Good to know |
|---|---|---|
| `stories/arena/` | The Arena as data: fighters, boards, plans, laws, practice, puzzles, texts | No functions, only data. Most ideas fit in here |
| `src/core/` | Rules | No browser, no clock, no chance except through `rng.ts`. Whole numbers only |
| `src/ai/` | The opponents | They see only what a player in their place would see |
| `src/view3d/`, `src/view/` | The battlefield | Shows what happened and changes nothing |
| `src/ui/`, `src/i18n/` | Menus and their texts | Every text in German and English |
| `test/` | Tests, with a small story of their own (`mini`) | `node --test test/core/hex.test.ts` runs one file |

The engine knows no story: nothing from the Arena is named in `src/`. A new effect becomes a general block there, and the story uses it.
[AGENTS.md](AGENTS.md) has all rules in short, [ARCHITECTURE.md](docs/ARCHITECTURE.md) the reasons.

## Good first steps

- **A practice battle:** a small map and a line-up in `stories/arena/lessons.ts`, its texts in `texts/de.ts` and `texts/en.ts`, its light in `look/moods.ts`.
  `npm run lessons -- --only <id>` lets the AI play it.
- **A puzzle:** `stories/arena/puzzles.ts`. `npm run puzzles -- --only <id>` counts the ways to solve it.
- **A plan for the enemy or a law:** in the story as well. `npm run ladder -- --help` explains how to measure whether it is fair.

Take an existing entry as a pattern. `npm run stories` tells you what is missing.

## Before you open a pull request

1. Ask first in an issue if it is more than a small fix. A rule that does not fit the game would be a pity for your time.
2. One topic per pull request, and `npm run check` passes.
3. A new rule comes with a test. A new board, plan or fighter comes with what you measured.
4. If the look changed, add a picture.
5. Ids of fighters, boards and so on stay as they are once they are published: saved games refer to them.

Not accepted: tracking, ads, requests to other servers while playing, and material from other games. New libraries only after talking about it.

## Licenses

By contributing you agree that your code is published under [Apache-2.0](LICENSE), and your images, sounds and texts under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Material by others needs a free license and a line in [docs/ASSETS.md](docs/ASSETS.md) with its source.
