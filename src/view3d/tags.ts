// What stands above the head of a squad: health, signs, and what the chosen command would do to it.
import { isCaptain } from "../core/battle/captain.ts";
import { LOST } from "../core/battle/sink.ts";
import type { Squad } from "../core/battle/state.ts";
import { isBearer, isEscorted } from "../core/battle/task.ts";
import type { Theme } from "../story/types.ts";
import type { BattlePicture, BattleSceneOptions } from "../view/BattleScene.ts";
import type { UnitLook, UnitLooks } from "../view/tokens.ts";
import type { TagText } from "./labels.ts";

type Change = NonNullable<BattlePicture["preview"]>["health"][number];

export function tagText(
  {
    theme,
    units,
    might,
  }: { readonly theme: Theme; readonly units: UnitLooks; readonly might: BattleSceneOptions["might"] },
  { battle, healed }: Pick<BattlePicture, "battle" | "healed">,
  squad: Squad,
  change: Change | null,
): TagText {
  const most = units.get(squad.unit)?.health ?? squad.health;
  const signs = [
    isCaptain(battle, squad) ? "♛" : "",
    isEscorted(battle, squad) || isBearer(battle, squad) ? "⚑" : "",
    squad.shield > 0 ? `⛨${squad.shield}` : "",
    squad.ward > 0 ? `❖${squad.ward}` : "",
    gatheringText(squad, units.get(squad.unit)),
    squad.poison ? "☠" : "",
    squad.swarm > 0 ? "🐝" : "",
    squad.sunk > 0 ? `⤓${squad.sunk}/${LOST}` : "",
    squad.weapon ? `${squad.weapon.harm > 0 ? "♨" : "❄"}${squad.weapon.attacks}` : "",
    squad.stun === "coming" ? "✷" : "",
    squad.defending ? "⛊" : "",
    healed.some(({ q, r }) => q === squad.hex.q && r === squad.hex.r) ? "✚" : "",
  ];
  return {
    side: squad.side,
    colour: theme.factions[battle.sides[squad.side]]?.colour ?? theme.colours.muted,
    health: squad.health,
    full: squad.health / most,
    after: change && [change.after[0] / most, change.after[1] / most],
    stars: "✦".repeat(units.get(squad.unit)?.tier ?? 0),
    might: might(battle, squad),
    signs: signs.filter(Boolean).join(" "),
    forecast: change && changeText(change.before, change.after),
    active: squad.id === battle.active && !battle.winner,
  };
}

type Force = Pick<Squad, "boost" | "charge">;
type Gathers = Pick<UnitLook, "charge"> | undefined;

/** Percent on top of the next attack. */
export const forceIn = ({ boost, charge }: Force, look: Gathers): number =>
  boost + (look?.charge && charge >= look.charge.turns ? look.charge.percent : 0);

/** "↯1/3": how far it has got with gathering force. Once it has all of it, the number beside the health says what that does. */
export const gatheringText = ({ charge }: Force, look: Gathers): string =>
  look?.charge ? `↯${charge}/${look.charge.turns}` : "";

/** "−7–9 ✕?": loses 7 to 9 health and may be routed. */
export function changeText(before: number, [least, most]: readonly [number, number]): string {
  if (least > before) return `+${least - before}`;
  const loss = least === most ? `${before - least}` : `${before - most}–${before - least}`;
  return `−${loss}${least > 0 ? "" : most > 0 ? " ✕?" : " ✕"}`;
}
