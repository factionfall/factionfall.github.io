// One open question to the server for all games of this person, however many screens want to know: it answers as soon as
// something changes in any of them.
import type { Answer, GameInfo } from "./server.ts";

export type News = {
  /** Null until the server has answered for the first time. */
  readonly games: readonly GameInfo[] | null;
  /** The server does not answer at the moment. */
  readonly offline: boolean;
};

export type NewsSource = {
  readonly latest: () => News;
  /** Comes at once with what is known, and then with every change. Returns the function that ends it. */
  readonly watch: (listener: (news: News) => void) => () => void;
  /** Asks anew, because this page has just changed something itself. */
  readonly refresh: () => void;
};

type Ask = (
  rev: number | undefined,
  signal: AbortSignal,
) => Promise<Answer<{ readonly rev: number; readonly games: readonly GameInfo[] }>>;

const wait = (milliseconds: number) => new Promise<void>((done) => setTimeout(done, milliseconds));

export function gameNews(ask: Ask, pause: (milliseconds: number) => Promise<void> = wait): NewsSource {
  const listeners = new Set<(news: News) => void>();
  let news: News = { games: null, offline: false };
  let rev: number | undefined;
  let running: AbortController | null = null;

  const tell = (next: News) => {
    news = next;
    for (const listener of [...listeners]) listener(news);
  };

  const run = async (mine: AbortController) => {
    let failed = 0;
    while (running === mine) {
      const answer = await ask(rev, mine.signal);
      if (running !== mine) return;
      if (answer.ok) {
        failed = 0;
        const changed = rev !== answer.body.rev || news.offline;
        rev = answer.body.rev;
        if (changed) tell({ games: answer.body.games, offline: false });
        // Should a server answer at once each time, this must not become a storm
        await pause(200);
      } else {
        if (!news.offline) tell({ ...news, offline: true });
        await pause(Math.min(15_000, 1000 * 2 ** failed++));
      }
    }
  };
  const begin = () => {
    running?.abort();
    running = new AbortController();
    void run(running);
  };

  return {
    latest: () => news,
    watch(listener) {
      listeners.add(listener);
      if (!running) begin();
      if (news.games || news.offline) listener(news);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        running?.abort();
        running = null;
      };
    },
    refresh() {
      rev = undefined;
      if (running) begin();
    },
  };
}
