// Before a game over the network: whoever begins it sets the terms, and both bring an army of their own.
import type { FreeChoice } from "../../core/ladderFree.ts";
import { ordersOf } from "../../core/ladderOrders.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import type { LadderDef, StoryPack } from "../../story/types.ts";
import { choiceCards } from "../choiceCards.ts";
import { el } from "../el.ts";
import { armyBuilder } from "../ladder/freeArmy.ts";
import { factionCards, lawCards, placeCards, sizeCards } from "../ladder/freeCards.ts";
import { orderCards, orderLine } from "../ladder/orderCards.ts";
import { lawText, placeInfo } from "../ladder/placeInfo.ts";
import type { UnitPicture } from "../world/worldInfo.ts";

/** Of whoever has begun the game. */
export type Host = { readonly name: string; readonly faction: string; readonly order?: string | undefined };

/** `choice.other` and `choice.opponent` mean nothing here. */
export function versusSetup(
  story: StoryPack,
  def: LadderDef,
  {
    choice,
    name,
    host,
    back,
    problem,
  }: {
    readonly choice: FreeChoice;
    readonly name: string;
    /** Null: the player begins a game and sets the terms. */
    readonly host: Host | null;
    readonly back: string;
    /** Why it did not work the last time. */
    readonly problem: string | null;
  },
  picture: UnitPicture,
  on: {
    /** Draws it anew, because one answer changes the others. */
    readonly onChange: (choice: FreeChoice) => void;
    readonly onName: (name: string) => void;
    readonly onStart: () => void;
  },
): HTMLElement {
  const { onChange } = on;
  const { own, army = [] } = choice;
  const custom = choice.size === def.custom?.id;
  const input: HTMLInputElement = el("input", {
    class: "text-field",
    attrs: { name: "name", maxlength: 24, value: name, autocomplete: "nickname", required: true },
    on: { input: () => on.onName(input.value) },
  });
  return el(
    "form",
    {
      class: "setup-screen",
      on: {
        submit(event) {
          event.preventDefault();
          on.onStart();
        },
      },
    },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: back } }, t("online.back")),
      el("h1", {}, host ? t("online.invited", { name: host.name }) : t("online.new")),
      el(
        "button",
        { class: "button primary", attrs: { type: "submit" } },
        t(host ? "online.join" : "online.create"),
      ),
    ),
    ...(problem ? [el("p", { attrs: { role: "alert" } }, el("strong", {}, problem))] : []),
    ...(host ? termsOf(story, choice, host) : [el("p", {}, t("online.newInfo"))]),
    el("label", { class: "online-form" }, t("online.name"), input),
    choiceCards(
      "own",
      t("ladder.faction"),
      factionCards(story, def, choice, picture).filter(({ value }) => value !== host?.faction),
      own,
      (faction) => onChange({ ...choice, own: faction }),
    ),
    ...(host ? [] : [sizeCards(story, def, choice, (size) => onChange({ ...choice, size }))]),
    ...(custom
      ? armyBuilder(story, def, { own, army }, picture, (next) => onChange({ ...choice, army: next }))
      : []),
    ...(def.orders
      ? orderCards(story, ordersOf(story, own), choice.order, (order) => onChange({ ...choice, order }))
      : []),
    ...(host
      ? []
      : [
          placeCards(story, def, choice.place, (place) => onChange({ ...choice, place })),
          ...lawCards(story, def, choice.law, (law) => {
            const { law: _, ...rest } = choice;
            onChange(law ? { ...rest, law } : rest);
          }),
        ]),
  );
}

/** What has been settled already. */
export function termsOf(
  story: StoryPack,
  { place, size, law }: Pick<FreeChoice, "place" | "size" | "law">,
  { name, faction, order }: Host,
): HTMLElement[] {
  const text = (key: string) => storyText(story.texts, key);
  return [
    el(
      "div",
      { class: "lesson" },
      el("p", {}, el("strong", {}, t("online.host", { name, faction: text(`faction.${faction}`) }))),
      ...orderLine(story, faction, order),
      el("p", {}, `${text(`map.${place}`)} · ${text(`free.${size}`)}`),
      ...placeInfo(story, place).map((line) => el("p", { class: "muted" }, line)),
      ...(law ? [el("p", {}, lawText(story, law))] : []),
    ),
  ];
}

/** The game has begun, but nobody has come yet. */
export const waitingRoom = ({
  back,
  code,
  share,
  scan,
  terms,
}: {
  readonly back: string;
  readonly code: string;
  readonly share: HTMLElement;
  /** The invitation for a camera. */
  readonly scan: HTMLElement;
  readonly terms: readonly HTMLElement[];
}): HTMLElement =>
  el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: back } }, t("online.back")),
      el("h1", {}, t("online.status.waiting")),
    ),
    el("p", {}, t("online.waitingInfo")),
    el("p", {}, t("online.codeIs"), " ", el("strong", { class: "online-code link-text" }, code)),
    share,
    scan,
    ...terms,
  );
