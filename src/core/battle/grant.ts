// Ground with a gift in it (GAME_DESIGN §6): whoever comes to rest there takes it along, and nobody can take it a second time.
import type { GrantDef } from "../../story/types.ts";
import type { BattleEvent } from "../commands.ts";
import { type Hex, hexKey } from "../hex.ts";
import { type Rules, terrainDef } from "../rules.ts";
import { type BattleState, changeSquad, type Squad } from "./state.ts";

/** What a squad would get if it came to rest on this hex. Null: nothing, or it has as much already, and the gift stays. */
export function grantAt(
  rules: Rules,
  { board }: BattleState,
  hex: Hex,
  { shield, boost, ward }: Pick<Squad, "shield" | "boost" | "ward">,
): GrantDef | null {
  const field = board[hexKey(hex)];
  const grants = field && terrainDef(rules, field.terrain).grants;
  if (!grants) return null;
  switch (grants.use) {
    case "shield":
      return shield < grants.amount ? grants : null;
    case "rouse":
      return boost < grants.percent ? grants : null;
    case "ward":
      return ward < grants.hits ? grants : null;
  }
}

/** The same events as if somebody else had done it, so the display needs nothing new. */
export function granted(
  battle: BattleState,
  { id }: Squad,
  grants: GrantDef,
): { readonly battle: BattleState; readonly event: BattleEvent } {
  const both = { squad: id, target: id };
  switch (grants.use) {
    case "shield":
      return {
        battle: changeSquad(battle, id, { shield: grants.amount }),
        event: { type: "squadShielded", ...both, shield: grants.amount },
      };
    case "rouse":
      return {
        battle: changeSquad(battle, id, { boost: grants.percent }),
        event: { type: "squadRoused", ...both, percent: grants.percent },
      };
    case "ward":
      return {
        battle: changeSquad(battle, id, { ward: grants.hits }),
        event: { type: "squadWarded", ...both, hits: grants.hits },
      };
  }
}
