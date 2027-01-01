// Pictures of what stands in a settlement: each thing for itself, all in the same size, so that the menu can put them side by side.
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import type { Paint } from "../story/figure.ts";
import type { ModelsLook, ThingDef } from "../story/model.ts";
import type { Colour } from "../story/types.ts";
import { KEPT } from "./drawings.ts";
import type { Kit } from "./kit.ts";
import { metalTest, mixedMaterial } from "./material.ts";
import { thingGeometry } from "./thing.ts";

const SIZE = 288;
/** So much of the world fits into a picture, and so far its lower edge lies below the foot. */
const [WIDE, BELOW] = [4.2, 1];

type Repaint = readonly (readonly [Colour, Paint])[];
export type ThingPainter = (key: string, def: ThingDef, paint: Repaint, colour: Colour) => HTMLCanvasElement;

/** `key`: each thing is painted only once for each of them. */
export function thingPainter(kit: Kit, { metals = [] }: ModelsLook): ThingPainter {
  const pictures = new Map<string, HTMLCanvasElement>();
  let studio: ((mesh: Mesh) => HTMLCanvasElement) | null = null;
  return (key, def, paint, colour) => {
    let picture = pictures.get(key);
    if (!picture) {
      const geometry = thingGeometry(kit, def, metalTest(metals), (own) => {
        const other = paint.find(([from]) => from === own)?.[1] ?? own;
        return other === "faction" ? colour : other;
      });
      studio ??= createStudio();
      const mesh = new Mesh(geometry, mixedMaterial());
      mesh.rotation.y = ((def.turn ?? 0) * Math.PI) / 180;
      picture = studio(mesh);
      geometry.dispose();
      pictures.set(key, picture);
    }
    const copy = picture.cloneNode() as HTMLCanvasElement;
    copy.getContext("2d", KEPT)?.drawImage(picture, 0, 0);
    return copy;
  };
}

function createStudio() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(SIZE, SIZE, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const sun = new DirectionalLight("#fff0d2", 3.2);
  sun.position.set(-4, 6, 5);
  const scene = new Scene();
  scene.add(sun, new HemisphereLight("#cfe2ff", "#6b5a48", 1.6));
  const camera = new OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE - BELOW, -BELOW, 0.1, 60);
  // From above, as the ground is seen, but not as steep: otherwise there would be nothing but roofs
  camera.position.set(0, 14, 20);
  camera.lookAt(0, 0, 0);
  return (mesh: Mesh): HTMLCanvasElement => {
    scene.add(mesh);
    renderer.render(scene, camera);
    scene.remove(mesh);
    const canvas = document.createElement("canvas");
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.getContext("2d", KEPT)?.drawImage(renderer.domElement, 0, 0);
    return canvas;
  };
}
