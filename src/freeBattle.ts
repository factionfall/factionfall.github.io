// Free battles with the armies of a ladder: remembers what was chosen, and nothing else. Belongs to the entry point, like
// ladder.ts.
import type { OpenBattle } from "./battle.ts";
import { challengeRow } from "./challenge.ts";
import { type Challenge, canChallenge } from "./core/ladderChallenge.ts";
import { resultOf } from "./core/ladderDaily.ts";
import { type Draft, likely, seatOf, startDraft, take } from "./core/ladderDraft.ts";
import { type FreeChoice, freeBattle, readFreeChoice } from "./core/ladderFree.ts";
import { createRng, seedRng } from "./core/rng.ts";
import { storyText, t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import type { Models } from "./models.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { playBattle } from "./singleBattle.ts";
import type { LadderDef, StoryPack } from "./story/types.ts";
import { button } from "./ui/button.ts";
import { draftScreen } from "./ui/ladder/draftScreen.ts";
import { freeSetup } from "./ui/ladder/freeSetup.ts";

/** Also here, because a browser may forbid storage. */
let chosen: unknown = null;
/** Only as long as the page is open: the last battle, and whether the next one shall be the same. */
let last: Challenge | null = null;
let same = false;
/** Armies that are being chosen in turn, the last step at the end. */
let drafts: readonly Draft[] = [];
/** What came out of it, for the next battle only. */
let drafted: Draft | null = null;

function choiceOf(story: StoryPack, def: LadderDef): FreeChoice {
  if (!chosen) {
    try {
      chosen = JSON.parse(readSetting("free") ?? "null");
    } catch {
      // Begins with the first of everything
    }
  }
  return readFreeChoice(story, def, chosen);
}

/** `redraw` shows this anew. */
export function openFree(
  story: StoryPack,
  def: LadderDef,
  models: Models | null,
  { redraw, onStart }: { readonly redraw: () => void; readonly onStart: () => void },
): HTMLElement {
  const choice = choiceOf(story, def);
  const picture = ladderPicture(story, models);
  const draft = drafts.at(-1);
  if (draft) {
    const step = (next: Draft) => {
      const after = choice.opponent === "human" ? next : answered(story, def, next);
      if (seatOf(story, def, after) === null) {
        drafts = [];
        drafted = after;
        return onStart();
      }
      drafts = [...drafts, after];
      redraw();
    };
    return draftScreen(story, def, draft, picture, {
      onTake: (slot) => step(take(story, def, draft, slot)),
      onRedraw: redraw,
      onUndo:
        drafts.length > 1
          ? () => {
              drafts = drafts.slice(0, -1);
              redraw();
            }
          : null,
      onLeave() {
        drafts = [];
        redraw();
      },
    });
  }
  const begin = () => {
    if (!choice.inTurn || choice.size !== def.custom?.id) return onStart();
    drafts = [startDraft(choice.own, choice.other)];
    redraw();
  };
  const before = last && {
    result: last.result,
    share: canChallenge(last.choice) ? challengeRow(story, def, last) : null,
  };
  return freeSetup(story, def, { choice, last: before }, picture, {
    onChange(choice) {
      chosen = choice;
      writeSetting("free", JSON.stringify(choice));
      redraw();
    },
    onStart: begin,
    onSame() {
      same = true;
      onStart();
    },
  });
}

/** The AI takes until it is the turn of the player again. */
function answered(story: StoryPack, def: LadderDef, start: Draft): Draft {
  let draft = start;
  while (seatOf(story, def, draft) === 1) {
    const rng = createRng(seedRng(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0, "draft"));
    draft = take(story, def, draft, likely(story, def, draft, 1, rng));
  }
  return draft;
}

export function openFreeBattle(
  story: StoryPack,
  def: LadderDef,
  models: Models | null,
  on: { readonly again: () => void; readonly back: () => void; readonly error: (error: unknown) => void },
): OpenBattle {
  const drawn = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
  const fresh = choiceOf(story, def);
  const [army, rivals] = drafted?.armies ?? [];
  const { choice, seed } =
    same && last ? last : { choice: army && rivals ? { ...fresh, army, rivals } : fresh, seed: drawn };
  same = false;
  drafted = null;
  // Whoever has chosen in turn wants to do so again, and not to fight with the same armies at once
  const compares = canChallenge(choice) || choice.rivals !== undefined;
  const frame = {
    title: `${t("free.title")}: ${storyText(story.texts, `map.${choice.place}`)}`,
    back: button(t("free.back"), on.back),
    done: t(compares ? "ladder.done" : "battle.again"),
    onDone: compares ? on.back : on.again,
    models,
    place: choice.place,
    prelude: true,
    onError: on.error,
  };
  const state = freeBattle(story, def, choice, seed);
  return playBattle(story, state, frame, (battle) => {
    last = compares ? { choice, seed, result: resultOf(story, battle, "attacker") } : null;
  });
}
