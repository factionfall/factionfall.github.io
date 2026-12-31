// three.js without the parts no story can reach, as a Vite plugin for the built game: virtual reality, the shaders of materials that
// src/view3d/ does not use, branches of the others that are never switched on, and saving things as JSON. The package is one file with all of it as texts,
// which no bundler can leave out by itself. What remains is what the graphics card would have been given anyway.
// Methods that nobody mentions go as well (unused-methods.mjs), and that needs no list.
// Whoever needs one of these takes it off the lists here (test/scripts/three.test.mjs notices).

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAst } from "rolldown/parseAst";
import { repoRoot } from "./cli.mjs";
import { withoutUnused } from "./unused-methods.mjs";

/** Shaders by the names of three.js (`ShaderChunk`), and what in the package would ask for them. */
export const SHADERS = {
  backgroundCube: "CubeTexture",
  equirect: "EquirectangularReflectionMapping",
  linedashed: "LineDashedMaterial",
  meshlambert: "MeshLambertMaterial",
  meshmatcap: "MeshMatcapMaterial",
  meshnormal: "MeshNormalMaterial",
  meshphong: "MeshPhongMaterial",
  meshtoon: "MeshToonMaterial",
  points: "PointsMaterial",
  shadow: "ShadowMaterial",
  sprite: "SpriteMaterial",
};

/** Conditions that never hold, and what would make them hold. */
export const NEVER = {
  PHYSICAL: "MeshPhysicalMaterial",
  "USE_(?:CLEARCOAT|IRIDESCENCE|TRANSMISSION|THICKNESS|SHEEN|ANISOTROPY|DISPERSION|RETROREFLECTION)\\w*":
    "MeshPhysicalMaterial",
  "USE_SPECULAR_\\w+": "MeshPhysicalMaterial",
  "USE_BATCHING\\w*": "BatchedMesh",
  "NUM_SPOT_LIGHT\\w* > 0": "SpotLight",
  "NUM_SUN_LIGHT\\w* > 0": "SunLight",
  // The one lamp of this kind throws none (a test sees to it)
  "NUM_POINT_LIGHT_SHADOWS > 0": "PointLightShadow",
  "NUM_CLIPPING_PLANES > 0": "clippingPlanes",
  ALPHA_TO_COVERAGE: "alphaToCoverage",
  DITHERING: "dithering",
  USE_ALPHAHASH: "alphaHash",
  USE_ALPHAMAP: "alphaMap",
  USE_AOMAP: "aoMap",
  USE_DIFFUSE_ROUGHNESS: "diffuseRoughness",
  USE_DISPLACEMENTMAP: "displacementMap",
  USE_EMISSIVEMAP: "emissiveMap",
  USE_LIGHTMAP: "lightMap",
  USE_METALNESSMAP: "metalnessMap",
  "USE_MORPH\\w+": "morphAttributes",
  "USE_(?:NORMALMAP\\w*|TANGENT)": "normalMap",
  USE_REVERSED_DEPTH_BUFFER: "reversedDepthBuffer",
  USE_ROUGHNESSMAP: "roughnessMap",
  USE_SPECULARMAP: "specularMap",
  "NUM_RECT_AREA_LIGHTS > 0": "RectAreaLight",
  "NUM_LIGHT_PROBE_GRIDS > 0": "LightProbeGrid",
};
const never = new RegExp(`^(?:${Object.keys(NEVER).join("|")})$`);
/** `defined( A )` counts as `A`. Of several with `&&` one is enough, of several with `||` it has to be all. Both mixed: nobody knows. */
const isNever = (condition) => {
  const plain = condition.replace(/defined\s*\(\s*(\w+)\s*\)/g, "$1");
  if (/!/.test(plain) || (plain.includes("&&") && plain.includes("||"))) return false;
  const holds = (part) => !never.test(part.replace(/[()]/g, "").trim());
  return plain.includes("||") ? !plain.split("||").some(holds) : !plain.split("&&").every(holds);
};

/** A shader without the branches that never hold. What is not plainly `#ifdef … #else … #endif` stays as it is. */
export function withoutDead(shader) {
  // One entry per open condition: is it one of ours, and is this branch left out?
  const open = [];
  const kept = [];
  for (const line of shader.split("\n")) {
    const [, word, condition = ""] = /^\s*#(ifdef|ifndef|if|elif|else|endif)\b(.*)$/.exec(line) ?? [];
    const top = open.at(-1);
    if (word === "ifdef" || word === "if" || word === "ifndef") {
      const ours = word !== "ifndef" && isNever(condition);
      open.push({ ours, out: ours });
      if (ours) continue;
    } else if (word && !top) {
      // Closes what another part has opened
      return shader;
    } else if (word === "elif" && top.ours) {
      return shader;
    } else if (word === "else" && top.ours) {
      top.out = false;
      continue;
    } else if (word === "endif") {
      open.pop();
      if (top.ours) continue;
    }
    if (!open.some(({ out }) => out)) kept.push(line);
  }
  return open.length > 0 ? shader : kept.join("\n");
}

/** Nobody ever enters virtual reality here: what the renderer asks its manager, answered with no. */
const NO_XR = `class WebXRManager extends EventDispatcher {
	constructor() {
		super();
		this.enabled = false;
		this.isPresenting = false;
		this.cameraAutoUpdate = false;
	}
	getEnvironmentBlendMode() {}
	setAnimationLoop() {}
	dispose() {}
}
`;

/** `three.module.js` without all of that. Throws if the package no longer looks as expected. */
export function slim(code) {
  const replaced = (text, from, to, what) => {
    if (!from.test(text))
      throw new Error(`three.js looks different, scripts/lib/three.mjs does not find ${what}`);
    return text.replace(from, () => to);
  };
  let left = replaced(code, /^class WebXRManager [\s\S]*?^\}\n/m, NO_XR, "WebXRManager");
  for (const name of Object.keys(SHADERS))
    for (const kind of ["vert", "frag"]) {
      const [, variable] = new RegExp(`^\\t${name}_${kind}: ([\\w$]+)`, "m").exec(left) ?? [];
      const text = new RegExp(`^const ${variable?.replace("$", "\\$")} = ".*";$`, "m");
      left = replaced(left, text, `const ${variable} = "";`, `${name}_${kind}`);
    }
  return left.replace(/^((?:var|const) [\w$]+ = )(".*");$/gm, (_, start, text) => {
    const shader = JSON.parse(text);
    return `${start}${JSON.stringify(tight(shader.includes("#if") ? withoutDead(shader) : shader))};`;
  });
}

/** `three.core.js` without writing things as JSON and reading them back: the largest methods of some classes, and nobody calls them. */
export function withoutJson(code) {
  const method = /^\t(?:static )?(?:to|from)JSON\([^)]*\) \{\n[\s\S]*?^\t\}\n/gm;
  if (!method.test(code)) throw new Error("three.js looks different, scripts/lib/three.mjs finds no toJSON");
  return code.replace(method, "");
}

/** Shaders without comments, indentation and spaces around signs. Not around + and -: `a - -b` would become `a--b`.
 * Lines stay: `#define` and `#if` need theirs. */
export const tight = (shader) =>
  shader
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter(Boolean)
    .map((line) => (line.startsWith("#") ? line : line.replace(/\s*([=*/,;(){}<>?:&|])\s*/g, "$1")))
    .join("\n");

/** The core without the names of colours (ours are written as `#rrggbb`), about 150 of them. */
export function withoutNames(code) {
  const names = /^const _colorKeywords = \{[^}]*\};$/m;
  if (!names.test(code))
    throw new Error("three.js looks different, scripts/lib/three.mjs finds no names of colours");
  return code.replace(names, "const _colorKeywords = {};");
}

/** Without warnings: they are for whoever writes the code, and the dev server still shows them. Errors stay. */
export function withoutWarnings(code) {
  let left = "";
  let from = 0;
  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const one of node) visit(one);
      return;
    }
    if (node === null || typeof node !== "object") return;
    if (
      node.type === "ExpressionStatement" &&
      node.expression.type === "CallExpression" &&
      ["warn", "warnOnce"].includes(node.expression.callee.name)
    ) {
      left += `${code.slice(from, node.start)};`;
      from = node.end;
      return;
    }
    for (const key in node) if (key !== "type") visit(node[key]);
  };
  visit(parseAst(code).body);
  return left + code.slice(from);
}

/** Both files of the package without all of that, and without methods that neither they nor our code (`outside`, as text) mention. */
export function slimPackage({ module, core }, outside) {
  const [left, basis] = withoutUnused(
    [slim(module), withoutNames(withoutJson(core))].map(withoutWarnings),
    outside,
  );
  return { module: left, core: basis };
}

const built = join(repoRoot, "node_modules/three/build");
const source = join(repoRoot, "src/view3d");

/** Everything of ours that could call a method of three.js: only this folder knows the package (a test sees to it). */
export const ownCode = () =>
  readdirSync(source)
    .map((file) => readFileSync(join(source, file), "utf8"))
    .join("\n");

export const readPackage = () => ({
  module: readFileSync(join(built, "three.module.js"), "utf8"),
  core: readFileSync(join(built, "three.core.js"), "utf8"),
});

let slimmed;
export const threePlugin = {
  name: "factionfall-three",
  apply: "build",
  enforce: "pre",
  buildStart() {
    slimmed = slimPackage(readPackage(), ownCode());
  },
  transform(_, id) {
    if (id.endsWith("/three/build/three.module.js")) return { code: slimmed.module, map: null };
    if (id.endsWith("/three/build/three.core.js")) return { code: slimmed.core, map: null };
    return null;
  },
};
