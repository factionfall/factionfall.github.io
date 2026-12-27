// All games of a person on this server, whose turn it is where, and the ways into another one.
import { t } from "../../i18n/i18n.ts";
import { button, sureButton } from "../button.ts";
import { el } from "../el.ts";
import { fold } from "../fold.ts";

/** `broken`: this version does not know what it is about. */
/** `ready`: both are there, and nobody has moved yet. */
export type GameStatus = "yours" | "ready" | "theirs" | "waiting" | "over" | "broken";

export type GameLine = {
  readonly id: string;
  readonly href: string;
  /** Null: nobody has come yet. */
  readonly foe: string | null;
  readonly place: string;
  readonly status: GameStatus;
  /** "2 hours ago" */
  readonly when: string;
  readonly foeLeft: boolean;
};

export type LobbyState = {
  /** Null while the server has not answered. */
  readonly games: readonly GameLine[] | null;
  /** Games of others who still look for somebody. Null: the server wants a password first. */
  readonly open: readonly GameLine[] | null;
  readonly offline: boolean;
  /** Why the password did not do. */
  readonly wrong: string | null;
};

export type Lobby = { readonly element: HTMLElement; readonly update: (state: LobbyState) => void };

export function lobby(
  links: {
    readonly back: string;
    readonly create: string;
    /** Null: this is not the computer of the server. */
    readonly settings: string | null;
  },
  /** To go on as the same person elsewhere. */
  person: HTMLElement,
  on: {
    readonly onRemove: (id: string) => void;
    /** The same two once more. */
    readonly onRematch: (id: string) => void;
    readonly onCode: (code: string) => void;
    readonly onPassword: (password: string) => void;
  },
): Lobby {
  const state = el("p", { class: "muted", attrs: { role: "status" } }, t("online.asking"));
  const mine = el("ul", { class: "online-games" });
  const others = el("section", { class: "online-part" });
  const element = el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: links.back } }, t("map.back")),
      el("h1", {}, t("online.title")),
      el("a", { class: "button primary", attrs: { href: links.create } }, t("online.new")),
    ),
    el("p", {}, t("online.info")),
    el("section", { class: "online-part" }, el("h2", {}, t("online.mine")), state, mine),
    others,
    codeForm(on.onCode),
    person,
    ...(links.settings
      ? [el("p", {}, el("a", { class: "button", attrs: { href: links.settings } }, t("server.open")))]
      : []),
  );
  let drawn = "";
  return {
    element,
    update({ games, open, offline, wrong }) {
      const text = offline
        ? t("online.refused.offline")
        : games?.length === 0
          ? t("online.none")
          : games
            ? ""
            : t("online.asking");
      if (state.textContent !== text) state.textContent = text;
      // Only what is new: a list built anew would take the focus away, and a question half answered
      const now = JSON.stringify([games, open, wrong]);
      if (now === drawn) return;
      drawn = now;
      mine.replaceChildren(...(games ?? []).map((game) => gameCard(game, on)));
      others.replaceChildren(
        ...(open === null
          ? [
              ...(wrong ? [el("p", { attrs: { role: "alert" } }, el("strong", {}, wrong))] : []),
              passwordForm(on.onPassword),
            ]
          : open.length > 0
            ? [
                el("h2", {}, t("online.open")),
                el("ul", { class: "online-games" }, ...open.map((game) => openCard(game))),
              ]
            : []),
      );
    },
  };
}

const about = (foe: string, { place, when }: GameLine, ...more: string[]) =>
  el("div", {}, el("strong", {}, foe), el("p", { class: "muted" }, [place, ...more, when].join(" · ")));

function gameCard(
  game: GameLine,
  {
    onRemove,
    onRematch,
  }: { readonly onRemove: (id: string) => void; readonly onRematch: (id: string) => void },
): HTMLElement {
  const { status, id, href, foe, foeLeft } = game;
  const name = foe ?? t("online.nobodyYet");
  const needed = status === "yours" || status === "ready";
  const running = needed || status === "theirs";
  const title = foe ? t("online.against", { name }) : name;
  return el(
    "li",
    { class: `online-game ${needed ? "yours" : ""}` },
    about(
      title,
      game,
      t(`online.status.${status}`, { name }),
      ...(foeLeft ? [t("online.left", { name })] : []),
    ),
    el(
      "div",
      { class: "online-actions" },
      ...(status === "broken"
        ? []
        : [
            el(
              "a",
              { class: `button ${needed ? "primary" : ""}`, attrs: { href } },
              t(needed ? "online.play" : status === "waiting" ? "online.invite" : "online.look"),
            ),
          ]),
      ...(status === "over" && !foeLeft ? [button(t("online.rematch"), () => onRematch(id))] : []),
      sureButton(
        t("online.remove"),
        t(running ? "online.removeRunning" : "online.removeSure"),
        () => onRemove(id),
        {
          label: `${t("online.remove")}: ${title}`,
        },
      ),
    ),
  );
}

const openCard = (game: GameLine): HTMLElement =>
  el(
    "li",
    { class: "online-game" },
    about(game.foe ?? "", game),
    el("a", { class: "button", attrs: { href: game.href } }, t("online.join")),
  );

/** A field with a button. Nothing happens as long as it is empty. */
function smallForm(
  {
    label,
    submit,
    attrs,
  }: { readonly label: string; readonly submit: string; readonly attrs: Record<string, string> },
  onSubmit: (text: string) => void,
): HTMLElement {
  const input = el("input", { class: "text-field", attrs });
  return el(
    "form",
    {
      class: "online-form",
      on: {
        submit(event) {
          event.preventDefault();
          if (input.value.trim()) onSubmit(input.value.trim());
        },
      },
    },
    el("label", {}, label, input),
    el("button", { class: "button", attrs: { type: "submit" } }, submit),
  );
}

const codeForm = (onCode: (code: string) => void): HTMLElement =>
  smallForm(
    {
      ...{ label: t("online.code"), submit: t("online.join") },
      attrs: {
        name: "code",
        autocomplete: "off",
        autocapitalize: "none",
        spellcheck: "false",
        maxlength: "12",
      },
    },
    onCode,
  );

const passwordForm = (onPassword: (password: string) => void): HTMLElement =>
  smallForm(
    {
      ...{ label: t("online.password"), submit: t("online.passwordSend") },
      attrs: { name: "password", type: "password", autocomplete: "current-password" },
    },
    onPassword,
  );

/** `share`: the row with the link that makes another browser the same person, `scan`: the same for a camera. */
export const personBox = (share: HTMLElement, scan: HTMLElement): HTMLElement =>
  fold(
    "online-part",
    el("summary", {}, t("online.elsewhere")),
    el("p", {}, t("online.elsewhereInfo")),
    share,
    scan,
  );

/** Asks before it replaces the person who has played here so far. */
export const personScreen = (back: string, onYes: () => void): HTMLElement =>
  noticeScreen(
    back,
    t("online.personTitle"),
    t("online.personAsk"),
    button(t("online.personYes"), onYes, "primary"),
  );

/** One thing to say, and the way back to the list. */
export const noticeScreen = (
  back: string,
  title: string,
  text: string,
  ...more: HTMLElement[]
): HTMLElement =>
  el(
    "div",
    { class: "setup-screen" },
    el(
      "header",
      { class: "setup-header" },
      el("a", { class: "button", attrs: { href: back } }, t("online.back")),
      el("h1", {}, title),
    ),
    el("p", { attrs: { role: "status" } }, text),
    ...more,
  );
