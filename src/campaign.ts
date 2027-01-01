// A campaign on the screen: keeps what was done between the battles, and changes between conversation, camp and battle. Belongs to the
// entry point, like ladder.ts.
import { badgesOf, keepBadges } from "./badges.ts";
import type { OpenBattle } from "./battle.ts";
import type { BattleState } from "./core/battle/state.ts";
import {
  type CampaignState,
  canPlay,
  chapterOf,
  companyOf,
  easier,
  endingOf,
  fireTalk,
  formOf,
  hear,
  nowIn,
  readCampaign,
  realmActOf,
  reconsider,
  riseTo,
  startCampaign,
  type Talk,
  talkNow,
} from "./core/campaign.ts";
import { newCampaignBadges } from "./core/campaignBadges.ts";
import {
  afterChapter,
  afterRaid,
  anew,
  bandsFor,
  chapterBattle,
  isWarded,
  oddsIn,
  type Raid,
  raidBattle,
} from "./core/campaignBattle.ts";
import { type Hex, sameHex } from "./core/hex.ts";
import { hostOn, isDue, landOf, spotOf } from "./core/realm/state.ts";
import { language, storyText, t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import type { Models } from "./models.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { dateText } from "./platform/today.ts";
import { playBattle } from "./singleBattle.ts";
import { openSounds } from "./sounds.ts";
import type { CampaignBadgeDef, CampaignDef, ChapterDef } from "./story/campaign.ts";
import type { RealmDef } from "./story/realm.ts";
import type { StoryPack } from "./story/types.ts";
import { button } from "./ui/button.ts";
import { campaignStart } from "./ui/campaign/campaignStart.ts";
import { epilogueScreen } from "./ui/campaign/epilogueScreen.ts";
import { companionCard, fireScreen, type Ready } from "./ui/campaign/fireScreen.ts";
import { realmScreen } from "./ui/campaign/realm/realmScreen.ts";
import { oddsText, wonTexts } from "./ui/campaign/realm/realmText.ts";
import { remarkBox } from "./ui/campaign/remarkBox.ts";
import { talkScreen } from "./ui/campaign/talkScreen.ts";
import { badgeSection, freshBadges, freshLines } from "./ui/ladder/badgeCards.ts";
import { levelFrom } from "./ui/world/worldSetup.ts";

/** By story and campaign. Also here, because a browser may forbid storage. */
let kept: Record<string, unknown> | null = null;
/** The chapter that somebody has chosen, and whose army goes: what is said before it comes first. */
let next: string | null = null;
let sent: string | undefined;
/** Or a battle on the map that belongs to no chapter. */
let raid: Raid | null = null;
/** What the last one has brought, until the map has told it. */
let brought: readonly string[] = [];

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

/** Those that `state` brings, kept at once. */
function award(story: StoryPack, def: CampaignDef, state: CampaignState): readonly CampaignBadgeDef[] {
  const fresh = newCampaignBadges(def, badgesOf(story, def), state);
  keepBadges(story, def, fresh);
  return fresh;
}

const allBadges = (story: StoryPack, def: CampaignDef): HTMLElement[] =>
  badgeSection(story, def, badgesOf(story, def), (day) => dateText(day, language()));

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
    return campaignStart(
      story,
      def,
      levelFrom(readSetting("opponent")),
      allBadges(story, def),
      (difficulty) => {
        next = null;
        const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
        const begun = startCampaign(def, { difficulty, seed });
        // A story begins with the story and not with a camp
        next = nowIn(def, begun)?.open[0]?.id ?? null;
        change(begun);
      },
    );
  }
  const fight = (chapter: string, person?: string) => {
    next = chapter;
    sent = person;
    if (talkNow(def, state, chapter)) redraw();
    else onStart();
  };
  raid = null;
  // Whoever leaves a battle by the back button after they have won it has not asked for it again
  if (!canPlay(def, state, next)) next = null;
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
  const won = award(story, def, state);
  const badges = allBadges(story, def);
  const ending = endingOf(def, state);
  if (ending !== null)
    return epilogueScreen(story, def, state, ending, picture, {
      fresh: freshBadges(story, won),
      badges,
      onAgain: () => change(reconsider(def, state)),
      onRestart,
    });
  const told: Talk | null = fireTalk(def, state);
  const level = state.lost > 0 ? easier(state) : null;
  const act = realmActOf(def);
  const { realm } = state;
  const onRise = (person: string, unit: string) => change(riseTo(story, def, state, person, unit));
  if (act && realm && nowIn(def, state)?.act === act.id && !isDue(act.realm, realm)) {
    const listen = told;
    const sounds = openSounds(story);
    const map = realmScreen(
      story,
      act,
      { ...state, realm },
      picture,
      models?.land(landOf(act.realm), act.realm.roads) ?? null,
      {
        leaderOf: ({ person }) => ({
          name: storyText(story.texts, `person.${person}`),
          unit: formOf(def, state, person),
        }),
        rising: companyOf(story, def, state)
          .filter(({ rises }) => rises.length > 0)
          .map((one) => ({
            person: one.person.id,
            card: companionCard(story, one, picture, {
              // The map may have changed since
              onRise: (person, unit) =>
                change(riseTo(story, def, running(story, def) ?? state, person, unit)),
            }),
          })),
        badges,
        news: [...brought, ...freshLines(story, won)],
        town: models?.town ?? null,
        play: (cue, unit) => sounds?.play(cue, unit),
        onKeep: (after) => {
          const changed = { ...(running(story, def) ?? state), realm: after };
          keep(story, def, changed);
          return freshLines(story, award(story, def, changed));
        },
        onDue: redraw,
        onFight: (chapter, person) => fight(chapter, person),
        onRaid: (chosen) => {
          next = null;
          raid = chosen;
          onStart();
        },
        odds: (now, person, hex) => oddsAt(story, def, { ...state, realm: now }, act.realm, person, hex),
        against: (now, person, chapter) => {
          const { game } = chapterBattle(story, def, { ...state, realm: now }, chapter, person);
          const name = storyText(story.texts, `person.${person}`);
          return t("realm.odds", { name, odds: oddsText(oddsIn(story, game)) });
        },
        onListen:
          listen &&
          (() =>
            map.replaceWith(
              talkScreen(story, def, listen, picture, (chosen) =>
                change(hear(running(story, def) ?? state, listen, chosen)),
              ),
            )),
        easier: level && {
          level,
          take: () => change({ ...(running(story, def) ?? state), difficulty: level, lost: 0 }),
        },
        onRestart,
      },
    );
    brought = [];
    return map;
  }
  const back = anew(story, def, state);
  const screen = fireScreen(story, def, state, picture, {
    fresh: freshBadges(story, won),
    badges,
    onFight: fight,
    onRise,
    ready: (chapter) => (chapter.band ? readyFor(story, def, state, chapter) : []),
    warded: (chapter) => isWarded(def, state, chapter),
    onAnew: back && (() => change(back)),
    onListen:
      told &&
      (() =>
        screen.replaceWith(
          talkScreen(story, def, told, picture, (chosen) => change(hear(state, told, chosen))),
        )),
    // As on the map: once for each defeat, not one level after the other
    easier: level && { level, take: () => change({ ...state, difficulty: level, lost: 0 }) },
    onRestart,
  });
  return screen;
}

/** Everybody whose army could go into this battle. */
const readyFor = (
  story: StoryPack,
  def: CampaignDef,
  state: CampaignState,
  chapter: ChapterDef,
): readonly Ready[] =>
  bandsFor(story, def, state).map(({ person, faction, squads, health }) => ({
    ...{ person, faction, squads, health, unit: formOf(def, state, person) },
    odds: oddsIn(story, chapterBattle(story, def, state, chapter, person).game),
  }));

/** Against whoever waits on that hex of the map. */
function oddsAt(
  story: StoryPack,
  def: CampaignDef,
  state: CampaignState,
  map: RealmDef,
  person: string,
  hex: Hex,
): number {
  const visit = state.realm && hostOn(map, state.realm, hex)?.visit;
  const chapter = visit ? chapterOf(def, visit) : null;
  const { game } = chapter
    ? chapterBattle(story, def, state, chapter, person)
    : raidBattle(story, def, state, { person, hex });
  return oddsIn(story, game);
}

const peopleOf = ({ realm }: CampaignState, person: string | undefined): string | undefined =>
  realm?.bands.find((one) => one.person === person)?.faction;

/** The battle that was chosen on the map, and what is left of it afterwards. */
function chosenBattle(story: StoryPack, def: CampaignDef, state: CampaignState) {
  if (raid) {
    const at = raid;
    const { game, called, guards } = raidBattle(story, def, state, at);
    const place = realmActOf(def)?.realm.places.find((one) => sameHex(spotOf(one), at.hex));
    return {
      ...{ game, called, chapter: null, place: guards.map, people: peopleOf(state, at.person) },
      title: storyText(story.texts, `place.${place?.id}`),
      after: (battle: BattleState) => {
        const after = afterRaid(story, def, state, at, battle);
        const act = realmActOf(def);
        if (act && state.realm && after.realm) brought = wonTexts(story, act.realm, state.realm, after.realm);
        return after;
      },
    };
  }
  const chapter = next === null ? null : chapterOf(def, next);
  if (!chapter) throw new Error("No chapter was chosen");
  const person = sent;
  return {
    ...{ ...chapterBattle(story, def, state, chapter, person), chapter, place: chapter.battle.map },
    people: chapter.band ? peopleOf(state, person) : undefined,
    title: storyText(story.texts, `chapter.${chapter.id}`),
    after: (battle: BattleState) => afterChapter(story, def, state, chapter, battle, person),
  };
}

export function openChapter(
  story: StoryPack,
  def: CampaignDef,
  models: Models | null,
  on: { readonly back: () => void; readonly error: (error: unknown) => void },
): OpenBattle {
  const state = running(story, def);
  if (!state) throw new Error("No campaign has begun");
  const { game, called, chapter, place, people, title, after } = chosenBattle(story, def, state);
  const names = [...called].map(([squad, who]) => [squad, storyText(story.texts, `person.${who}`)] as const);
  const leave = () => {
    next = null;
    raid = null;
    on.back();
  };
  return playBattle(
    story,
    game,
    {
      called: new Map(names),
      title,
      back: button(t("campaign.leave"), leave),
      ...{ done: t("campaign.done"), lost: t("campaign.toCamp") },
      onDone: leave,
      ...(chapter && {
        remarks: remarkBox(story, def, chapter, ladderPicture(story, models), {
          called,
          helped: game.battle?.reserves?.squads.some(({ side }) => side === "attacker") ?? false,
        }),
      }),
      ...{ place, people, models },
      onError: on.error,
    },
    // At once: whoever closes the page now has won all the same
    (battle) => keep(story, def, after(battle)),
  );
}
