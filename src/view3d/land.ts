// The land of a campaign as one still picture, for the map in the menus: the same ground as on the battlefields. Drawn once, then the
// graphics card is free again.
import { ACESFilmicToneMapping, OrthographicCamera, Scene, Vector3, WebGLRenderer } from "three";
import { hexKey, neighbours } from "../core/hex.ts";
import type { Field, FieldMap } from "../core/map.ts";
import type { Theme } from "../story/types.ts";
import { KEPT } from "./drawings.ts";
import { floorOf, type Kinds } from "./floor.ts";
import { Light, plainMood } from "./light.ts";
import { RADIUS, rim, spaceAt } from "./space.ts";

/** Pixels across one hex: enough for a phone with a sharp screen. */
const SHARP = 128;
/** What every graphics card can do. */
const LARGEST = 4096;
/** How far from straight above it is seen, in radians. More: bushes hide what lies behind them. */
const SLANT = 0.6;

/** One more hex all around, each like one beside it: otherwise the land breaks off within the picture. */
export function widened(land: FieldMap): FieldMap {
  const all = new Map<string, Field>(land);
  for (const { hex, terrain, height } of land.values())
    for (const next of neighbours(hex)) {
      const key = hexKey(next);
      if (!all.has(key)) all.set(key, { hex: next, terrain, height });
    }
  return all as FieldMap;
}

/**
 * Ends exactly where the outermost hexes end. The ground is not foreshortened, so that a drawing from straight above fits over it; only
 * what rises from it leans up the picture.
 */
export function landPicture(land: FieldMap, theme: Theme, kinds: Kinds): HTMLCanvasElement {
  const corners = [...land.values()].flatMap(({ hex }) => {
    const { x, z } = spaceAt(hex, 0);
    return rim().map(([dx, dz]) => new Vector3(x + dx, 0, z + dz));
  });
  const [xs, zs] = [corners.map(({ x }) => x), corners.map(({ z }) => z)];
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const [wide, deep] = [right - left, front - back];
  const scale = Math.min(SHARP / (Math.sqrt(3) * RADIUS), LARGEST / Math.max(wide, deep));

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new Scene();
  scene.add(floorOf(widened(land), theme, kinds, null));
  const light = new Light(renderer, scene, corners, plainMood(theme));
  light.set({ ratio: 1, shadows: LARGEST, particles: 0, glow: false, extras: true });
  // Nothing around it, and nothing on it is far away
  scene.background = null;
  scene.fog = null;
  renderer.setPixelRatio(1);
  renderer.setSize(Math.round(wide * scale), Math.round(deep * scale), false);

  const high = (deep / 2) * Math.cos(SLANT);
  const camera = new OrthographicCamera(-wide / 2, wide / 2, high, -high, 1, 4 * (wide + deep));
  const middle = new Vector3((left + right) / 2, 0, (back + front) / 2);
  camera.position
    .set(0, Math.cos(SLANT), Math.sin(SLANT))
    .multiplyScalar(2 * (wide + deep))
    .add(middle);
  camera.lookAt(middle);
  renderer.render(scene, camera);

  const canvas = document.createElement("canvas");
  canvas.width = renderer.domElement.width;
  canvas.height = renderer.domElement.height;
  canvas.getContext("2d", KEPT)?.drawImage(renderer.domElement, 0, 0);
  light.close();
  renderer.dispose();
  // A browser allows only a few at a time
  renderer.forceContextLoss();
  return canvas;
}
