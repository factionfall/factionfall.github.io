// The screen that opens the file of a battle, and the battle played again from it. The files come from singleBattle.ts.
// Belongs to the entry point, like freeBattle.ts.
import type { OpenBattle } from "./battle.ts";
import { type Recording, type RecordingError, readRecording } from "./core/battleFile.ts";
import { t } from "./i18n/i18n.ts";
import type { Models } from "./models.ts";
import { playBattle } from "./singleBattle.ts";
import type { StoryPack } from "./story/types.ts";
import { button } from "./ui/button.ts";
import { watchScreen } from "./ui/watchScreen.ts";

/** Only as long as the page is open. */
let opened: { readonly story: string; readonly recording: Recording } | null = null;

/** Why the last file could not be opened, said once. */
let notice: RecordingError | null = null;

/** `redraw` shows this anew. */
export function openWatch(
  story: StoryPack,
  { redraw, onStart }: { readonly redraw: () => void; readonly onStart: () => void },
): HTMLElement {
  const said = notice;
  notice = null;
  const end = opened?.story === story.id ? opened.recording.end : null;
  const onFile = async (file: File) => {
    const read = readRecording(story, parsed(await file.text()));
    if (read.ok) {
      opened = { story: story.id, recording: read.recording };
      return onStart();
    }
    notice = read.reason;
    redraw();
  };
  const last = end && { ...end.sides, rounds: end.round };
  return watchScreen(
    story,
    { notice: said, last },
    { onFile: (file) => void onFile(file), onAgain: onStart },
  );
}

export function openRecording(
  story: StoryPack,
  models: Models | null,
  on: { readonly back: () => void; readonly error: (error: unknown) => void },
): OpenBattle {
  if (!opened) throw new Error("No battle has been opened");
  const { state, commands, place } = opened.recording;
  const moods = story.look.models?.moods ?? {};
  return playBattle(story, state, {
    title: t("watch.title"),
    back: button(t("battle.back"), on.back),
    done: t("ladder.done"),
    onDone: on.back,
    models,
    // Only a place that the story really has a look for
    place: place !== undefined && Object.hasOwn(moods, place) ? place : undefined,
    recorded: commands,
    onError: on.error,
  });
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
