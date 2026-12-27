// What the army has done in all its battles, with the titles it has earned.
import type { LadderState } from "../../core/ladder.ts";
import { titlesOf } from "../../core/ladderTally.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { el } from "../el.ts";

/** Nothing before the first battle. */
export function tallySection(
  { texts }: StoryPack,
  def: LadderDef,
  { tally }: Pick<LadderState, "tally">,
): HTMLElement[] {
  if (!tally) return [];
  const { battles, rounds, lost, chasm, ground, warded, leaders, blast, blow } = tally;
  const facts = [
    t("tally.battles", { battles, rounds }),
    t("tally.lost", { lost }),
    ...(chasm > 0 ? [t("tally.chasm", { chasm })] : []),
    ...(ground > 0 ? [t("tally.ground", { ground })] : []),
    ...(warded > 0 ? [t("tally.warded", { warded })] : []),
    ...(leaders > 0 ? [t("tally.leaders", { leaders })] : []),
    ...(blast > 1 ? [t("tally.blast", { blast })] : []),
    ...(blow > 0 ? [t("tally.blow", { blow })] : []),
  ];
  return [
    el(
      "section",
      { class: "tally" },
      el("h2", {}, t("tally.title")),
      ...titlesOf(def, tally).map(({ id }) => el("p", {}, el("strong", {}, storyText(texts, `title.${id}`)))),
      el("ul", {}, ...facts.map((text) => el("li", {}, text))),
    ),
  ];
}
