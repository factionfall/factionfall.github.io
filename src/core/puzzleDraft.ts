// A puzzle that somebody builds (GAME_DESIGN §6): a small board, what stands on it, and who fights whom. Every change gives a new
// draft that fits together: whoever cannot stand somewhere any more is gone.
import type { BattleDef, LadderDef, MapDef } from "../story/types.ts";
import { battleGame } from "./battle/fromStory.ts";
import type { Side } from "./battle/state.ts";
import { moveCostOf, type Rules, terrainDef, unitDef } from "./rules.ts";
import type { GameState } from "./state.ts";

export const COLUMNS = 8;
export const ROWS = 6;
export const HEIGHTS = 4;
/** More on one side would be neither small nor a puzzle. */
export const MOST: Readonly<Record<Side, number>> = { attacker: 4, defender: 6 };
export const DRAFT_SIDES: readonly Side[] = ["attacker", "defender"];

/** Places count row by row from 0. */
export type DraftSquad = { readonly unit: string; readonly at: number; readonly health: number };
export type DraftSide = { readonly faction: string; readonly squads: readonly DraftSquad[] };
export type PuzzleDraft = {
  readonly fields: readonly { readonly terrain: string; readonly height: number }[];
  readonly obstacles: Readonly<Record<number, string>>;
  readonly sides: Readonly<Record<Side, DraftSide>>;
};

export function emptyDraft(rules: Rules, def: LadderDef): PuzzleDraft {
  const [own, other] = Object.keys(def.armies);
  const plain = rules.terrain.find(({ moveCost }) => moveCost !== null);
  if (!own || !other || !plain) throw new Error(`"${def.id}" has nothing to build a puzzle from`);
  return {
    fields: Array.from({ length: COLUMNS * ROWS }, () => ({ terrain: plain.id, height: 0 })),
    obstacles: {},
    sides: { attacker: { faction: own, squads: [] }, defender: { faction: other, squads: [] } },
  };
}

/** A puzzle of the story to begin with, null if it has another size, a task or somebody whom nobody can choose. */
export function draftOf(rules: Rules, def: LadderDef, battle: BattleDef): PuzzleDraft | null {
  if (battle.task) return null;
  const map = rules.maps.find(({ id }) => id === battle.map);
  const tokens = map?.rows.map((row) => row.split(" ")) ?? [];
  if (!map || tokens.length !== ROWS || tokens.some((row) => row.length !== COLUMNS)) return null;
  const fields = tokens
    .flat()
    .map((token) => ({ terrain: map.legend[token.charAt(0)] ?? "", height: Number(token.slice(1)) }));
  const side = ({ faction, squads }: BattleDef["attacker"]): DraftSide => ({
    faction,
    squads: squads.map(({ unit, column, row, health }) => ({
      ...{ unit, at: row * COLUMNS + column },
      health: health ?? unitDef(rules, unit).health,
    })),
  });
  const sides = { attacker: side(battle.attacker), defender: side(battle.defender) };
  const known = ({ faction, squads }: DraftSide) =>
    squads.every(({ unit }) => def.armies[faction]?.includes(unit));
  if (!known(sides.attacker) || !known(sides.defender)) return null;
  const obstacles = (map.obstacles ?? []).map(({ obstacle, column, row }) => [
    row * COLUMNS + column,
    obstacle,
  ]);
  return { fields, obstacles: Object.fromEntries(obstacles), sides };
}

export const setGround = (rules: Rules, draft: PuzzleDraft, at: number, terrain: string): PuzzleDraft =>
  settled(rules, {
    ...draft,
    fields: draft.fields.map((field, index) => (index === at ? { ...field, terrain } : field)),
  });

/** One step up, and from the top down again. */
export const raise = (draft: PuzzleDraft, at: number): PuzzleDraft => ({
  ...draft,
  fields: draft.fields.map((field, index) =>
    index === at ? { ...field, height: (field.height + 1) % HEIGHTS } : field,
  ),
});

/** Ground stays, whatever stands on it goes. */
export function clearAt(draft: PuzzleDraft, at: number): PuzzleDraft {
  const { [at]: _, ...obstacles } = draft.obstacles;
  const without = ({ faction, squads }: DraftSide): DraftSide => ({
    faction,
    squads: squads.filter((squad) => squad.at !== at),
  });
  const { attacker, defender } = draft.sides;
  return { ...draft, obstacles, sides: { attacker: without(attacker), defender: without(defender) } };
}

export function putObstacle(rules: Rules, draft: PuzzleDraft, at: number, obstacle: string): PuzzleDraft {
  const free = clearAt(draft, at);
  return settled(rules, { ...free, obstacles: { ...free.obstacles, [at]: obstacle } });
}

/** In place of whatever stood there. Null: this side has as many as it can have. */
export function putSquad(
  rules: Rules,
  draft: PuzzleDraft,
  side: Side,
  squad: DraftSquad,
): PuzzleDraft | null {
  const free = clearAt(draft, squad.at);
  const { faction, squads } = free.sides[side];
  if (squads.length >= MOST[side]) return null;
  const health = Math.max(1, Math.min(squad.health, unitDef(rules, squad.unit).health));
  const sides = { ...free.sides, [side]: { faction, squads: [...squads, { ...squad, health }] } };
  return settled(rules, { ...free, sides });
}

/** Everybody becomes the one with the same role. If the other side has this faction, both change places. */
export function withFaction(
  rules: Rules,
  def: LadderDef,
  draft: PuzzleDraft,
  side: Side,
  faction: string,
): PuzzleDraft {
  const before = draft.sides[side].faction;
  const other = side === "attacker" ? "defender" : "attacker";
  const change = ({ faction: from, squads }: DraftSide, to: string): DraftSide => ({
    faction: to,
    squads: squads.flatMap((squad) => {
      const unit = def.armies[to]?.[def.armies[from]?.indexOf(squad.unit) ?? -1];
      if (unit === undefined) return [];
      // Hurt as much as before, in points: that is what the puzzle is about
      const full = squad.health === unitDef(rules, squad.unit).health;
      const { health } = unitDef(rules, unit);
      return [{ ...squad, unit, health: full ? health : Math.min(health, squad.health) }];
    }),
  });
  const rest = draft.sides[other];
  return settled(rules, {
    ...draft,
    sides: {
      ...draft.sides,
      [side]: change(draft.sides[side], faction),
      [other]: rest.faction === faction ? change(rest, before) : rest,
    },
  });
}

/** Nobody and nothing stands on ground that cannot carry it. */
export function settled(rules: Rules, draft: PuzzleDraft): PuzzleDraft {
  const terrainAt = (at: number) => draft.fields[at]?.terrain ?? "";
  const stay = ({ faction, squads }: DraftSide): DraftSide => ({
    faction,
    squads: squads.filter(({ unit, at }) => moveCostOf(rules, unit, terrainAt(at)) !== null),
  });
  const { attacker, defender } = draft.sides;
  const carried = Object.entries(draft.obstacles).filter(
    ([at]) => terrainDef(rules, terrainAt(Number(at))).moveCost !== null,
  );
  return {
    ...draft,
    obstacles: Object.fromEntries(carried),
    sides: { attacker: stay(attacker), defender: stay(defender) },
  };
}

export const isPlayable = ({ sides }: PuzzleDraft): boolean =>
  sides.attacker.squads.length > 0 && sides.defender.squads.length > 0;

/** The puzzle as a battle. The enemies have no turn, so nobody has to choose a level. */
export function draftGame(rules: Rules, draft: PuzzleDraft): GameState {
  const kinds = [...new Set(draft.fields.map(({ terrain }) => terrain))];
  // One sign for each kind of ground: any will do, as nobody reads this map
  const signOf = (terrain: string) => String.fromCharCode("a".charCodeAt(0) + kinds.indexOf(terrain));
  const map: MapDef = {
    id: "draft",
    legend: Object.fromEntries(kinds.map((terrain) => [signOf(terrain), terrain])),
    rows: Array.from({ length: ROWS }, (_, row) =>
      draft.fields
        .slice(row * COLUMNS, (row + 1) * COLUMNS)
        .map(({ terrain, height }) => `${signOf(terrain)}${height}`)
        .join(" "),
    ),
    obstacles: Object.entries(draft.obstacles).map(([at, obstacle]) => ({
      obstacle,
      ...placeOf(Number(at)),
    })),
  };
  const side = ({ faction, squads }: DraftSide): BattleDef["attacker"] => ({
    faction,
    squads: squads.map(({ unit, at, health }) => ({ unit, health, ...placeOf(at) })),
  });
  const { attacker, defender } = draft.sides;
  const def = { id: "draft", map: map.id, puzzle: true, attacker: side(attacker), defender: side(defender) };
  return battleGame({ ...rules, maps: [map] }, def, {
    controllers: { [attacker.faction]: "human", [defender.faction]: "ai" },
    ...{ difficulty: "normal", seed: 0 },
  });
}

export const placeOf = (at: number): { readonly column: number; readonly row: number } => ({
  column: at % COLUMNS,
  row: Math.floor(at / COLUMNS),
});
