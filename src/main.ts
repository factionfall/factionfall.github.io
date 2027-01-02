// Entry point: wires the layers together and changes between the screens.
import "./style.css";
import "./hud.css";
import "./town.css";
import type { OpenBattle } from "./battle.ts";
import { openBench, openRiddle, playBench, playRiddle } from "./bench.ts";
import { openCampaign, openChapter } from "./campaign.ts";
import { carryCard } from "./carry.ts";
import { openChallenge, openChallengeBattle } from "./challenge.ts";
import { findCampaign } from "./core/campaign.ts";
import { openDaily, openDailyBattle } from "./dailyBattle.ts";
import { dayWanted, keepSolved, riddleOfDay } from "./dailyRiddle.ts";
import { donate } from "./donate.ts";
import { flat, loadFlat } from "./flat.ts";
import { openFree, openFreeBattle } from "./freeBattle.ts";
import { heroesOf } from "./heroes.ts";
import { chooseLanguage, type language, setLanguage, storyText, t } from "./i18n/i18n.ts";
import { campMusic, openCamp, openFight } from "./ladder.ts";
import { menuSizeChoice, useMenuSize } from "./menuSize.ts";
import { loadModels, type Models } from "./models.ts";
import { moveIn } from "./moveIn.ts";
import { stopMusic } from "./music.ts";
import { networkCard } from "./network.ts";
import { openOnslaught, openOnslaughtBattle } from "./onslaught.ts";
import { loadChanges } from "./platform/changes.ts";
import { installWay, isApplePhone, runsAsApp, runsInFrame, startInstaller } from "./platform/install.ts";
import { startMeter } from "./platform/meter.ts";
import { broughtFrom } from "./platform/moved.ts";
import { type Offline, startOffline } from "./platform/offline.ts";
import { hasServer } from "./platform/server.ts";
import { adoptOldNames, readSetting, writeSetting } from "./platform/settings.ts";
import { today } from "./platform/today.ts";
import { openPuzzle, openPuzzles } from "./puzzles.ts";
import { recommend } from "./recommend.ts";
import { openSingle } from "./singleBattle.ts";
import { knowSounds } from "./sounds.ts";
import { openStage } from "./stage.ts";
import type { CampaignDef } from "./story/campaign.ts";
import { loadStory, loadStoryIndex, type ReadJson } from "./story/load.ts";
import type { BattleDef, LadderDef, StoryIndexEntry, StoryPack } from "./story/types.ts";
import { openTutorial } from "./tutorial.ts";
import { type Opponent, opponentFrom, setupScreen } from "./ui/battle/setupScreen.ts";
import { bookScreen } from "./ui/bookScreen.ts";
import { changesDialog } from "./ui/changesDialog.ts";
import { setVars } from "./ui/el.ts";
import { keepPlace } from "./ui/keepPlace.ts";
import { listenForKeys } from "./ui/keys.ts";
import { ladderOnly } from "./ui/ladder/ladderSetup.ts";
import { mapScreen } from "./ui/mapScreen.ts";
import { errorScreen, loadingScreen } from "./ui/messageScreen.ts";
import { meterPanel } from "./ui/meterPanel.ts";
import { practiceScreen } from "./ui/practiceScreen.ts";
import {
  battleFrom,
  benchHash,
  campaignFrom,
  challengeFrom,
  codeFrom,
  dailyFrom,
  enterFrom,
  fightFrom,
  freeFrom,
  isBench,
  isBook,
  isPractice,
  isPuzzles,
  isWatch,
  ladderFrom,
  ladderHash,
  onlineFrom,
  onlineHash,
  onslaughtFrom,
  puzzlesHash,
  riddleFrom,
  serverFrom,
  storyFrom,
} from "./ui/route.ts";
import type { SaveEntry } from "./ui/savesScreen.ts";
import { themeVars } from "./ui/theme.ts";
import { type TitleScreen, titleScreen } from "./ui/titleScreen.ts";
import { openRecording, openWatch } from "./watch.ts";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("index.html has no #app element");
const app = root;
listenForKeys();

const readStoryFile: ReadJson = async (path) => {
  const response = await fetch(`./stories/${path}`);
  if (!response.ok) throw new Error(`stories/${path}: ${response.status}`);
  return response.json();
};

let stories: readonly StoryIndexEntry[] | null = null;
let title: { readonly screen: TitleScreen; readonly entries: readonly StoryIndexEntry[] } | null = null;
let leaveScreen = () => {};
let visit = 0;

function show(screen: HTMLElement, heading = "Factionfall"): void {
  leaveScreen();
  leaveScreen = () => {};
  title = null;
  app.removeAttribute("style"); // back to the neutral look
  app.replaceChildren(screen);
  document.title = heading;
}

function showTitle(entries: readonly StoryIndexEntry[]): void {
  const onLanguage = (next: ReturnType<typeof language>) => {
    writeSetting("language", next);
    useLanguage(next);
    showTitle(entries);
    // The list was rebuilt: keyboard users stay where they were
    app.querySelector("select")?.focus();
  };
  const stage = openStage(entries, readStoryFile, {
    onShake: (strength) => screen.shake(strength),
    onModels(story, models) {
      for (const [href, heroes] of heroesOf(story, models)) screen.showHeroes(href, heroes);
    },
  });
  const screen = titleScreen({
    stories: entries,
    onLanguage,
    onUpdate: () => offline?.update(),
    onChanges() {
      const installed = import.meta.env.RELEASE;
      const dialog = changesDialog(installed, () => loadChanges(installed));
      app.append(dialog);
      dialog.showModal();
    },
    onInstall: () => installer.install(),
    onRefuseInstall() {
      writeSetting("install", String(today()));
      showInstall();
    },
    release: import.meta.env.RELEASE,
    meter: readSetting("meter") === "1",
    onMeter(shown) {
      writeSetting("meter", shown ? "1" : "0");
      useMeter(shown);
    },
    recommend: recommend(),
    donate: donate(),
    menuSize: menuSizeChoice(),
    network: networkCard(entries),
    carry: carryCard((brought) => {
      const choice = moveIn(brought);
      if (choice) show(choice);
    }),
    stage: stage.element,
  });
  // Search engines read this one
  show(screen.element, t("title.page"));
  title = { screen, entries };
  leaveScreen = stage.start();
  showInstall();
  void showOfflineState();
}

function showInstall(): void {
  title?.screen.showInstall(
    installWay({
      ...{ app: runsAsApp(), framed: runsInFrame(), offered: installer.offered(), apple: isApplePhone() },
      ...{ refused: readSetting("install"), today: today() },
    }),
  );
}

// Versions change only here on the title screen, never in the middle of a game (ARCHITECTURE §8)
async function showOfflineState(): Promise<void> {
  if (!title || !offline) return;
  if (offline.outdated()) return location.reload();
  const { screen, entries } = title;
  screen.showUpdate(offline.next());
  for (const { id, path } of entries) {
    if (await offline.hasStory(path)) screen.showOffline(id);
  }
}

/** `running`: the game played last. */
function showStory(story: StoryPack, running: SaveEntry | null): void {
  const map = story.maps[0];
  if (!map) throw new Error(`Story ${story.id} has no map`);
  const { theme } = story.look;
  let turn = (_steps: number) => {};
  const screen = mapScreen(story, map, running, (by) => turn(by));
  show(screen.element, `${storyText(story.texts, "story.name")} – Factionfall`);
  setVars(app, themeVars(theme));
  const view = flat().showMap({ parent: screen.mapArea, map, theme, onPick: screen.showField });
  turn = view.turn;
  leaveScreen = view.close;
}

function showPractice(story: StoryPack): void {
  show(practiceScreen(story), `${t("practice.title")} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
}

function showBook(story: StoryPack): void {
  show(bookScreen(story), `${t("book.title")} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
}

function showPuzzles(story: StoryPack): void {
  show(openPuzzles(story), `${t("puzzles.title")} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
}

function showPuzzle(story: StoryPack, def: BattleDef, models: Models | null): void {
  const battle = openPuzzle(story, def, {
    models,
    onDone: () => {
      location.hash = puzzlesHash(story.id);
    },
    onAgain: () => showPuzzle(story, def, models),
    onError: failed,
  });
  show(battle.element, battleTitle(story, def));
  setVars(app, themeVars(story.look.theme));
  leaveScreen = battle.start();
}

function showTutorial(story: StoryPack, def: BattleDef, models: Models | null): void {
  const battle = openTutorial(story, def, {
    models,
    onAgain: () => showTutorial(story, def, models),
    onError: failed,
  });
  show(battle.element, battleTitle(story, def));
  setVars(app, themeVars(story.look.theme));
  leaveScreen = battle.start();
}

function showBench(story: StoryPack, def: LadderDef, models: Models | null): void {
  const redraw = () => keepPlace(app, () => showBench(story, def, models));
  const onPlay = () =>
    showBuilt(story, t("bench.title"), () =>
      playBench(story, def, {
        ...{ models, onError: failed, onAgain: onPlay },
        onLeave: () => showBench(story, def, models),
      }),
    );
  show(openBench(story, def, models, { redraw, onPlay }), `${t("bench.title")} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
}

function showRiddle(story: StoryPack, def: LadderDef, models: Models | null, wanted: string): void {
  // Whoever plays past midnight still solves the one of the day it began on
  const now = today();
  const day = dayWanted(wanted, now);
  const ofDay = day === null ? null : riddleOfDay(story, def, day, now);
  const code = ofDay?.code ?? wanted;
  const title = t(ofDay ? "riddle.today" : "riddle.title");
  const start = () =>
    showBuilt(story, title, () =>
      playRiddle(story, def, code, {
        ...{ models, title, onError: failed, onAgain: start },
        onSolved: () => day !== null && keepSolved(day, day < now),
        onLeave: () => showRiddle(story, def, models, wanted),
      }),
    );
  const change = () => {
    location.hash = benchHash(story.id);
  };
  show(openRiddle(story, def, code, ofDay?.daily, { start, change }), `${title} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
}

function showBuilt(story: StoryPack, heading: string, open: () => OpenBattle): void {
  const battle = open();
  show(battle.element, `${heading} – Factionfall`);
  setVars(app, themeVars(story.look.theme));
  leaveScreen = battle.start();
}

const battleTitle = (story: StoryPack, def: BattleDef) =>
  `${storyText(story.texts, `battle.${def.id}`)} – Factionfall`;

const ladderTitle = (story: StoryPack, { id }: LadderDef) =>
  `${storyText(story.texts, `ladder.${id}`)} – Factionfall`;

function showLadder(story: StoryPack, def: LadderDef, models: Models | null): void {
  const redraw = () => keepPlace(app, () => showLadder(story, def, models));
  show(openCamp(story, def, models, redraw), ladderTitle(story, def));
  setVars(app, themeVars(story.look.theme));
  campMusic(story, def);
  leaveScreen = stopMusic;
}

function showFight(story: StoryPack, def: LadderDef, models: Models | null): void {
  const battle = openFight(story, def, models, failed);
  if (!battle) {
    location.replace(ladderHash(story.id, def.id));
    return;
  }
  show(battle.element, ladderTitle(story, def));
  setVars(app, themeVars(story.look.theme));
  leaveScreen = battle.start();
}

/** A screen to choose on, and a battle that leads back to it. */
function showAround(
  story: StoryPack,
  heading: string,
  before: (on: { readonly redraw: () => void; readonly onStart: () => void }) => HTMLElement,
  battle: (on: {
    readonly again: () => void;
    readonly back: () => void;
    readonly error: (error: unknown) => void;
  }) => OpenBattle,
): void {
  const back = () => {
    show(before({ redraw: () => keepPlace(app, back), onStart: fight }), `${heading} – Factionfall`);
    setVars(app, themeVars(story.look.theme));
  };
  const fight = () => {
    const open = battle({ again: fight, back, error: failed });
    show(open.element, `${heading} – Factionfall`);
    setVars(app, themeVars(story.look.theme));
    leaveScreen = open.start();
  };
  back();
}

const showFree = (story: StoryPack, def: LadderDef, models: Models | null) =>
  showAround(
    story,
    t("free.title"),
    (on) => openFree(story, def, models, on),
    (on) => openFreeBattle(story, def, models, on),
  );

const showCampaign = (story: StoryPack, def: CampaignDef, models: Models | null) =>
  showAround(
    story,
    storyText(story.texts, `campaign.${def.id}`),
    (on) => openCampaign(story, def, models, on),
    (on) => openChapter(story, def, models, on),
  );

const showWatch = (story: StoryPack, models: Models | null) =>
  showAround(
    story,
    t("watch.title"),
    (on) => openWatch(story, on),
    (on) => openRecording(story, models, on),
  );

const showDaily = (story: StoryPack, def: LadderDef, models: Models | null) =>
  showAround(
    story,
    t("daily.title"),
    ({ onStart }) => openDaily(story, def, models, onStart),
    (on) => openDailyBattle(story, def, models, on),
  );

const showOnslaught = (story: StoryPack, def: LadderDef, models: Models | null) =>
  showAround(
    story,
    t("onslaught.title"),
    (on) => openOnslaught(story, def, models, on),
    (on) => openOnslaughtBattle(story, def, models, on),
  );

const showChallenge = (story: StoryPack, def: LadderDef, models: Models | null, code: string) =>
  showAround(
    story,
    t("challenge.title"),
    ({ onStart }) => openChallenge(story, def, models, code, onStart),
    (on) => openChallengeBattle(story, def, models, code, on),
  );

function showSetup(story: StoryPack, def: BattleDef, models: Models | null): void {
  // A lesson starts with the easiest opponent and leaves the remembered one alone
  const chosen = def.practice ? "easy" : opponentFrom(readSetting("opponent"));
  const screen = setupScreen(story, def, chosen, (opponent) => {
    if (!def.practice) writeSetting("opponent", opponent);
    showBattle(story, def, opponent, models);
  });
  show(screen, battleTitle(story, def));
  setVars(app, themeVars(story.look.theme));
}

function showBattle(story: StoryPack, def: BattleDef, opponent: Opponent, models: Models | null): void {
  const battle = openSingle(story, def, opponent, {
    models,
    onAgain: () => showBattle(story, def, opponent, models),
    onError: failed,
  });
  show(battle.element, battleTitle(story, def));
  setVars(app, themeVars(story.look.theme));
  leaveScreen = battle.start();
}

/** Fetched only if the build has world maps at all (scripts/lib/modes.mjs). */
async function showWorlds(story: StoryPack, mine: number): Promise<void> {
  const { openWorlds } = await import("./worldScreens.ts");
  await openWorlds(story, {
    show(screen, heading) {
      show(screen, `${heading} – Factionfall`);
      setVars(app, themeVars(story.look.theme));
    },
    onLeave(leave) {
      leaveScreen = leave;
    },
    isOpen: () => mine === visit,
    showStory: (running) => showStory(story, running),
    onError: failed,
  });
}

/** Fetched only where a server has delivered the page. */
async function showOnline(
  story: StoryPack,
  def: LadderDef,
  models: Models | null,
  mine: number,
): Promise<void> {
  const { openOnline, markTab } = await import("./online.ts");
  if (mine !== visit) return;
  await openOnline({
    ...{ story, def, models },
    stage: {
      show(screen, heading) {
        show(screen, `${heading} – Factionfall`);
        setVars(app, themeVars(story.look.theme));
        markTab();
      },
      onLeave(leave) {
        leaveScreen = leave;
      },
      isOpen: () => mine === visit,
      redraw: (draw) => keepPlace(app, draw),
      onError: failed,
    },
  });
}

/** The settings of the server, on the computer it runs on. */
async function showServer(owner: string, mine: number): Promise<void> {
  const { openServer } = await import("./onlineServer.ts");
  await openServer(owner, stories?.[0]?.id ?? "", (screen, heading) => {
    if (mine === visit) show(screen, `${heading} – Factionfall`);
    return mine === visit;
  });
}

/** A game cannot go on: nothing is left but to start again. */
function failed(error: unknown): void {
  console.error(error);
  show(errorScreen(() => void openAddress()));
}

async function openAddress(): Promise<void> {
  // Whoever goes on while something still loads must not be thrown back by it
  const mine = ++visit;
  const brought = broughtFrom(location.hash);
  if (brought) {
    const choice = moveIn(brought);
    if (choice) show(choice);
    return;
  }
  app.setAttribute("aria-busy", "true");
  try {
    if (!stories) show(loadingScreen(import.meta.env.RELEASE));
    stories ??= await loadStoryIndex(readStoryFile);
    if (mine !== visit) return;
    const [first] = stories;
    const password = enterFrom(location.hash);
    if (password !== null && first && hasServer()) {
      if (password) writeSetting("password", password);
      // Not into the history, because it says the password
      return location.replace(onlineHash(first.id));
    }
    const owner = serverFrom(location.hash);
    if (owner !== null && hasServer()) return await showServer(owner, mine);
    const wanted = storyFrom(location.hash);
    const entry = stories.find(({ id }) => id === wanted);
    if (entry) {
      show(loadingScreen());
      const story = await loadStory(readStoryFile, entry);
      const models = await loadModels(story, entry.path);
      // A ladder alone has neither a map nor drawn battles
      if (import.meta.env.DRAWN && !(models && ladderOnly(story))) await loadFlat();
      knowSounds(story, entry.path);
      if (mine !== visit) return;
      const battle = story.battles.find(({ id }) => id === battleFrom(location.hash));
      const ladderOf = (id: string | null) => story.ladders?.find((one) => one.id === id);
      const fight = ladderOf(fightFrom(location.hash));
      const daily = ladderOf(dailyFrom(location.hash));
      const free = ladderOf(freeFrom(location.hash));
      const onslaught = ladderOf(onslaughtFrom(location.hash));
      const challenge = ladderOf(challengeFrom(location.hash));
      const campaign = findCampaign(story, campaignFrom(location.hash) ?? "");
      const riddle = riddleFrom(location.hash);
      const builds = story.ladders?.[0];
      const ladder = ladderOf(ladderFrom(location.hash)) ?? ladderOnly(story);
      // Without a ladder in the address the first one that has free battles
      const wanted = onlineFrom(location.hash);
      const online =
        wanted === null ? undefined : (ladderOf(wanted) ?? story.ladders?.find(({ free }) => free));
      if (online?.free && hasServer()) await showOnline(story, online, models, mine);
      else if (campaign) showCampaign(story, campaign, models);
      else if (fight) showFight(story, fight, models);
      else if (daily?.free) showDaily(story, daily, models);
      else if (free?.free) showFree(story, free, models);
      else if (challenge?.free) showChallenge(story, challenge, models, codeFrom(location.hash));
      else if (onslaught?.onslaught) showOnslaught(story, onslaught, models);
      else if (battle?.puzzle) showPuzzle(story, battle, models);
      else if (battle?.guide) showTutorial(story, battle, models);
      else if (battle) showSetup(story, battle, models);
      else if (builds && riddle !== null) showRiddle(story, builds, models, riddle);
      else if (builds && isBench(location.hash)) showBench(story, builds, models);
      else if (isPractice(location.hash)) showPractice(story);
      else if (isBook(location.hash)) showBook(story);
      else if (isWatch(location.hash)) showWatch(story, models);
      else if (isPuzzles(location.hash)) showPuzzles(story);
      else if (ladder) showLadder(story, ladder, models);
      else if (import.meta.env.WORLDS) await showWorlds(story, mine);
      else if (import.meta.env.DRAWN) showStory(story, null);
      else throw new Error(`Story ${story.id} has nothing to play in this build`);
    } else {
      showTitle(stories);
      offline?.lookForUpdate();
    }
  } catch (error) {
    if (mine !== visit) return;
    console.error(error);
    show(errorScreen(() => void openAddress()));
  }
  if (mine === visit) app.removeAttribute("aria-busy");
}

function useLanguage(next: ReturnType<typeof language>): void {
  setLanguage(next);
  document.documentElement.lang = next;
}

let stopMeter = () => {};
/** Outside of the screens, so that it stays while they change. */
function useMeter(shown: boolean): void {
  stopMeter();
  stopMeter = () => {};
  if (!shown) return;
  const panel = meterPanel();
  document.body.append(panel.element);
  const stop = startMeter(panel.show);
  stopMeter = () => {
    stop();
    panel.element.remove();
  };
}

const installer = startInstaller(showInstall);

// Not in dev: stored files would hide every edit
const offline: Offline | null = import.meta.env.PROD
  ? startOffline(import.meta.env.RELEASE, () => void showOfflineState())
  : null;

adoptOldNames();
useMenuSize();
useLanguage(chooseLanguage([readSetting("language"), ...navigator.languages]));
useMeter(readSetting("meter") === "1");
window.addEventListener("hashchange", () => void openAddress());
void openAddress();
