// The models of a story, if it has any: loaded together with the code that draws them. Belongs to the entry point.
import { raysOf } from "./core/battle/light.ts";
import type { FieldMap } from "./core/map.ts";
import type { RealmDef } from "./story/realm.ts";
import type { StoryPack, Theme } from "./story/types.ts";
import type { BattleViewOptions } from "./view/game.ts";
import type { BattleView3d, Theatre, TheatreOptions } from "./view3d/open.ts";

export type Models = {
  readonly show: (options: BattleViewOptions) => BattleView3d;
  /** `whole`: from head to foot instead of the face. */
  readonly picture: (
    unit: string,
    faction: string,
    whole?: boolean,
    theme?: Theme,
  ) => HTMLCanvasElement | null;
  /** Of the whole land of a campaign, always the same one. */
  readonly land: (land: FieldMap, roads: RealmDef["roads"]) => HTMLCanvasElement;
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
    const kinds = code.kindsOf(story.terrain);
    const lands = new WeakMap<FieldMap, HTMLCanvasElement>();
    return {
      show: (options) =>
        code.showBattle3d({
          ...{ ...options, ...kinds, kit, models },
          raysOf: (battle) => raysOf(story, battle),
        }),
      picture: (unit, faction, whole = false, { factions, colours } = theme) =>
        picture(unit, factions[faction]?.colour ?? colours.muted, whole),
      land(land, roads) {
        const painted = lands.get(land) ?? code.landPicture(land, roads, theme, kinds);
        lands.set(land, painted);
        return painted;
      },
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
