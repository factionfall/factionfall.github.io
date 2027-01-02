// What things are made of. One material for a whole figure, but which corners are metal is known to its geometry: metal
// mirrors the sky, cloth, skin and bone do not.
import { type BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial } from "three";
import type { Colour } from "../story/types.ts";
import { type Rgb, rgbOf } from "./paint.ts";

/** Closer than for painting: a grey beard is not made of steel. */
const NEAR = 9;
const SHADES = [0.35, 1.6] as const;
const DULL = 0.78;
/** Film tones take colour away. This gives it back, 1 = as it is. */
const VIVID = 1.1;
const METAL = { rough: 0.34, share: 0.42 };

/** Whether a colour of the kit, or a shade of it, is one of the metals. */
export function metalTest(metals: readonly Colour[]): (colour: Rgb) => boolean {
  const known = metals.map(rgbOf);
  return (colour) =>
    known.some((metal) => {
      const full = metal[0] ** 2 + metal[1] ** 2 + metal[2] ** 2;
      const shade = (metal[0] * colour[0] + metal[1] * colour[1] + metal[2] * colour[2]) / Math.max(1, full);
      if (shade < SHADES[0] || shade > SHADES[1]) return false;
      return Math.hypot(...metal.map((value, at) => value * shade - (colour[at] ?? 0))) < NEAR;
    });
}

/** One number for each corner: 1 = metal. */
export function setMetal(geometry: BufferGeometry, metal: readonly number[]): void {
  geometry.setAttribute("metal", new Float32BufferAttribute(metal, 1));
}

/** The light that catches the edges of figures from behind, in the colour of the place. One for all of them. */
export const EDGE = { value: new Color("#cfe0ff") };

/** For geometries with a colour and a share of metal at each corner. Edges that look up are lit, as if painted. */
export function mixedMaterial(): MeshStandardMaterial {
  const material = mirroring(
    new MeshStandardMaterial({ vertexColors: true, roughness: DULL, metalness: 0 }),
    "mixed",
  );
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.edgeLight = EDGE;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 edgeLight;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float turned = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
        float upward = saturate(0.35 + 0.65 * dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, -0.35, 0.0)).xyz)));
        totalEmissiveRadiance += edgeLight * (0.25 + diffuseColor.rgb) * smoothstep(0.35, 1.0, turned) * upward * 1.5;`,
      );
  };
  return material;
}

/** Mirrors the sky where the geometry says so (`setMetal`). `key`: one for each kind of material. */
export function mirroring(material: MeshStandardMaterial, key: string): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float metal;\nvarying float vMetal;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvMetal = metal;");
    // Without a sky around it metal would be black
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vMetal;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))), diffuseColor.rgb, ${VIVID}));`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        #ifdef USE_ENVMAP
          metalnessFactor = ${METAL.share} * vMetal;
          roughnessFactor = mix(roughnessFactor, ${METAL.rough}, vMetal);
        #endif`,
      );
  };
  // Or three.js would build the same program again for each figure
  material.customProgramCacheKey = () => key;
  return material;
}
