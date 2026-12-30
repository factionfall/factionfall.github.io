// The AI's worker as one more entry of the same build, as a Vite plugin. Vite builds a worker on its own, so all rules of the battle
// would be in the game twice: once for the interface, once for the AI. As an entry it shares them, in a chunk that both load.
// Saves about 25 KB (gzip). The dev server does what Vite always does.
import { join } from "node:path";
import { repoRoot } from "./cli.mjs";

export const WORKER = join(repoRoot, "src/ai/worker.ts");
export const STARTER = join(repoRoot, "src/session/workerAi.ts");
const ADDRESS = 'new URL("../ai/worker.ts", import.meta.url)';

/** The code that starts the worker, with another address for it. Throws if it no longer looks as expected. */
export function startedFrom(code, address) {
  if (code.split(ADDRESS).length !== 2)
    throw new Error(`workerAi.ts looks different, scripts/lib/shared-worker.mjs does not find ${ADDRESS}`);
  return code.replace(ADDRESS, () => address);
}

export const sharedWorkerPlugin = {
  name: "factionfall-shared-worker",
  apply: "build",
  enforce: "pre",
  transform(code, id) {
    if (id !== STARTER) return null;
    const file = this.emitFile({ type: "chunk", id: WORKER, name: "worker" });
    return { code: startedFrom(code, `import.meta.ROLLUP_FILE_URL_${file}`), map: null };
  },
};
