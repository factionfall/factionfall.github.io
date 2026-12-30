// The puzzle of the day on the screen: which one it is, and how many days in a row it was solved. Belongs to the entry point. The
// rest is the same as for a puzzle that somebody has passed on (bench.ts).
import {
  addSolved,
  isSolved,
  lastWeek,
  makeUp,
  type RiddleRecord,
  readRiddles,
  riddleOn,
  streakOn,
} from "./core/ladderRiddles.ts";
import { language, t } from "./i18n/i18n.ts";
import { homeLink, passOn } from "./platform/passOn.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { dateText, dayCode, dayFrom, weekdayText } from "./platform/today.ts";
import type { LadderDef, StoryPack } from "./story/types.ts";
import { recommendRow } from "./ui/recommendRow.ts";
import type { DailyRiddle } from "./ui/riddleScreen.ts";
import { riddleHash, TODAY } from "./ui/route.ts";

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

/** Which day an address means: today, or one of the last week that can still be made up for. Null: none, so it is a code. */
export function dayWanted(wanted: string, now: number): number | null {
  if (wanted === TODAY) return now;
  const day = dayFrom(wanted);
  return day !== null && lastWeek(now).includes(day) ? day : null;
}

/** Null: the story has none. `now`: today, which may be later than `day`. */
export function riddleOfDay(
  story: StoryPack,
  def: LadderDef,
  day: number,
  now: number,
): { readonly code: string; readonly daily: DailyRiddle } | null {
  const code = riddleOn(story, def, day);
  if (code === null) return null;
  const date = dateText(day, language());
  const streak = streakOn(record(), now);
  const solved = isSolved(record(), day);
  const week = lastWeek(now).map((one) => ({
    ...{ name: weekdayText(one, language()), date: dateText(one, language()) },
    ...{ hash: riddleHash(story.id, one === now ? TODAY : dayCode(one)) },
    ...{ solved: isSolved(record(), one), open: one === day },
  }));
  // The address of this one, or friends would get another puzzle tomorrow
  const url = homeLink() + riddleHash(story.id, code);
  const text = t(solved ? "riddle.dare" : "riddle.help", { date });
  const share = () =>
    recommendRow(
      url,
      () => passOn({ title: t("riddle.today"), text, url, copy: `${text} ${url}` }),
      t(solved ? "daily.share" : "riddle.ask"),
    );
  return { code, daily: { date, streak, solved, share, week, past: day < now } };
}

/** `late`: one that was missed on its day. */
export function keepSolved(day: number, late: boolean): void {
  kept = late ? makeUp(record(), day) : addSolved(record(), day);
  writeSetting("riddles", JSON.stringify(kept));
}
