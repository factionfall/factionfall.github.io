// What somebody says in the middle of a battle: one line over the board that holds nobody up and goes away by itself.
import type { BattleState } from "../../core/battle/state.ts";
import { remarkIn } from "../../core/campaignBattle.ts";
import type { BattleEvent } from "../../core/commands.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignDef, ChapterDef } from "../../story/campaign.ts";
import type { StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import type { UnitPicture } from "../world/worldInfo.ts";

/** Long enough to read two sentences twice. */
const STAYS = 12_000;

export type Remarks = {
  readonly element: HTMLElement;
  /** What the player sees happen just now. */
  readonly tell: (events: readonly BattleEvent[], battle: BattleState) => void;
};

export function remarkBox(
  story: StoryPack,
  def: CampaignDef,
  chapter: ChapterDef,
  picture: UnitPicture,
  battleOf: Omit<Parameters<typeof remarkIn>[2], "battle">,
): Remarks {
  const said = new Set<number>();
  const text = el("p", { attrs: { "aria-live": "polite" } });
  const element = el("section", { class: "guide remark" });
  element.hidden = true;
  let timer = 0;
  const hide = () => {
    clearTimeout(timer);
    element.hidden = true;
  };
  const close = button("✕", hide, "quiet");
  close.setAttribute("aria-label", t("campaign.close"));
  return {
    element,
    tell(events, battle) {
      for (const event of events) {
        if (event.type === "battleEnded") hide();
        if (event.type !== "roundStarted") continue;
        const index = remarkIn(chapter, event.round, { ...battleOf, battle });
        // A round that was taken back comes again
        if (index === null || said.has(index)) continue;
        const person = def.people.find((one) => one.id === chapter.remarks?.[index]?.who);
        if (!person) continue;
        said.add(index);
        const face = picture(person.unit, person.faction);
        const name = el("strong", {}, `${storyText(story.texts, `person.${person.id}`)}: `);
        text.replaceChildren(name, storyText(story.texts, `remark.${chapter.id}.${index + 1}`));
        element.replaceChildren(...(face ? [face] : []), text, close);
        element.hidden = false;
        clearTimeout(timer);
        timer = setTimeout(hide, STAYS);
      }
    },
  };
}
