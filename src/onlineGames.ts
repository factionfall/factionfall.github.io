// What the screens of games over the network share: the news, and what the server says about a game in the words of the
// interface. Belongs to the entry point, like online.ts.
import { type Party, readParty, readTerms, type Terms } from "./core/ladderVersus.ts";
import { language, storyText, t } from "./i18n/i18n.ts";
import type { Models } from "./models.ts";
import { gameNews } from "./platform/gameNews.ts";
import { type GameInfo, type Refused, server } from "./platform/server.ts";
import { agoText } from "./platform/today.ts";
import type { LadderDef, StoryPack } from "./story/types.ts";
import type { GameLine } from "./ui/online/lobby.ts";
import { onlineHash } from "./ui/route.ts";

export type OnlineStage = {
  readonly show: (screen: HTMLElement, heading: string) => void;
  /** What to do when the screen now shown goes away. */
  readonly onLeave: (leave: () => void) => void;
  /** False once the player has gone somewhere else. */
  readonly isOpen: () => boolean;
  /** Draws the screen now shown anew, with everybody staying in their place. */
  readonly redraw: (draw: () => void) => void;
  readonly onError: (error: unknown) => void;
};

/** What everything here needs. */
export type Around = {
  readonly story: StoryPack;
  readonly def: LadderDef;
  readonly models: Models | null;
  readonly stage: OnlineStage;
};

/** One for all screens, so that it goes on while they change. */
export const news = gameNews((rev, signal) => server.games(rev, signal));

/** What the one who begins a game settles, as the server keeps it. */
export type Setup = {
  readonly story: string;
  readonly ladder: string;
  readonly terms: Terms;
  readonly party: Party;
};

/** From another player: null unless everything in it is known here. */
export function readSetup({ story, def }: Around, setup: unknown): Setup | null {
  const given = (typeof setup === "object" && setup !== null ? setup : {}) as Record<string, unknown>;
  if (given.story !== story.id || given.ladder !== def.id) return null;
  const terms = readTerms(story, def, given.terms);
  const party = terms && readParty(story, def, terms, given.party);
  return terms && party ? { story: story.id, ladder: def.id, terms, party } : null;
}

const isTurn = ({ seats, over, next, me }: GameInfo) => seats.length > 1 && !over && next === me;
/** Games that the player has opened, and found that the other one begins. */
const notFirst = new Set<string>();
export const othersBegin = (id: string): void => void notFirst.add(id);

/** Nobody has sent anything since the second player came, so the server cannot know whose turn it is. */
const isReady = ({ id, seats, over, next }: GameInfo) =>
  seats.length > 1 && !over && next < 0 && !notFirst.has(id);

export const foeOf = ({ seats, me }: GameInfo): string | null => {
  const foe = seats.find((_, seat) => seat !== me);
  return foe ? foe.name || t("online.nobody") : null;
};

export function lineOf(around: Around, game: GameInfo): GameLine {
  const { story, def } = around;
  const setup = readSetup(around, game.setup);
  const { seats, over, me } = game;
  return {
    id: game.id,
    href: onlineHash(story.id, def.id, game.id),
    foe: foeOf(game),
    place: setup ? storyText(story.texts, `map.${setup.terms.place}`) : "",
    status: !setup
      ? "broken"
      : seats.length < 2
        ? "waiting"
        : over
          ? "over"
          : isReady(game)
            ? "ready"
            : isTurn(game)
              ? "yours"
              : "theirs",
    when: agoText(game.updated, Date.now(), language()),
    foeLeft: seats.some(({ left }, seat) => left && seat !== me),
  };
}

const ORDER = ["yours", "ready", "theirs", "waiting", "over", "broken"];
/** Where the player is needed comes first, and otherwise the latest. */
export const linesOf = (around: Around, games: readonly GameInfo[]): GameLine[] =>
  games.map((game) => lineOf(around, game)).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

/** Those where somebody waits for the player. */
export const waitingIn = (around: Around, games: readonly GameInfo[]): GameLine[] =>
  linesOf(around, games).filter(({ status }) => status === "yours" || status === "ready");

/** Begins the same battle once more, or goes to the one that the other side has begun. Null, or why it does not work. */
export async function rematch({ story, def, stage }: Around, id: string): Promise<Refused | null> {
  // The last move may still be on its way
  for (let tries = 0; ; tries++) {
    const answer = await server.rematch(id);
    if (!stage.isOpen()) return null;
    if (answer.ok) {
      news.refresh();
      location.hash = onlineHash(story.id, def.id, answer.body.game.id);
      return null;
    }
    if (answer.reason !== "stale" || tries === 5) return answer.reason;
    await new Promise((done) => setTimeout(done, 500));
  }
}

/** "(2) Factionfall": seen while another tab is open. */
export function markTab(): void {
  const count = (news.latest().games ?? []).filter((game) => isTurn(game) || isReady(game)).length;
  const plain = document.title.replace(/^\(\d+\) /, "");
  document.title = count > 0 ? `(${count}) ${plain}` : plain;
}
