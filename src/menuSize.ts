// How large menus and texts are. Everything is measured in rem, so one number on the page is enough (style.css).
import { t } from "./i18n/i18n.ts";
import { chosenMenuSize, MENU_SIZES, writeSetting } from "./platform/settings.ts";
import { el } from "./ui/el.ts";

/** Also at the start, before anything is shown. */
export function useMenuSize(): void {
  const size = chosenMenuSize();
  const { style } = document.documentElement;
  if (size === null) style.removeProperty("--menu");
  else style.setProperty("--menu", String(size / 100));
}

export function menuSizeChoice(): HTMLElement {
  const chosen = chosenMenuSize();
  const option = (value: string, text: string, selected: boolean) =>
    el("option", { attrs: { value, selected } }, text);
  const select = el(
    "select",
    {
      on: {
        change: () => {
          writeSetting("menuSize", select.value);
          useMenuSize();
        },
      },
    },
    option("", t("menuSize.auto"), chosen === null),
    ...MENU_SIZES.map((size) => option(String(size), t("menuSize.percent", { size }), size === chosen)),
  );
  return el("label", { class: "language" }, t("menuSize.title"), select);
}
