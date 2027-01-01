// A battle of its own, with a session just for it. Belongs to the entry point, like battle.ts.
import { type BattleFrame, type OpenBattle, openBattle } from "./battle.ts";
import { battleGame } from "./core/battle/fromStory.ts";
import type { BattleState } from "./core/battle/state.ts";
import { createPrompter, toRecording } from "./core/battleFile.ts";
import { type BattleEvent, battleEvents, type Command } from "./core/commands.ts";
import type { GameState } from "./core/state.ts";
import { storyText, t } from "./i18n/i18n.ts";
import type { Models } from "./models.ts";
import { offerFile } from "./platform/files.ts";
import { type ChooseCommand, localSession } from "./session/local.ts";
import { workerAi } from "./session/workerAi.ts";
import type { BattleDef, StoryPack } from "./story/types.ts";
import type { Opponent } from "./ui/battle/setupScreen.ts";
import { button } from "./ui/button.ts";
import { backLink } from "./ui/practiceScreen.ts";

/** `recorded`: the commands of another battle that began like this one. It goes the same way until somebody takes over. */
export type SingleFrame = Omit<BattleFrame, "watching"> & {
  readonly recorded?: readonly Command[];
  /** After every step, also one that was taken back. */
  readonly onChange?: (battle: BattleState) => void;
};

/** `onDecided`: once, as soon as there is a winner, with all events, while the player still looks at the board. */
export function playBattle(
  story: StoryPack,
  state: GameState,
  { recorded, onChange, ...frame }: SingleFrame,
  onDecided: (battle: BattleState, events: readonly BattleEvent[]) => void = () => {},
): OpenBattle {
  const ai = workerAi(story);
  const prompter = createPrompter(recorded ?? []);
  const choose: ChooseCommand = async (...asked) => prompter.next() ?? ai.choose(...asked);
  let now = state;
  let commands: readonly Command[] = [];
  const session = localSession({
    rules: story,
    state,
    ai: choose,
    onError: frame.onError,
    onStep(next, command, back = 1) {
      now = next;
      commands = command ? [...commands, command] : commands.slice(0, -back);
      prompter.step(command, back);
    },
  });
  const save = button(t("watch.save"), () => {
    const file = toRecording(story, now, { from: state, commands }, frame.place);
    const day = new Date().toISOString().slice(0, 10);
    offerFile(`factionfall-${story.id}-${day}.json`, JSON.stringify(file)).catch(frame.onError);
  });
  let decided = false;
  /** One entry for each update that was not taken back. */
  const all: (readonly BattleEvent[])[] = [];
  session.subscribe(({ events, view, undone }) => {
    if (undone) all.splice(-undone.updates);
    else all.push(battleEvents(events));
    const { battle } = view.state;
    if (battle) onChange?.(battle);
    if (decided || !battle?.winner) return;
    decided = true;
    onDecided(battle, all.flat());
  });
  const battle = openBattle(
    story,
    session,
    { ...ai, choose },
    {
      ...frame,
      // A puzzle is about finding out
      ...(!state.battle?.deadline && !recorded && { atEnd: save }),
      ...(recorded && { watching: () => prompter.next() !== null }),
    },
  );
  return {
    element: battle.element,
    start() {
      const stop = battle.start();
      return () => {
        session.close();
        ai.close();
        stop();
      };
    },
  };
}

export function openSingle(
  story: StoryPack,
  def: BattleDef,
  opponent: Opponent,
  {
    onAgain,
    ...frame
  }: Pick<BattleFrame, "onError"> & { readonly models: Models | null; readonly onAgain: () => void },
): OpenBattle {
  const together = opponent === "human";
  const state = battleGame(story, def, {
    controllers: { [def.attacker.faction]: "human", [def.defender.faction]: together ? "human" : "ai" },
    difficulty: together ? "normal" : opponent,
    seed: crypto.getRandomValues(new Uint32Array(1))[0] ?? 0,
  });
  const own = {
    ...frame,
    place: def.map,
    title: storyText(story.texts, `battle.${def.id}`),
    back: backLink(story, def),
    done: t("battle.again"),
    onDone: onAgain,
  };
  return playBattle(story, state, own);
}
