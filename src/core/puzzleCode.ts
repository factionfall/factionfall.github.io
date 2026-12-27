// A puzzle that somebody has built, as a text that fits into an address (GAME_DESIGN §6). No server knows of it. What comes back from an
// address can be anything: it is read, checked, written anew, and has to be the same then.
import type { LadderDef } from "../story/types.ts";
import type { Side } from "./battle/state.ts";
import {
  COLUMNS,
  type DraftSide,
  type DraftSquad,
  HEIGHTS,
  MOST,
  type PuzzleDraft,
  ROWS,
  settled,
} from "./puzzleDraft.ts";
import { obstacleDef, type Rules, terrainDef, unitDef } from "./rules.ts";

/** Of the text. Old links must stay readable, or be refused. */
const VERSION = "1";
const PLACES = COLUMNS * ROWS;
/** One for each kind of ground in each height: never more than there are places. */
const SIGNS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Longer than any draft could be. */
const LONGEST = 4000;

export const puzzleCode = (rules: Rules, draft: PuzzleDraft): string =>
  [...partsOf(rules, draft), printOf(rules, draft)].join(".");

/** Ids of units have dots, which separate the parts here. Nothing that a messenger could take for bold or a link that ends there. */
const written = (id: string) => id.replaceAll(".", "--");
const read = (text: string) => text.replaceAll("--", ".");

function partsOf(rules: Rules, { fields, obstacles, sides }: PuzzleDraft): string[] {
  const nameOf = ({ terrain, height }: PuzzleDraft["fields"][number]) => `${height}${written(terrain)}`;
  const kinds = [...new Set(fields.map(nameOf))];
  const squad = ({ unit, at, health }: DraftSquad) =>
    `${at}-${health === unitDef(rules, unit).health ? "" : health}-${written(unit)}`;
  const side = ({ faction, squads }: DraftSide) => [faction, squads.map(squad).join("_")];
  return [
    VERSION,
    kinds.join("_"),
    fields.map((field) => SIGNS.charAt(kinds.indexOf(nameOf(field)))).join(""),
    Object.entries(obstacles)
      .map(([at, id]) => `${at}-${written(id)}`)
      .join("_"),
    ...side(sides.attacker),
    ...side(sides.defender),
  ];
}

/** `same`: false if a fighter, ground or obstacle in it has changed since, so perhaps it cannot be solved any more. */
export function readPuzzle(
  rules: Rules,
  def: LadderDef,
  code: string,
): { readonly draft: PuzzleDraft; readonly same: boolean } | null {
  if (code.length > LONGEST) return null;
  const parts = code.split(".");
  const print = parts.pop();
  const [, names = "", ground = "", things = "", own = "", squads = "", other = "", foes = ""] = parts;
  const kinds = names.split("_").map((name) => ({
    height: Number(name.charAt(0)),
    terrain: read(name.slice(1)),
  }));
  const fields = [...ground].flatMap((sign) => kinds[SIGNS.indexOf(sign)] ?? []);
  const obstacles = listOf(things).map((thing) => {
    const [at = "", ...id] = thing.split("-");
    return [Number(at), read(id.join("-"))] as const;
  });
  const attacker = readSide(rules, def, "attacker", own, squads);
  const defender = readSide(rules, def, "defender", other, foes);
  if (!attacker || !defender || own === other || fields.length !== PLACES) return null;
  if (!fields.every(({ terrain, height }) => height < HEIGHTS && has(rules.terrain, terrain))) return null;
  if (!obstacles.every(([at, id]) => isPlace(at) && has(rules.obstacles ?? [], id))) return null;
  const places = [
    ...obstacles.map(([at]) => at),
    ...[...attacker.squads, ...defender.squads].map(({ at }) => at),
  ];
  if (new Set(places).size !== places.length) return null;
  const draft = settled(rules, {
    ...{ fields, obstacles: Object.fromEntries(obstacles) },
    sides: { attacker, defender },
  });
  if (partsOf(rules, draft).join(".") !== parts.join(".")) return null;
  return { draft, same: printOf(rules, draft) === print };
}

function readSide(rules: Rules, def: LadderDef, side: Side, faction: string, list: string): DraftSide | null {
  const army = Object.hasOwn(def.armies, faction) ? def.armies[faction] : undefined;
  const squads = listOf(list).map((text) => {
    const [at = "", health = "", ...id] = text.split("-");
    return { at: Number(at), health, unit: read(id.join("-")) };
  });
  if (!army || squads.length > MOST[side]) return null;
  const whole: DraftSquad[] = [];
  for (const { at, health, unit } of squads) {
    if (!isPlace(at) || !army.includes(unit)) return null;
    const full = unitDef(rules, unit).health;
    const left = health === "" ? full : Number(health);
    if (!Number.isInteger(left) || left < 1 || left > full) return null;
    whole.push({ unit, at, health: left });
  }
  return { faction, squads: whole };
}

const listOf = (text: string): readonly string[] => (text === "" ? [] : text.split("_"));
const isPlace = (at: number): boolean => Number.isInteger(at) && at >= 0 && at < PLACES;
const has = (list: readonly { readonly id: string }[], id: string): boolean =>
  list.some((entry) => entry.id === id);

/** What everybody and everything in it can do. */
function printOf(rules: Rules, { fields, obstacles, sides }: PuzzleDraft): string {
  const units = [...sides.attacker.squads, ...sides.defender.squads].map(({ unit }) => unitDef(rules, unit));
  const ground = [...new Set(fields.map(({ terrain }) => terrain))].map((id) => terrainDef(rules, id));
  const things = Object.values(obstacles).map((id) => obstacleDef(rules, id));
  let print = 0;
  for (const letter of JSON.stringify([units, ground, things]))
    print = (Math.imul(print, 31) + letter.charCodeAt(0)) >>> 0;
  return print.toString(36);
}
