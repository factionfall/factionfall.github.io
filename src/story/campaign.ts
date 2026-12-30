// A story told in battles: what it consists of, without any rule (core/campaign.ts). Its texts are in the pack, see `textsOf` in
// scripts/lib/campaign-checks.mjs.
import type { BattleDef } from "./types.ts";

export type CampaignDef = {
  readonly id: string;
  // Whose colours the company wears. Nobody else in the campaign may fight for it, so it is best one of its own
  readonly faction: string;
  // Everybody who has a name. The company are those who are there from the beginning (`company`) or join later (`joins`)
  readonly people: readonly PersonDef[];
  readonly company: readonly string[];
  readonly acts: readonly ActDef[];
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
  readonly chapters: readonly ChapterDef[];
};
// Texts "chapter.<id>" and "chapter.<id>.aim": what it is about, in one or two sentences
export type ChapterDef = {
  readonly id: string;
  readonly battle: ChapterBattleDef;
  readonly before?: TalkDef;
  readonly after?: TalkDef;
  // Afterwards at the fire, for whoever wants to listen
  readonly fire?: TalkDef;
  // Something said in the middle of the battle, as soon as this round begins, from the second on. Text "remark.<chapter>.<number>", from 1
  readonly remarks?: readonly { readonly round: number; readonly who: string }[];
  // Of the attackers by `who`: they fight even if they are hurt
  readonly needs?: readonly string[];
  // After the victory
  readonly joins?: readonly string[];
  // After the victory each of them chooses what to become next (`evolves` of the unit)
  readonly rises?: readonly string[];
};
// `who` of a squad: somebody of `people`. Whoever belongs to the company comes as what they have become
export type ChapterBattleDef = Omit<BattleDef, "id" | "practice" | "puzzle" | "guide">;
// Text of each line: "line.<chapter>.<before|after|fire>.<number>", from 1
export type TalkDef = {
  readonly lines: readonly LineDef[];
  // At the end, and it cannot be skipped. Texts "choice.<id>" and "choice.<id>.<option>"
  readonly choice?: { readonly id: string; readonly options: readonly string[] };
};
export type LineDef = {
  // Null: nobody says it, it is told
  readonly who: string | null;
  // Only if that was chosen before
  readonly when?: { readonly choice: string; readonly is: string };
};
