// A battle over the network on the screen: connects the session with the server and leads on to the other games.
import { type BattleFrame, openBattle } from "./battle.ts";
import { type Party, readParty, type Terms, versusBattle } from "./core/ladderVersus.ts";
import { readSave } from "./core/save.ts";
import type { GameState } from "./core/state.ts";
import { storyText, t } from "./i18n/i18n.ts";
import { type Around, foeOf, news, othersBegin, rematch, waitingIn } from "./onlineGames.ts";
import { type FullGame, server } from "./platform/server.ts";
import { onlineSession } from "./session/online.ts";
import { workerAi } from "./session/workerAi.ts";
import { button } from "./ui/button.ts";
import { el } from "./ui/el.ts";
import { switcher } from "./ui/online/switcher.ts";
import { onlineHash } from "./ui/route.ts";

/** The first entry of the log is the army of whoever has joined. */
const JOINED = 1;
const PAUSE = 3000;

/** False if this version can make nothing of the game. */
export function openOnlineBattle(
  around: Around,
  full: FullGame,
  { terms, party }: { readonly terms: Terms; readonly party: Party },
  /** Opens the game anew, from the log of the server. */
  reopen: () => void,
): boolean {
  const { story, def, models, stage } = around;
  const { game, seed, entries } = full;
  const [joined] = entries;
  const other = readParty(story, def, terms, (joined?.data as { party?: unknown } | null)?.party);
  if (!other || other.faction === party.faction) return false;

  const ai = workerAi(story);
  const list = onlineHash(story.id, def.id);
  const switchTo = switcher();
  /** Of the last thing that was sent. */
  let unsent = false;
  let mine = true;
  const pause = () => new Promise<void>((done) => setTimeout(done, PAUSE));
  const fetch = async (from: number) => {
    const answer = await server.read(game.id, from + JOINED);
    if (answer.ok) session?.receive(answer.body.from - JOINED, answer.body.entries);
  };
  /** The news come only once, so this goes on until everything is here. */
  let fetching = false;
  const follow = async (length: number) => {
    if (fetching) return;
    fetching = true;
    while (mine && session && session.known() < length) {
      const before = session.known();
      await fetch(before);
      if (session.known() === before) await pause();
    }
    fetching = false;
  };
  const session = onlineSession({
    ...{ rules: story, release: import.meta.env.RELEASE, me: game.me, fetch },
    state: versusBattle(story, def, terms, [party, other], seed),
    factions: [party.faction, other.faction],
    log: entries.slice(JOINED),
    kept: keptState(around, full, [party, other]),
    async post(at, turn, { save, next, over }) {
      const answer = await server.add(game.id, { at: at + JOINED, data: turn, state: save, next, over });
      unsent = !answer.ok && answer.reason !== "stale";
      draw();
      if (answer.ok) return "ok";
      // Taken away or full: trying again would never end
      if (answer.reason === "unknown" || answer.reason === "tooMany" || answer.reason === "broken")
        throw new Error(`The server refuses the game: ${answer.reason}`);
      return answer.reason === "stale" ? "stale" : "offline";
    },
    pause,
    onLost() {
      if (mine) reopen();
    },
    onError: stage.onError,
  });
  if (!session) {
    ai.close();
    return false;
  }

  const { active, viewer } = session.view();
  if (game.next < 0 && active !== viewer) othersBegin(game.id);
  const foe = foeOf(game) ?? "";
  const heading = `${t("online.against", { name: foe })}: ${storyText(story.texts, `map.${terms.place}`)}`;
  function draw() {
    if (!mine) return;
    const { games, offline } = news.latest();
    const waiting = waitingIn(around, games ?? []).filter(({ id }) => id !== game.id);
    const [next] = waiting;
    switchTo.update({
      next: next ? { href: next.href, foe: next.foe ?? "" } : null,
      count: waiting.length,
      offline: offline || unsent,
    });
  }
  const again = button(t("online.rematch"), () => {
    void rematch(around, game.id).then((reason) => {
      if (reason) again.textContent = t(reason === "tooMany" ? "online.rematchFull" : "online.rematchNot");
    });
  });
  const frame: BattleFrame = {
    title: heading,
    back: el("a", { class: "button", attrs: { href: list } }, t("online.back")),
    done: t("online.toList"),
    onDone() {
      location.hash = list;
    },
    beside: switchTo.element,
    atEnd: again,
    waiting: t("online.theirTurn", { name: foe }),
    ...{ models, place: terms.place, onError: stage.onError },
  };
  const battle = openBattle(story, session, ai, frame);
  stage.show(battle.element, heading);
  const stop = battle.start();
  const unwatch = news.watch(({ games }) => {
    draw();
    const now = games?.find(({ id }) => id === game.id);
    if (now) void follow(now.length - JOINED);
  });
  stage.onLeave(() => {
    mine = false;
    unwatch();
    session.close();
    ai.close();
    stop();
  });
  return true;
}

/** From the server, and before that from one of the two: only a battle of these two sides will do. */
function keptState(
  { story }: Around,
  { state, stateAt }: FullGame,
  [one, two]: readonly [Party, Party],
): { readonly state: GameState; readonly at: number } | null {
  if (state === undefined || stateAt === undefined) return null;
  const read = readSave(story, state);
  const sides = read.ok ? read.save.state.battle?.sides : null;
  if (!read.ok || sides?.attacker !== one.faction || sides.defender !== two.faction) return null;
  return { state: read.save.state, at: stateAt - JOINED };
}
