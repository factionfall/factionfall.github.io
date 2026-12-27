// What the owner of a server sees: how others come in, and the settings.
import { t } from "../../i18n/i18n.ts";
import { button } from "../button.ts";
import { choiceCards } from "../choiceCards.ts";
import { el } from "../el.ts";
import { qrImage } from "../qrImage.ts";

export type SettingsChoice = {
  readonly reach: "home" | "internet";
  readonly password: string;
  readonly address: string;
  readonly games: number;
  readonly perPlayer: number;
};

export type ServerView = {
  readonly state: {
    readonly settings: SettingsChoice;
    readonly count: number;
    readonly over: number;
    readonly suggestion: string;
  };
  /** To the games. */
  readonly play: string;
  /** Where others reach the server, and the link that lets them in. */
  readonly links: readonly { readonly address: string; readonly link: string }[];
};

const header = (play: string) =>
  el(
    "header",
    { class: "setup-header" },
    el("h1", {}, t("server.title")),
    el("a", { class: "button primary", attrs: { href: play } }, t("online.title")),
  );

export const serverRefused = (play: string, text: string): HTMLElement =>
  el("div", { class: "setup-screen" }, header(play), el("p", { attrs: { role: "status" } }, text));

/** `onSave` answers with what is wrong, or null. */
export function serverScreen(
  view: ServerView,
  onSave: (choice: SettingsChoice) => Promise<string | null>,
): { readonly element: HTMLElement; readonly update: (view: ServerView) => void } {
  const door = el("section", { class: "online-part" });
  const place = el("div", { class: "online-part" });
  const said = el("p", { attrs: { role: "status" } });
  let now = view;
  let choice: SettingsChoice = view.state.settings;

  const change = (next: Partial<SettingsChoice>) => {
    choice = { ...choice, ...next };
    said.replaceChildren();
  };
  const drawForm = () => {
    const internet = choice.reach === "internet";
    const password = field(
      t("server.password"),
      { value: choice.password, maxlength: 100, autocomplete: "off", spellcheck: false, required: internet },
      (value) => change({ password: value }),
    );
    const suggest = button(t("server.suggest"), () => {
      change({ password: now.state.suggestion });
      drawForm();
    });
    place.replaceChildren(
      choiceCards(
        "reach",
        t("server.reach"),
        (["home", "internet"] as const).map((value) => ({
          value,
          title: t(`server.reach.${value}`),
          text: t(`server.reach.${value}Info`),
        })),
        choice.reach,
        (reach) => {
          // There it needs one anyway
          const none = reach === "internet" && !choice.password;
          change({ reach, ...(none && { password: now.state.suggestion }) });
          drawForm();
        },
      ),
      el("div", { class: "online-form" }, password, suggest),
      el("p", { class: "muted" }, t(internet ? "server.passwordNeeded" : "server.passwordInfo")),
      ...(internet
        ? [
            el(
              "div",
              { class: "online-form" },
              field(
                t("server.address"),
                { value: choice.address, placeholder: "https://games.example.org", spellcheck: false },
                (address) => change({ address }),
              ),
            ),
            el("p", { class: "muted" }, t("server.addressInfo")),
          ]
        : []),
      el(
        "div",
        { class: "online-form" },
        number(t("server.games"), choice.games, (games) => change({ games })),
        number(t("server.perPlayer"), choice.perPlayer, (perPlayer) => change({ perPlayer })),
      ),
      el("p", { class: "muted" }, t("server.count", { count: now.state.count, over: now.state.over })),
    );
  };

  const form = el(
    "form",
    {
      class: "online-part",
      on: {
        submit(event) {
          event.preventDefault();
          void onSave(choice).then((problem) => {
            said.replaceChildren(el("strong", {}, problem ?? t("server.saved")));
          });
        },
      },
    },
    el("h2", {}, t("server.settings")),
    place,
    el(
      "div",
      { class: "online-form" },
      el("button", { class: "button primary", attrs: { type: "submit" } }, t("server.save")),
      said,
    ),
  );
  const update = (next: ServerView) => {
    now = next;
    choice = next.state.settings;
    door.replaceChildren(...doorOf(next));
    drawForm();
  };
  update(view);
  return {
    element: el("div", { class: "setup-screen" }, header(view.play), door, form),
    update,
  };
}

/** How others come in. */
function doorOf({ links, state }: ServerView): HTMLElement[] {
  const [first] = links;
  if (!first) return [el("p", {}, t("server.alone"))];
  const code = el("div", { class: "server-door" });
  const draw = (link: string) =>
    code.replaceChildren(
      ...qrImage(link),
      el(
        "div",
        { class: "online-part" },
        el("p", {}, t(state.settings.password ? "server.scanPassword" : "server.scan")),
        el(
          "p",
          {},
          el("strong", { class: "link-text" }, links.find((one) => one.link === link)?.address ?? link),
        ),
        ...(state.settings.password
          ? [
              el(
                "p",
                {},
                t("server.passwordIs"),
                " ",
                el("strong", { class: "online-code" }, state.settings.password),
              ),
            ]
          : []),
      ),
    );
  draw(first.link);
  return [
    el("h2", {}, t("server.door")),
    code,
    ...(links.length > 1
      ? [
          choiceCards(
            "address",
            t("server.addresses"),
            links.map(({ address, link }) => ({ value: link, title: address, text: "" })),
            first.link,
            draw,
          ),
        ]
      : []),
  ];
}

function field(
  label: string,
  attrs: Readonly<Record<string, string | number | boolean>>,
  onInput: (value: string) => void,
): HTMLElement {
  const input: HTMLInputElement = el("input", {
    class: "text-field",
    attrs,
    on: { input: () => onInput(input.value) },
  });
  return el("label", {}, label, input);
}

const number = (label: string, value: number, onInput: (value: number) => void): HTMLElement =>
  field(label, { type: "number", min: 1, max: 100_000, step: 1, value, required: true }, (text) =>
    onInput(Math.floor(Number(text))),
  );
