// Which screen is open stands in the address: "#story=<id>", with "&battle=<id>" for one of its battles or "&practice="
// for the list of practice battles, "&puzzles=" for that of the puzzles, "&watch=" for battles from a file, "&book=" for what can be looked up, "&riddle=<code>" for a puzzle that somebody has passed on or "&riddle=today" for that of the day, "&world=<id>" for a world map, "&save=<id>" for a game on one, "&saves=" for the
// list of them, "&campaign=<id>" for a story told in battles, "&ladder=<id>" for the army of one of its ladders and "&fight=<id>" for the next battle there, "&free=<id>" for a
// battle outside of it, "&daily=<id>" for the battle of the day, "&onslaught=<id>" for the waves, "&challenge=<id>&code=<text>" for a battle passed on by a friend, "&online=<id>" for the
// games over the network with the armies of a ladder, there "&game=<code>" for one of them or "&game=new", and "&me=<key>" to be the
// same person as on another device, or nothing for the title. So the back button of browser
// and phone works, and a reload stays where the player was.
export const storyHash = (id: string): string => `#${new URLSearchParams({ story: id })}`;

export const storyFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("story");

export const battleHash = (story: string, battle: string): string =>
  `#${new URLSearchParams({ story, battle })}`;

export const battleFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("battle");

export const practiceHash = (story: string): string => `#${new URLSearchParams({ story, practice: "" })}`;

export const isPractice = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("practice");

export const puzzlesHash = (story: string): string => `#${new URLSearchParams({ story, puzzles: "" })}`;

export const isPuzzles = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("puzzles");

export const campaignHash = (story: string, campaign: string): string =>
  `#${new URLSearchParams({ story, campaign })}`;

export const campaignFrom = (hash: string): string | null =>
  new URLSearchParams(hash.slice(1)).get("campaign");

/** Everything to look up. */
export const bookHash = (story: string): string => `#${new URLSearchParams({ story, book: "" })}`;

export const isBook = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("book");

/** Where the file of a battle is opened. */
export const watchHash = (story: string): string => `#${new URLSearchParams({ story, watch: "" })}`;

export const isWatch = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("watch");

/** Where puzzles are built. */
export const benchHash = (story: string): string => `#${new URLSearchParams({ story, bench: "" })}`;

export const isBench = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("bench");

/** In place of a code: the puzzle of the day. That of an earlier one stands there as "2026-12-28". */
export const TODAY = "today";

/** A puzzle that somebody has built. */
export const riddleHash = (story: string, riddle: string): string =>
  `#${new URLSearchParams({ story, riddle })}`;

export const riddleFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("riddle");

export const worldHash = (story: string, world: string): string =>
  `#${new URLSearchParams({ story, world })}`;

export const worldFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("world");

export const saveHash = (story: string, save: string): string => `#${new URLSearchParams({ story, save })}`;

export const saveFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("save");

export const savesHash = (story: string): string => `#${new URLSearchParams({ story, saves: "" })}`;

export const isSaves = (hash: string): boolean => new URLSearchParams(hash.slice(1)).has("saves");

export const ladderHash = (story: string, ladder: string): string =>
  `#${new URLSearchParams({ story, ladder })}`;

export const ladderFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("ladder");

export const fightHash = (story: string, fight: string): string =>
  `#${new URLSearchParams({ story, fight })}`;

export const fightFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("fight");

export const freeHash = (story: string, free: string): string => `#${new URLSearchParams({ story, free })}`;

export const freeFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("free");

export const dailyHash = (story: string, daily: string): string =>
  `#${new URLSearchParams({ story, daily })}`;

export const dailyFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("daily");

export const onslaughtHash = (story: string, onslaught: string): string =>
  `#${new URLSearchParams({ story, onslaught })}`;

export const onslaughtFrom = (hash: string): string | null =>
  new URLSearchParams(hash.slice(1)).get("onslaught");

export const challengeHash = (story: string, challenge: string, code: string): string =>
  `#${new URLSearchParams({ story, challenge, code })}`;

export const challengeFrom = (hash: string): string | null =>
  new URLSearchParams(hash.slice(1)).get("challenge");

export const codeFrom = (hash: string): string => new URLSearchParams(hash.slice(1)).get("code") ?? "";

/** Without a ladder: the first that has free battles. */
export const onlineHash = (story: string, online = "", game?: string): string =>
  `#${new URLSearchParams({ story, online, ...(game !== undefined && { game }) })}`;

/** Codes of games are longer. */
export const NEW_GAME = "new";

export const personHash = (story: string, online: string, me: string): string =>
  `#${new URLSearchParams({ story, online, me })}`;

/** Whoever scans it may come in: with the password of a server, or without if it has none. */
export const enterHash = (password: string): string => `#${new URLSearchParams({ enter: password })}`;

export const enterFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("enter");

/** The settings of a server, with the key that only its own window shows. */
export const serverHash = (owner: string): string => `#${new URLSearchParams({ server: owner })}`;

export const serverFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("server");

export const onlineFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("online");

export const gameFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("game");

export const personFrom = (hash: string): string | null => new URLSearchParams(hash.slice(1)).get("me");
