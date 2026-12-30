// The puzzle of the day on the screen: which one it is, and how many days in a row it was solved. Belongs to the entry point. The
// rest is the same as for a puzzle that somebody has passed on (bench.ts).
import { addSolved, type RiddleRecord, readRiddles, riddleOn, streakOn } from "./core/ladderRiddles.ts";
import { language, t } from "./i18n/i18n.ts";
import { homeLink, passOn } from "./platform/passOn.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { dateText } from "./platform/today.ts";
import type { LadderDef, StoryPack } from "./story/types.ts";
import { recommendRow } from "./ui/recommendRow.ts";
import type { DailyRiddle } from "./ui/riddleScreen.ts";
import { riddleHash } from "./ui/route.ts";

/** Also here, because a browser may forbid storage. */
let kept: RiddleRecord | null = null;

function record(): RiddleRecord {
  if (!kept) {
    try {
      kept = readRiddles(JSON.parse(readSetting("riddles") ?? "null"));
    } catch {
      kept = readRiddles(null);
    }
  }
  return kept;
}

/** Null: the story has none. */
export function riddleOfDay(
  story: StoryPack,
  def: LadderDef,
  day: number,
): { readonly code: string; readonly daily: DailyRiddle } | null {
  const code = riddleOn(story, def, day);
  if (code === null) return null;
  const date = dateText(day, language());
  const streak = streakOn(record(), day);
  const solved = record().solvedOn === day;
  // The address of this one, or friends would get another puzzle tomorrow
  const url = homeLink() + riddleHash(story.id, code);
  const text = t(solved ? "riddle.dare" : "riddle.help", { date });
  const share = () =>
    recommendRow(
      url,
      () => passOn({ title: t("riddle.today"), text, url, copy: `${text} ${url}` }),
      t(solved ? "daily.share" : "riddle.ask"),
    );
  return { code, daily: { date, streak, solved, share } };
}

export function keepSolved(day: number): void {
  kept = addSolved(record(), day);
  writeSetting("riddles", JSON.stringify(kept));
}
