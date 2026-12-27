// Games over the network: the list, a new one, an invitation, and the way into the battle. Fetched only if a server of
// ours has delivered the page. Belongs to the entry point, like freeBattle.ts.
import { type FreeChoice, readFreeChoice } from "./core/ladderFree.ts";
import type { Party, Terms } from "./core/ladderVersus.ts";
import { storyText, t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import { openOnlineBattle } from "./onlineBattle.ts";
import { type Around, lineOf, linesOf, markTab, news, readSetup, type Setup } from "./onlineGames.ts";
import type { News } from "./platform/gameNews.ts";
import { passOn } from "./platform/passOn.ts";
import { becomePlayer, type GameInfo, playerKey, type Refused, server } from "./platform/server.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { button } from "./ui/button.ts";
import { lobby, noticeScreen, personBox, personScreen } from "./ui/online/lobby.ts";
import { type Host, termsOf, versusSetup, waitingRoom } from "./ui/online/versusSetup.ts";
import { recommendRow } from "./ui/recommendRow.ts";
import { gameFrom, NEW_GAME, onlineHash, personFrom, personHash } from "./ui/route.ts";

export { markTab };

let marking = false;

export async function openOnline(around: Around): Promise<void> {
  // From now on: also while somebody passes the time with another battle
  if (!marking) news.watch(markTab);
  marking = true;
  const person = personFrom(location.hash);
  const game = gameFrom(location.hash);
  if (person !== null) return showPerson(around, person);
  if (game === NEW_GAME) return showSetup(around, null, null);
  if (game) return openGame(around, game.toLowerCase());
  return showLobby(around);
}

const listHash = ({ story, def }: Around) => onlineHash(story.id, def.id);

function showPerson(around: Around, key: string): void {
  const go = () => {
    becomePlayer(key);
    news.refresh();
    // The address holds a secret, so it does not stay in the history
    location.replace(listHash(around));
  };
  if (key === playerKey()) go();
  else around.stage.show(personScreen(listHash(around), go), t("online.title"));
}

function showLobby(around: Around): void {
  const { story, def, stage } = around;
  let open: readonly GameInfo[] | null = [];
  let latest: News = news.latest();
  const update = () => {
    const { games, offline } = latest;
    screen.update({
      games: games && linesOf(around, games),
      open: open?.filter(({ setup }) => readSetup(around, setup)).map((game) => lineOf(around, game)) ?? null,
      offline,
    });
  };
  const lookForOpen = async () => {
    const answer = await server.open();
    if (answer.ok) open = answer.body.games;
    else if (answer.reason === "password") open = null;
    if (stage.isOpen()) update();
  };
  const row = recommendRow(
    "",
    async () => {
      const url = (await homeOf()) + personHash(story.id, def.id, playerKey());
      const outcome = await passOn({ title: t("online.title"), text: t("online.elsewhereText"), url });
      return outcome === "failed" ? new URL(url) : outcome;
    },
    t("online.elsewhereSend"),
  );
  const screen = lobby({ back: "#", create: onlineHash(story.id, def.id, NEW_GAME) }, personBox(row), {
    onRemove(id) {
      void server.leave(id).then(() => news.refresh());
    },
    onCode(code) {
      location.hash = onlineHash(story.id, def.id, code.toLowerCase());
    },
    onPassword(password) {
      writeSetting("password", password);
      void lookForOpen();
    },
  });
  stage.show(screen.element, t("online.title"));
  update();
  void lookForOpen();
  const stop = news.watch((next) => {
    latest = next;
    update();
  });
  // Others begin games as well, and time goes by
  const timer = setInterval(() => void lookForOpen(), 15_000);
  stage.onLeave(() => {
    stop();
    clearInterval(timer);
  });
}

/** "localhost" means another computer everywhere else: from there the address in the home network has to do. */
async function homeOf(): Promise<string> {
  const { hostname, origin, pathname } = location;
  if (!/^(?:localhost|127\.|\[::1\])/.test(hostname)) return origin + pathname;
  const about = await server.about();
  return (about.ok && about.body.addresses[0]) || origin + pathname;
}

async function openGame(around: Around, id: string): Promise<void> {
  const { stage } = around;
  const answer = await server.read(id);
  if (!stage.isOpen()) return;
  const say = (text: string, again = false) =>
    stage.show(
      noticeScreen(
        listHash(around),
        t("online.title"),
        text,
        ...(again ? [button(t("online.tryAgain"), () => void openGame(around, id), "primary")] : []),
      ),
      t("online.title"),
    );
  if (!answer.ok) return say(refusedText(answer.reason), answer.reason === "offline");
  const { game } = answer.body;
  const setup = readSetup(around, game.setup);
  if (!setup) return say(t("online.status.broken"));
  if (game.me < 0) return showSetup(around, { id, setup, name: game.seats[0]?.name ?? "" }, null);
  if (game.seats.length < 2) return showWaiting(around, game, setup);
  if (!openOnlineBattle(around, answer.body, setup, () => void openGame(around, id)))
    say(t("online.status.broken"));
}

const hostOf = ({ party }: Setup, name: string): Host => ({
  name: name || t("online.nobody"),
  faction: party.faction,
  order: party.order,
});

function showWaiting(around: Around, game: GameInfo, setup: Setup): void {
  const { story, def, stage } = around;
  const own = game.seats[0]?.name ?? "";
  const onShare = async () => {
    const url = (await homeOf()) + onlineHash(story.id, def.id, game.id);
    const text = t("online.inviteText", { place: storyText(story.texts, `map.${setup.terms.place}`) });
    const outcome = await passOn({ title: t("online.title"), text, url, copy: `${text} ${url}` });
    return outcome === "failed" ? new URL(url) : outcome;
  };
  const screen = waitingRoom({
    back: listHash(around),
    code: game.id,
    share: recommendRow("", onShare, t("online.invite")),
    terms: termsOf(story, setup.terms, hostOf(setup, own)),
  });
  stage.show(screen, t("online.title"));
  stage.onLeave(
    news.watch(({ games }) => {
      const now = games?.find(({ id }) => id === game.id);
      if (now && now.seats.length > 1) void openGame(around, game.id);
    }),
  );
}

/** Also here, because a browser may forbid storage. */
let chosen: unknown = null;
let called: string | null = null;

function remembered(): unknown {
  try {
    chosen ??= JSON.parse(readSetting("versus") ?? "null");
  } catch {
    // Begins with the first of everything
  }
  return chosen;
}

/** `guest`: into the game of somebody else, on their terms. */
function showSetup(
  around: Around,
  guest: { readonly id: string; readonly setup: Setup; readonly name: string } | null,
  problem: string | null,
): void {
  const { story, def, models, stage } = around;
  const host = guest && hostOf(guest.setup, guest.name);
  called ??= readSetting("playerName") ?? "";
  const usual = readFreeChoice(story, def, remembered());
  let choice: FreeChoice = usual;
  if (guest && host) {
    // Nobody fights their own faction
    const own = usual.own === host.faction ? usual.other : usual.own;
    const { law: _, ...rest } = usual;
    choice = readFreeChoice(story, def, { ...rest, own, ...guest.setup.terms });
  }
  const again = (text: string | null) => stage.redraw(() => showSetup(around, guest, text));
  const start = async () => {
    const name = (called ?? "").trim();
    writeSetting("playerName", name);
    const { own, army, order, place, size, law } = choice;
    const terms: Terms = guest?.setup.terms ?? { place, size, ...(law !== undefined && { law }) };
    const party: Party = {
      faction: own,
      ...(size === def.custom?.id && army && { army }),
      ...(order !== undefined && { order }),
    };
    const answer = guest
      ? await server.join(guest.id, name, { party })
      : await server.create(name, { story: story.id, ladder: def.id, terms, party });
    if (!stage.isOpen()) return;
    if (!answer.ok) return again(refusedText(answer.reason));
    news.refresh();
    if (guest) return void openGame(around, guest.id);
    location.replace(onlineHash(story.id, def.id, answer.body.game.id));
  };
  let sending = false;
  const screen = versusSetup(
    story,
    def,
    { choice, name: called, host, back: listHash(around), problem },
    ladderPicture(story, models),
    {
      onChange(next) {
        // The terms of others are not what the player likes to play
        const { place, size, law } = usual;
        chosen = guest ? { ...next, place, size, ...(law !== undefined && { law }) } : next;
        writeSetting("versus", JSON.stringify(chosen));
        again(null);
      },
      onName(name) {
        called = name;
      },
      onStart() {
        if (sending) return;
        sending = true;
        start().catch(stage.onError);
      },
    },
  );
  stage.show(screen, t("online.title"));
}

const refusedText = (reason: Refused): string =>
  t(`online.refused.${reason === "stale" || reason === "busy" ? "offline" : reason}`);
