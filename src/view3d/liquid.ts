// Water that moves: nets of light run over it, it glows a little in its own colour, and where the island ends it falls. Everything follows
// from one clock, so it stands still with the rest.
import type { MeshStandardMaterial } from "three";
import type { TerrainLook } from "../story/types.ts";
import { PATTERN } from "./surfaces.ts";

/** Seconds. One for all water, because one picture shows one battlefield. */
export const WATER = { value: 0 };

export const isLiquid = ({ shiny, texture }: Partial<TerrainLook>): boolean =>
  shiny === true && texture === "ripples";

// Lines of light as on the floor of a pool: waves that bend each other a few times. `vMetal` is 1 on top and 0 where it falls
const FLOW = `
  vec2 spot = vMapUv * ${PATTERN.toFixed(1)};
  float light = 0.0;
  if (vMetal > 0.5) {
    vec2 at = spot * 2.6;
    vec2 bent = at;
    for (int turn = 1; turn < 5; turn++) {
      float pace = wet * (0.9 - 0.16 * float(turn));
      bent = at + vec2(cos(pace - bent.x) + sin(pace + bent.y), sin(pace - bent.y) + cos(pace + bent.x));
      light += abs(sin(bent.x + bent.y + pace)) ;
    }
    light = 0.55 * pow(1.0 - light / 4.0, 2.2) + 1.6 * pow(1.0 - light / 4.0, 6.0);
  } else {
    float lane = spot.x * 9.0;
    float strand = 0.5 + 0.25 * sin(lane + 2.0 * sin(lane * 0.37)) + 0.25 * sin(lane * 2.7);
    float drop = spot.y * 2.2 + wet * 6.0 + 4.0 * strand;
    light = 0.5 * strand * (0.6 + 0.4 * sin(drop));
    // Below it breaks up into drops
    float torn = smoothstep(1.0, 4.2, -spot.y);
    if (torn > 0.25 + 0.75 * strand * (0.7 + 0.3 * sin(drop * 2.3))) discard;
  }
  diffuseColor.rgb += light * (0.05 + 0.7 * diffuseColor.rgb);`;

/** Goes on with a material that `mirroring()` has prepared. */
export function flowing(material: MeshStandardMaterial): MeshStandardMaterial {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.wet = WATER;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float wet;")
      .replace("#include <color_fragment>", `#include <color_fragment>\n${FLOW}`)
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.16 + 0.3 * light);",
      );
  };
  material.customProgramCacheKey = () => "liquid";
  material.roughness = 0.35;
  return material;
}
