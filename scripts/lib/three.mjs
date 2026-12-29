// three.js without the parts no story can reach, as a Vite plugin for the built game: virtual reality, the shaders of materials that
// src/view3d/ does not use, branches of the others that are never switched on, and saving things as JSON. The package is one file with all of it as texts,
// which no bundler can leave out by itself. What remains is what the graphics card would have been given anyway.
// Whoever needs one of these takes it off the lists here (test/scripts/three.test.mjs notices).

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
  "NUM_SPOT_LIGHTS > 0": "SpotLight",
  "NUM_RECT_AREA_LIGHTS > 0": "RectAreaLight",
  "NUM_LIGHT_PROBE_GRIDS > 0": "LightProbeGrid",
};
const never = new RegExp(`^(?:${Object.keys(NEVER).join("|")})$`);
const isNever = (condition) =>
  never.test(
    condition
      .trim()
      .replace(/^\((.*)\)$/, "$1")
      .trim(),
  );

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

export const threePlugin = {
  name: "factionfall-three",
  apply: "build",
  enforce: "pre",
  transform(code, id) {
    if (id.endsWith("/three/build/three.module.js")) return { code: slim(code), map: null };
    if (id.endsWith("/three/build/three.core.js")) return { code: withoutJson(code), map: null };
    return null;
  },
};
