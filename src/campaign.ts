// A campaign on the screen: keeps what was done between the battles, and changes between conversation, camp and battle. Belongs to the
// entry point, like ladder.ts.
import type { OpenBattle } from "./battle.ts";
import {
  type CampaignState,
  chapterOf,
  easier,
  endingOf,
  fireTalk,
  hear,
  nowIn,
  readCampaign,
  reconsider,
  riseTo,
  startCampaign,
  type Talk,
  talkNow,
} from "./core/campaign.ts";
import { afterChapter, chapterBattle } from "./core/campaignBattle.ts";
import { storyText, t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import type { Models } from "./models.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { playBattle } from "./singleBattle.ts";
import type { CampaignDef } from "./story/campaign.ts";
import type { StoryPack } from "./story/types.ts";
import { button } from "./ui/button.ts";
import { campaignStart } from "./ui/campaign/campaignStart.ts";
import { epilogueScreen } from "./ui/campaign/epilogueScreen.ts";
import { fireScreen } from "./ui/campaign/fireScreen.ts";
import { remarkBox } from "./ui/campaign/remarkBox.ts";
import { talkScreen } from "./ui/campaign/talkScreen.ts";
import { levelFrom } from "./ui/world/worldSetup.ts";

/** By story and campaign. Also here, because a browser may forbid storage. */
let kept: Record<string, unknown> | null = null;
/** The chapter that somebody has chosen: what is said before it comes first. */
let next: string | null = null;

const keyOf = (story: StoryPack, { id }: CampaignDef) => `${story.id}/${id}`;

function running(story: StoryPack, def: CampaignDef): CampaignState | null {
  if (!kept) {
    kept = {};
    try {
      Object.assign(kept, JSON.parse(readSetting("campaign") ?? "null"));
    } catch {
      // Begins anew
    }
  }
  return readCampaign(story, def, kept[keyOf(story, def)]);
}

function keep(story: StoryPack, def: CampaignDef, state: CampaignState | null): void {
  kept = { ...kept, [keyOf(story, def)]: state };
  writeSetting("campaign", JSON.stringify(kept));
}

/** Whatever comes before the next battle. */
export function openCampaign(
  story: StoryPack,
  def: CampaignDef,
  models: Models | null,
  { redraw, onStart }: { readonly redraw: () => void; readonly onStart: () => void },
): HTMLElement {
  const picture = ladderPicture(story, models);
  const state = running(story, def);
  const change = (after: CampaignState | null) => {
    keep(story, def, after);
    redraw();
  };
  if (!state) {
    return campaignStart(story, def, levelFrom(readSetting("opponent")), (difficulty) => {
      next = null;
      const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
      const begun = startCampaign(def, { difficulty, seed });
      // A story begins with the story and not with a camp
      next = nowIn(def, begun)?.open[0]?.id ?? null;
      change(begun);
    });
  }
  const fight = (chapter: string) => {
    next = chapter;
    if (talkNow(def, state, chapter)) redraw();
    else onStart();
  };
  const talk = talkNow(def, state, next);
  if (talk) {
    return talkScreen(story, def, talk, picture, (chosen) => {
      const after = hear(state, talk, chosen);
      keep(story, def, after);
      if (next !== null && !talkNow(def, after, next)) onStart();
      else redraw();
    });
  }
  const onRestart = () => {
    next = null;
    change(null);
  };
  const ending = endingOf(def, state);
  if (ending !== null)
    return epilogueScreen(story, def, state, ending, picture, {
      onAgain: () => change(reconsider(def, state)),
      onRestart,
    });
  const told: Talk | null = fireTalk(def, state);
  const level = state.lost > 0 ? easier(state) : null;
  const screen = fireScreen(story, def, state, picture, {
    onFight: fight,
    onRise: (person, unit) => change(riseTo(story, def, state, person, unit)),
    onListen:
      told &&
      (() =>
        screen.replaceWith(
          talkScreen(story, def, told, picture, (chosen) => change(hear(state, told, chosen))),
        )),
    easier: level && { level, take: () => change({ ...state, difficulty: level }) },
    onRestart,
  });
  return screen;
}

export function openChapter(
  story: StoryPack,
  def: CampaignDef,
  models: Models | null,
  on: { readonly back: () => void; readonly error: (error: unknown) => void },
): OpenBattle {
  const state = running(story, def);
  const chapter = next === null ? null : chapterOf(def, next);
  if (!state || !chapter) throw new Error("No chapter was chosen");
  const { game, called } = chapterBattle(story, def, state, chapter);
  const names = [...called].map(([squad, who]) => [squad, storyText(story.texts, `person.${who}`)] as const);
  const leave = () => {
    next = null;
    on.back();
  };
  return playBattle(
    story,
    game,
    {
      called: new Map(names),
      title: storyText(story.texts, `chapter.${chapter.id}`),
      back: button(t("campaign.leave"), leave),
      ...{ done: t("campaign.done"), lost: t("campaign.toCamp") },
      onDone: leave,
      remarks: remarkBox(story, def, chapter, ladderPicture(story, models)),
      place: chapter.battle.map,
      models,
      onError: on.error,
    },
    // At once: whoever closes the page now has won all the same
    (battle) => keep(story, def, afterChapter(story, def, state, chapter, battle)),
  );
}
