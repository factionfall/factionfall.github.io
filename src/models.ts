// The models of a story, if it has any: loaded together with the code that draws them. Belongs to the entry point.
import { raysOf } from "./core/battle/light.ts";
import { type FieldMap, readMap } from "./core/map.ts";
import type { ThingDef } from "./story/model.ts";
import type { RealmDef } from "./story/realm.ts";
import type { TownLook } from "./story/town.ts";
import type { StoryPack, Theme } from "./story/types.ts";
import type { TownPictures } from "./ui/campaign/realm/town/townView.ts";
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
  /** What a settlement looks like from the inside. Null: the story does not say. */
  readonly town: TownPictures | null;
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
    const land = (fields: FieldMap, roads: RealmDef["roads"]) => {
      const painted = lands.get(fields) ?? code.landPicture(fields, roads, theme, kinds);
      lands.set(fields, painted);
      return painted;
    };
    return {
      show: (options) =>
        code.showBattle3d({
          ...{ ...options, ...kinds, kit, models },
          raysOf: (battle) => raysOf(story, battle),
        }),
      picture: (unit, faction, whole = false, { factions, colours } = theme) =>
        picture(unit, factions[faction]?.colour ?? colours.muted, whole),
      land,
      town: models.town ? townPictures(models.town, theme, land, code.thingPainter(kit, models)) : null,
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

function townPictures(
  look: TownLook,
  { factions, colours }: Theme,
  land: Models["land"],
  paint: ReturnType<typeof import("./view3d/open.ts").thingPainter>,
): TownPictures {
  const grounds = new Map<string, FieldMap>();
  const colourOf = (faction: string) => factions[faction]?.colour ?? colours.muted;
  const plain = (key: string, def: ThingDef) => paint(key, def, [], colours.accent);
  return {
    look,
    ground(terrain) {
      const [columns, rows] = look.ground;
      const row = Array(columns).fill("x0").join(" ");
      const map = { id: terrain, legend: { x: terrain }, rows: Array<string>(rows).fill(row) };
      const fields = grounds.get(terrain) ?? readMap(map);
      grounds.set(terrain, fields);
      return land(fields, look.roads);
    },
    building(structure, faction) {
      const def = look.buildings[structure];
      const repaint = look.peoples[faction]?.paint ?? [];
      return def ? paint(`${structure} ${faction}`, def, repaint, colourOf(faction)) : null;
    },
    monument(faction) {
      const def = look.peoples[faction]?.monument;
      return def ? paint(`monument ${faction}`, def, [], colourOf(faction)) : null;
    },
    scaffold: () => plain("scaffold", look.scaffold),
    pet: () => plain("pet", look.pet.thing),
  };
}
