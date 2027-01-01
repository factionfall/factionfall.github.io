// A story told in battles: what it consists of, without any rule (core/campaign.ts). Its texts are in the pack, see `textsOf` in
// scripts/lib/campaign-checks.mjs.
import type { RealmDef } from "./realm.ts";
import type { BattleDef, BattleSideDef } from "./types.ts";

export type CampaignDef = {
  readonly id: string;
  // Whose colours the company wears. Nobody else in the campaign may fight for it, so it is best one of its own
  readonly faction: string;
  // Everybody who has a name. The company are those who are there from the beginning (`company`) or join later (`joins`)
  readonly people: readonly PersonDef[];
  readonly company: readonly string[];
  readonly acts: readonly ActDef[];
  // The choice that decides how it ends, in the last conversation. Texts "epilogue.<option>", "epilogue.<option>.told" and, for each of the
  // company, "epilogue.<option>.<person>"
  readonly epilogue?: string;
  // How strong enemies may be, in percent of the company as it begins, or of each army that is there from the beginning: as it is for
  // whoever guards a place, and with so many `squads` in a chapter. Checked with the pack, the rules do not know it. Missing = no limit
  readonly limits?: { readonly usual: number; readonly boss: number; readonly squads: number };
  // Goals to reach, each once and kept for good, also when the story begins anew. Text: "badge.<id>". Missing = none
  readonly badges?: readonly CampaignBadgeDef[];
};
export type CampaignBadgeDef = {
  readonly id: string;
  // As in `BadgeDef`
  readonly grade?: 1 | 2 | 3;
  readonly goal:
    | { readonly of: "act"; readonly act: string }
    // One of the options of `epilogue`. Its name stays hidden until then
    | { readonly of: "ending"; readonly option: string }
    // Any ending, without ever going below this level
    | { readonly of: "level"; readonly least: "easy" | "normal" | "hard" | "hardest" }
    // So many at once on the map
    | { readonly of: "settlements"; readonly count: number };
};
// Texts "person.<id>" and, for the company, "person.<id>.about"
export type PersonDef = {
  readonly id: string;
  // Whose colours they wear in a conversation
  readonly faction: string;
  // How they look, and how they begin if they belong to the company
  readonly unit: string;
};
// Text "act.<id>"
export type ActDef = {
  readonly id: string;
  // So many of the chapters, in any order. Missing: all of them, one after the other
  readonly visits?: number;
  // Instead: armies are raised on a map, and the act is over with the last of its `columns`
  readonly realm?: RealmDef;
  // Told as soon as the act begins. Texts "line.<act>.before.<number>"
  readonly before?: TalkDef;
  readonly chapters: readonly ChapterDef[];
  // Told as soon as so many of the chapters are won, whichever they are, and at the latest when the enemy of a `realm` is there. Texts "line.<act>.turn.<number>".
  // tallies: from then on the campaign counts whom the company routs (`tallied`). Text "act.<act>.tally", with {count}
  readonly turn?: { readonly after: number; readonly talk: TalkDef; readonly tallies?: true };
};
// Something that was done before
export type ConditionDef =
  | { readonly choice: string; readonly is: string }
  // Of an act with `visits`: this chapter is the first in the list that was left out
  | { readonly left: string };
// Texts "chapter.<id>" and "chapter.<id>.aim": what it is about, in one or two sentences
export type ChapterDef = {
  readonly id: string;
  readonly battle: ChapterBattleDef;
  readonly before?: TalkDef;
  readonly after?: TalkDef;
  // Afterwards at the fire, for whoever wants to listen
  readonly fire?: TalkDef;
  // Something said in the middle of the battle, as soon as this round begins, from the second on. Text "remark.<chapter>.<number>", from 1.
  // Whoever has fallen says nothing. `helped`: only if somebody of `allies` is on their way
  readonly remarks?: readonly { readonly round: number; readonly who: string; readonly helped?: true }[];
  // One army of a `realm` fights instead of the company, all of it of one people. Of the attackers only their places count then, and
  // whoever is no member of the company comes along. Every chapter in an act with a realm is one of these
  readonly band?: true;
  // Stronger than usual (`limits`), and everybody is told before
  readonly boss?: true;
  // Of the attackers by `who`: they fight even if they are hurt
  readonly needs?: readonly string[];
  // One more defender for each chapter of the act that is won already, in this order: the company has grown as well
  readonly more?: BattleSideDef["squads"];
  // Other defenders: the first whose condition holds. If none does, those of the battle
  readonly instead?: readonly { readonly when: ConditionDef; readonly defender: BattleSideDef }[];
  // Of the defenders only one for `every` so many whom the company has routed (`tallies`), but at least so many
  readonly tallied?: { readonly least: number; readonly every: number };
  // They come to the company's aid when this round begins, in the middle of the edge. Not on boards with reserves of their own
  readonly allies?: { readonly round: number; readonly squads: readonly AllyDef[] };
  // After the victory
  readonly joins?: readonly string[];
  // After the victory each of them chooses what to become next (`evolves` of the unit)
  readonly rises?: readonly string[];
};
// `who` of a squad: somebody of `people`. Whoever belongs to the company comes as what they have become
export type ChapterBattleDef = Omit<BattleDef, "id" | "practice" | "puzzle" | "guide">;
export type AllyDef = { readonly unit: string; readonly who?: string; readonly when?: ConditionDef };
// Text of each line: "line.<chapter>.<before|after|fire>.<number>", from 1
export type TalkDef = {
  readonly lines: readonly LineDef[];
  // At the end, and it cannot be skipped. Texts "choice.<id>" and "choice.<id>.<option>"
  readonly choice?: ChoiceDef;
};
export type ChoiceDef = {
  readonly id: string;
  readonly options: readonly string[];
  // An option that is closed unless at least so many of these hold. Text "choice.<id>.<option>.closed": why
  readonly needs?: Readonly<Record<string, { readonly least: number; readonly of: readonly ConditionDef[] }>>;
};
export type LineDef = {
  // Null: nobody says it, it is told
  readonly who: string | null;
  readonly when?: ConditionDef;
};
