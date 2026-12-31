// A campaign that has just reached its map, as the game keeps it in the setting `campaign`, for scripts that look at that screen.
/** The second act of the campaign, a map: the first act is won, and everything there was to say has been heard. */
const ACT_ONE = ["well-quarrel", "cell-door", "blood-for-blood", "torn-page"];
const heard = ACT_ONE.flatMap((id) => ["before", "after", "fire"].map((when) => `${id}.${when}`));
const begun = { campaign: "old-treaty", difficulty: "normal", seed: 1, done: ACT_ONE };
export const onTheMap = JSON.stringify({
  "arena/old-treaty": { ...begun, heard: [...heard, "the-well.before", "the-well.turn"] },
});
