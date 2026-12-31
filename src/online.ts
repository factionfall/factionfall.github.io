// Games over the network: the list, a new one, an invitation, and the way into the battle. Fetched only if a server of
// ours has delivered the page. Belongs to the entry point, like freeBattle.ts.
import { type FreeChoice, readFreeChoice } from "./core/ladderFree.ts";
import type { Party, Terms } from "./core/ladderVersus.ts";
import { storyText, t } from "./i18n/i18n.ts";
import { ladderPicture } from "./ladder.ts";
import { openOnlineBattle } from "./onlineBattle.ts";
import {
  type Around,
  lineOf,
  linesOf,
  markTab,
  news,
  readSetup,
  rematch,
  type Setup,
} from "./onlineGames.ts";
import type { News } from "./platform/gameNews.ts";
import { passOn } from "./platform/passOn.ts";
import { becomePlayer, type GameInfo, playerKey, type Refused, server } from "./platform/server.ts";
import { readSetting, writeSetting } from "./platform/settings.ts";
import { button } from "./ui/button.ts";
import { el } from "./ui/el.ts";
import { lobby, noticeScreen, personBox, personScreen } from "./ui/online/lobby.ts";
import { type Host, termsOf, versusSetup, waitingRoom } from "./ui/online/versusSetup.ts";
import { qrImage } from "./ui/qrImage.ts";
import { recommendRow } from "./ui/recommendRow.ts";
import { gameFrom, NEW_GAME, onlineHash, personFrom, personHash, serverHash } from "./ui/route.ts";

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
  /** The player has just typed in a password. */
  let asked = false;
  let wrong: "password" | "tries" | null = null;
  const update = () => {
    const { games, offline } = latest;
    screen.update({
      games: games && linesOf(around, games),
      open: open?.filter(({ setup }) => readSetup(around, setup)).map((game) => lineOf(around, game)) ?? null,
      offline,
      wrong: wrong && t(wrong === "tries" ? "online.refused.tries" : "online.wrongPassword"),
    });
  };
  const lookForOpen = async () => {
    const answer = await server.open();
    if (answer.ok) open = answer.body.games;
    else if (answer.reason === "password" || answer.reason === "tries") {
      open = null;
      // A wrong one sent again and again would use up all tries
      if (asked) wrong = answer.reason;
      asked = false;
      writeSetting("password", "");
    }
    if (stage.isOpen()) update();
  };
  const mine = async () => (await homeOf()) + personHash(story.id, def.id, playerKey());
  const row = recommendRow(
    "",
    async () => {
      const url = await mine();
      const outcome = await passOn({ title: t("online.title"), text: t("online.elsewhereText"), url });
      return outcome === "failed" ? new URL(url) : outcome;
    },
    t("online.elsewhereSend"),
  );
  const owner = readSetting("serverKey");
  const links = {
    back: "#",
    create: onlineHash(story.id, def.id, NEW_GAME),
    settings: owner && isHere(location.hostname) ? serverHash(owner) : null,
  };
  const screen = lobby(links, personBox(row, codeOf(mine())), {
    onRemove(id) {
      void server.leave(id).then(() => news.refresh());
    },
    onRematch(id) {
      void rematch(around, id).then((reason) => {
        if (reason)
          stage.show(
            noticeScreen(listHash(around), t("online.rematch"), t("online.rematchNot")),
            t("online.title"),
          );
      });
    },
    onCode(code) {
      location.hash = onlineHash(story.id, def.id, code.toLowerCase());
    },
    onPassword(password) {
      writeSetting("password", password);
      asked = true;
      wrong = null;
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

const isHere = (hostname: string): boolean => /^(?:localhost$|127\.|\[::1\])/.test(hostname);

/** "localhost" means another computer everywhere else: from there the address in the home network has to do. */
async function homeOf(): Promise<string> {
  const { hostname, origin, pathname } = location;
  if (!isHere(hostname)) return origin + pathname;
  const about = await server.about();
  return (about.ok && about.body.addresses[0]) || origin + pathname;
}

/** For whoever sits beside the player: a camera is quicker than a message. */
function codeOf(link: Promise<string>): HTMLElement {
  const place = el("div");
  void link.then((known) => place.replaceChildren(...qrImage(known)));
  return place;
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
  const invitation = homeOf().then((home) => home + onlineHash(story.id, def.id, game.id));
  const onShare = async () => {
    const url = await invitation;
    const text = t("online.inviteText", { place: storyText(story.texts, `map.${setup.terms.place}`) });
    const outcome = await passOn({ title: t("online.title"), text, url, copy: `${text} ${url}` });
    return outcome === "failed" ? new URL(url) : outcome;
  };
  const screen = waitingRoom({
    back: listHash(around),
    code: game.id,
    share: recommendRow("", onShare, t("online.invite")),
    scan: codeOf(invitation),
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

function remembered(): object {
  try {
    chosen ??= JSON.parse(readSetting("versus") ?? "null");
  } catch {
    // Begins with the first of everything
  }
  return typeof chosen === "object" && chosen !== null ? chosen : {};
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
  const usual = readFreeChoice(story, def, { ...remembered(), opponent: "human" });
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
    const terms: Terms = guest?.setup.terms ?? {
      ...{ place, size, even: true },
      ...(law !== undefined && { law }),
    };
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

function refusedText(reason: Refused): string {
  switch (reason) {
    case "stale":
    case "busy":
      return t("online.refused.offline");
    // Only about the settings
    case "notHere":
    case "needsPassword":
    case "address":
    case "games":
      return t("online.refused.broken");
    default:
      return t(`online.refused.${reason}`);
  }
}
