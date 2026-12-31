// Badges of a campaign: read off how far it has come, so nothing has to be counted along the way.
import type { CampaignBadgeDef, CampaignDef } from "../story/campaign.ts";
import { type CampaignState, endingOf, nowIn } from "./campaign.ts";
import type { Badges } from "./ladderBadges.ts";
import { DIFFICULTIES } from "./state.ts";

function reached(def: CampaignDef, state: CampaignState, { goal }: CampaignBadgeDef): boolean {
  switch (goal.of) {
    case "act": {
      const now = nowIn(def, state)?.act;
      const index = def.acts.findIndex(({ id }) => id === goal.act);
      return !now || def.acts.findIndex(({ id }) => id === now) > index;
    }
    case "ending":
      return endingOf(def, state) === goal.option;
    case "level":
      return (
        endingOf(def, state) !== null &&
        DIFFICULTIES.indexOf(state.difficulty) >= DIFFICULTIES.indexOf(goal.least)
      );
    case "settlements":
      return (state.realm?.settlements.length ?? 0) >= goal.count;
  }
}

/** What there is to have now and was not there before. */
export const newCampaignBadges = (
  def: CampaignDef,
  has: Badges,
  state: CampaignState,
): readonly CampaignBadgeDef[] =>
  (def.badges ?? []).filter((badge) => !Object.hasOwn(has, badge.id) && reached(def, state, badge));
