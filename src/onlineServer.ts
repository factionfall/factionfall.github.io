// The page of whoever runs a server: who may come in, how many games there can be, and the code that lets others in. The
// program opens it at the start (server/main.go). Belongs to the entry point, like online.ts.
import { t } from "./i18n/i18n.ts";
import { type Refused, type ServerState, server } from "./platform/server.ts";
import { writeSetting } from "./platform/settings.ts";
import { type SettingsChoice, serverRefused, serverScreen } from "./ui/online/serverScreen.ts";
import { enterHash, onlineHash } from "./ui/route.ts";

/** `show` answers whether the player is still there. */
export async function openServer(
  owner: string,
  story: string,
  show: (screen: HTMLElement, heading: string) => boolean,
): Promise<void> {
  const play = onlineHash(story);
  const answer = await server.settings(owner);
  if (!answer.ok) return void show(serverRefused(play, problemText(answer.reason)), t("server.title"));
  // So that the list of the games leads back here
  writeSetting("serverKey", owner);
  let state: ServerState = answer.body;
  const enter = () => {
    // This browser belongs to the owner: nobody has to type in their own password
    writeSetting("password", state.settings.password);
    return {
      state,
      play,
      links: state.addresses.map((address) => ({
        address,
        link: address + enterHash(state.settings.password),
      })),
    };
  };
  const screen = serverScreen(enter(), async (choice: SettingsChoice) => {
    const changed = await server.change(owner, choice);
    if (!changed.ok) return problemText(changed.reason);
    state = changed.body;
    screen.update(enter());
    return null;
  });
  show(screen.element, t("server.title"));
}

function problemText(reason: Refused): string {
  switch (reason) {
    case "notHere":
    case "needsPassword":
    case "address":
    case "games":
    case "notSaved":
      return t(`server.refused.${reason}`);
    default:
      return t("online.refused.offline");
  }
}
