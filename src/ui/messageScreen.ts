// Full screen messages: loading, what to do when that fails, and which army to keep after the move.
import { t } from "../i18n/i18n.ts";
import { el } from "./el.ts";

/** `release`: the version, while the program itself is starting. */
export const loadingScreen = (release: string | null = null): HTMLElement =>
  el(
    "div",
    { class: "message-screen", attrs: { role: "status" } },
    el("p", {}, t("loading.story")),
    ...(release ? [el("p", { class: "muted" }, t("title.version", { version: release }))] : []),
  );

export const errorScreen = (onRetry: () => void): HTMLElement =>
  el(
    "div",
    { class: "message-screen", attrs: { role: "alert" } },
    el("h1", {}, t("error.title")),
    el("p", {}, t("error.advice")),
    el(
      "button",
      { class: "button primary", attrs: { type: "button" }, on: { click: onRetry } },
      t("error.retry"),
    ),
  );

/** An army from the old address of the game or another browser, and there is one here as well. */
export const moveInScreen = (onTake: () => void, onKeep: () => void): HTMLElement =>
  el(
    "div",
    { class: "message-screen" },
    el("h1", {}, t("moved.title")),
    el("p", {}, t("moved.text")),
    el("button", { class: "button", attrs: { type: "button" }, on: { click: onTake } }, t("moved.take")),
    el(
      "button",
      { class: "button primary", attrs: { type: "button" }, on: { click: onKeep } },
      t("moved.keep"),
    ),
  );
