// A conversation before or after a battle, or at the fire: one line at a time, one tap for each. "Skip" is always there, but not for
// something that has to be chosen.
import type { Talk } from "../../core/campaign.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { CampaignDef } from "../../story/campaign.ts";
import type { StoryPack } from "../../story/types.ts";
import { button } from "../button.ts";
import { el } from "../el.ts";
import type { UnitPicture } from "../world/worldInfo.ts";

/** `onDone`: with what was chosen, if there was a choice. */
export function talkScreen(
  story: StoryPack,
  def: CampaignDef,
  { id, lines, choice, closed }: Talk,
  picture: UnitPicture,
  onDone: (chosen?: string) => void,
): HTMLElement {
  const text = (key: string) => storyText(story.texts, key);
  let position = 0;
  const speech = el("section", { class: "talk", attrs: { "aria-live": "polite" } });
  const next = button(t("campaign.next"), () => show(position + 1), "primary");
  const skip = button(t("campaign.skip"), () => show(lines.length), "quiet");
  const buttons = el("div", { class: "talk-buttons" }, skip, next);
  const element = el("div", { class: "talk-screen" }, speech, buttons);

  const show = (to: number) => {
    position = to;
    const line = lines[position];
    if (line) {
      const person = def.people.find((one) => one.id === line.who);
      const colour = person && story.look.theme.factions[person.faction]?.colour;
      const face = person && picture(person.unit, person.faction);
      // Those who belong together stand on one side
      const side = person && def.company.includes(person.id) ? "" : " other";
      speech.className = `talk${person ? side : " told"}`;
      if (colour) speech.style.setProperty("--faction", colour);
      speech.replaceChildren(
        ...(face ? [face] : []),
        el(
          "p",
          {},
          ...(person ? [el("strong", {}, text(`person.${person.id}`))] : []),
          text(`line.${id}.${line.text}`),
        ),
      );
      return;
    }
    if (!choice) return onDone();
    speech.className = "talk told";
    const key = (option: string) => `choice.${choice.id}.${option}`;
    const options = choice.options.map((option) => {
      const take = button(text(key(option)), () => onDone(option), "primary");
      take.disabled = closed.includes(option);
      return take;
    });
    // What could have been, and what it would have needed
    const why = closed.map((option) => el("p", { class: "muted closed" }, text(`${key(option)}.closed`)));
    speech.replaceChildren(el("div", {}, el("p", {}, text(`choice.${choice.id}`)), ...why));
    buttons.replaceChildren(...options);
    options.find(({ disabled }) => !disabled)?.focus();
  };
  // Anywhere, not only on the button. Once the choice is there, only that counts
  element.addEventListener("click", ({ target }) => {
    if (position < lines.length && !(target instanceof Element && target.closest("button")))
      show(position + 1);
  });
  show(0);
  return element;
}
