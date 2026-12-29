// The models of a story, if it has any: loaded together with the code that draws them. Belongs to the entry point.
import type { StoryPack, TerrainDef } from "./story/types.ts";
import type { BattleViewOptions } from "./view/game.ts";
import type { BattleView3d, Theatre, TheatreOptions } from "./view3d/open.ts";

export type Models = {
  readonly show: (options: BattleViewOptions) => BattleView3d;
  /** `whole`: from head to foot instead of the face. */
  readonly picture: (unit: string, faction: string, whole?: boolean) => HTMLCanvasElement | null;
  /** Null: the story has nothing to play there. */
  readonly theatre: (
    parent: HTMLElement,
    options: Pick<TheatreOptions, "still" | "onShake" | "only">,
  ) => Theatre | null;
};

const loaded = new Map<string, Promise<Models>>();

/** `path`: folder of the story below stories/. */
export function loadModels(story: StoryPack, path: string): Promise<Models | null> {
  const { models } = story.look;
  if (!models) return Promise.resolve(null);
  const known = loaded.get(path);
  if (known) return known;
  const load = async (): Promise<Models> => {
    const [code, bytes] = await Promise.all([
      import("./view3d/open.ts"),
      fetch(`./stories/${path}/look/${models.kit}`).then((response) => {
        if (!response.ok) throw new Error(`${models.kit}: ${response.status}`);
        return response.arrayBuffer();
      }),
    ]);
    const { theme } = story.look;
    const kit = code.readKit(bytes);
    const picture = code.painter(kit, models);
    const idsOf = (is: (def: TerrainDef) => unknown) => new Set(story.terrain.filter(is).map(({ id }) => id));
    const chasms = idsOf(({ chasm }) => chasm);
    const steams = idsOf(({ steams }) => steams);
    const rails = idsOf(({ guides }) => guides);
    const seesaws = idsOf(({ tosses }) => tosses);
    // Also those that are still dry: everybody has to see beforehand which way the water will go
    const wayOf = new Map(story.terrain.map(({ id, flows }) => [id, flows?.to]));
    const flows = new Map(
      story.terrain.flatMap(({ id, fills = id }) => {
        const to = wayOf.get(fills);
        return to === undefined ? [] : [[id, to]];
      }),
    );
    return {
      show: (options) =>
        code.showBattle3d({ ...options, kit, models, chasms, steams, flows, rails, seesaws }),
      picture: (unit, faction, whole = false) =>
        picture(unit, theme.factions[faction]?.colour ?? theme.colours.muted, whole),
      theatre: (parent, options) =>
        models.skits ? new code.Theatre(parent, { ...options, kit, models, theme }) : null,
    };
  };
  const loading = load();
  loaded.set(path, loading);
  // Another try after the network is back
  loading.catch(() => loaded.delete(path));
  return loading;
}
