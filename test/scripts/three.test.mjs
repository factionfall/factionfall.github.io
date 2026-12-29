import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { repoRoot } from "../../scripts/lib/cli.mjs";
import { NEVER, SHADERS, slim, tight, withoutDead, withoutJson } from "../../scripts/lib/three.mjs";

test("branches that never hold are left out, with their other side kept", () => {
  const shader = ["a", "#ifdef USE_SHEEN", "b", "#ifdef USE_MAP", "c", "#endif", "#else", "d", "#endif", "e"];
  assert.equal(withoutDead(shader.join("\n")), "a\nd\ne");
  assert.equal(withoutDead("#if ( NUM_SPOT_LIGHTS > 0 )\na\n#endif\nb"), "b");
});

test("everything else stays as it is", () => {
  for (const shader of [
    "#ifdef USE_MAP\na\n#else\nb\n#endif",
    "#ifndef USE_SHEEN\na\n#endif",
    "#if defined( USE_SHEEN ) || defined( USE_MAP )\na\n#endif",
    "#ifdef USE_SHEEN\na\n#elif defined( USE_MAP )\nb\n#endif",
    // Opened here and closed in another part, or the other way round
    "#ifdef USE_SHEEN\na",
    "a\n#endif",
  ])
    assert.equal(withoutDead(shader), shader);
});

test("the package still looks as expected, and a good part of it is gone", () => {
  const code = readFileSync(join(repoRoot, "node_modules/three/build/three.module.js"), "utf8");
  const left = slim(code);
  assert.ok(code.length - left.length > 60_000, `only ${code.length - left.length}`);
  // Reflections borrow a shader from the material of another
  const users = left.replace(/^const ShaderLib = \{[\s\S]*?^\};$/m, "");
  const borrowed = [...users.matchAll(/Shader(?:Lib|Chunk)\.([a-zA-Z]+)(?:_vert|_frag|\.\w+Shader)/g)].map(
    ([, name]) => name,
  );
  assert.deepEqual(
    borrowed.filter((name) => name in SHADERS && name !== "backgroundCube"),
    [],
  );
  // What the renderer asks the manager of virtual reality without a session
  const asked = [...left.matchAll(/^\t{2,4}(?:const \w+ = \w+\.)?xr\.(\w+)\(/gm)].map(([, name]) => name);
  const has = new Set(["addEventListener", "removeEventListener", "getEnvironmentBlendMode"]);
  // The last one only inside a session
  for (const name of ["setAnimationLoop", "dispose", "getDepthSensingMesh"]) has.add(name);
  assert.deepEqual(
    [...new Set(asked)].filter((name) => !has.has(name)),
    [],
  );
});

test("shaders lose spaces and comments, but no line that needs to stand alone, and no two signs become one", () => {
  const shader =
    "// a\n#define A 1\n\tfloat b = a - -1.0; /* c */\n\n\t#if B > 0\n\t\tc( b, 2.0 );\n\t#endif";
  assert.equal(tight(shader), "#define A 1\nfloat b=a - -1.0;\n#if B > 0\nc(b,2.0);\n#endif");
});

test("nothing that is left writes itself as JSON", () => {
  const code = readFileSync(join(repoRoot, "node_modules/three/build/three.core.js"), "utf8");
  const left = withoutJson(code);
  assert.ok(code.length - left.length > 50_000, `only ${code.length - left.length}`);
  assert.doesNotMatch(left, /^\t(?:static )?(?:to|from)JSON\(/m);
  // Classes still end where they should
  assert.equal(left.match(/^class /gm).length, code.match(/^class /gm).length);
  assert.equal(left.match(/^\}/gm).length, code.match(/^\}/gm).length);
  const asks = readFileSync(join(repoRoot, "node_modules/three/build/three.module.js"), "utf8");
  assert.doesNotMatch(asks, /\.(?:to|from)JSON\(/);
});

test("the display uses nothing that is left out", () => {
  const folder = join(repoRoot, "src/view3d");
  const code = readdirSync(folder)
    .map((file) => readFileSync(join(folder, file), "utf8"))
    .join("\n");
  assert.doesNotMatch(code, /\b(?:to|from)JSON\b/);
  for (const name of new Set([...Object.values(SHADERS), ...Object.values(NEVER)]))
    assert.ok(!new RegExp(`\\b${name}\\b`).test(code), name);
});
