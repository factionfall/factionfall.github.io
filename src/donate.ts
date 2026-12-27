// Donations: on the title screen always, after a tournament now and then. Belongs to the entry point, like recommend.ts.
import { asksAgain } from "./platform/asksAgain.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { today } from "./platform/today.ts";
import { donateBox, donateHint as hintBox } from "./ui/donateBox.ts";

/** From `funding` in package.json. */
const address: string = import.meta.env.DONATE;

export const donate = (): HTMLElement | null => (address ? donateBox(address) : null);

/** Nothing for a while once somebody has answered. */
export function donateHint(): HTMLElement[] {
  if (!address || !asksAgain(readSetting("donate"), today())) return [];
  return [hintBox(address, () => writeSetting("donate", String(today())))];
}
