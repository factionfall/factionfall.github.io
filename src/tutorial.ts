// The battle that explains the game, for whoever wants it. Belongs to the entry point, like puzzles.ts.
import type { BattleFrame, OpenBattle } from "./battle.ts";
import { battleGame } from "./core/battle/fromStory.ts";
import { storyText, t } from "./i18n/i18n.ts";
import type { Models } from "./models.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { playBattle } from "./singleBattle.ts";
import type { BattleDef, StoryPack } from "./story/types.ts";
import { createGuide } from "./ui/battle/guide.ts";
import { el } from "./ui/el.ts";
import { storyHash } from "./ui/route.ts";

/** Also here, because a browser may forbid storage. */
let known = false;

/** Has begun it once, or did not want it. */
export const knowsTutorial = (): boolean => known || readSetting("tutorial") !== null;

export function skipTutorial(): void {
  known = true;
  writeSetting("tutorial", "1");
}

export function openTutorial(
  story: StoryPack,
  def: BattleDef,
  {
    onAgain,
    ...frame
  }: Pick<BattleFrame, "onError"> & { readonly models: Models | null; readonly onAgain: () => void },
): OpenBattle {
  // Whoever leaves it halfway has had enough
  skipTutorial();
  const { attacker, defender } = def;
  // Always the same luck: a first battle should not go wrong by accident
  const state = battleGame(story, def, {
    controllers: { [attacker.faction]: "human", [defender.faction]: "ai" },
    ...{ difficulty: "easy", seed: 1 },
  });
  const leave = storyHash(story.id);
  let won = false;
  return playBattle(
    story,
    state,
    {
      ...frame,
      guide: createGuide(story, def, leave),
      place: def.map,
      title: storyText(story.texts, `battle.${def.id}`),
      back: el("a", { class: "button", attrs: { href: leave } }, t("guide.leave")),
      ...{ done: t("guide.done"), lost: t("battle.again") },
      onDone: () => {
        if (won) location.hash = leave;
        else onAgain();
      },
    },
    ({ winner }) => {
      won = winner === "attacker";
    },
  );
}
