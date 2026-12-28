// The entry to games over the network on the title screen. Belongs to the entry point, like donate.ts.
import { hasServer, server } from "./platform/server.ts";
import type { StoryIndexEntry } from "./story/types.ts";
import { playBox, serverBox } from "./ui/networkBox.ts";
import { onlineHash } from "./ui/route.ts";

const repository: string = import.meta.env.REPOSITORY;
/** Of the latest release, as scripts/build/server.mjs names them. */
const file = (name: string) => `${repository}/releases/latest/download/factionfall-server-${name}`;

export function networkCard([first]: readonly StoryIndexEntry[]): HTMLElement {
  if (!hasServer() || !first)
    return serverBox({
      mac: file("macos.tar.gz"),
      windows: file("windows.exe"),
      linux: file("linux.tar.gz"),
      guide: `${repository}/blob/main/docs/SERVER.md`,
    });
  const box = playBox(onlineHash(first.id));
  void server.games().then((answer) => {
    if (!answer.ok) return;
    box.showTurns(answer.body.games.filter(({ over, next, me }) => !over && next === me).length);
  });
  return box.element;
}
