// A battle on the screen: connects session, battlefield and panel, and keeps what the player has chosen but not
// done yet. Belongs to the entry point, because view and ui do not know each other (ARCHITECTURE §4).

import { trainingNow } from "./ai/battle/training.ts";
import { createAutomatic } from "./automatic.ts";
import { dressed } from "./battleColours.ts";
import { looksInBattle, portraits, unitLooks } from "./battleLooks.ts";
import { reportEntries } from "./battleReport.ts";
import { legalCommands } from "./core/apply.ts";
import { ringAt } from "./core/battle/closing.ts";
import { driftOf } from "./core/battle/current.ts";
import { breathAt } from "./core/battle/doze.ts";
import { dropsAt, harmAt, mendAt } from "./core/battle/effects.ts";
import { type Foreseen, foresee } from "./core/battle/foresee.ts";
import { blownUpAt } from "./core/battle/fuse.ts";
import { grantAt } from "./core/battle/grant.ts";
import { raysOf } from "./core/battle/light.ts";
import { mightOf } from "./core/battle/might.ts";
import { omensOf } from "./core/battle/omen.ts";
import { reachOf } from "./core/battle/reach.ts";
import { landingsOf } from "./core/battle/reserves.ts";
import { turningAt } from "./core/battle/rhythm.ts";
import { sinkingNow } from "./core/battle/sink.ts";
import { snapsAt } from "./core/battle/snap.ts";
import { spoutingAt } from "./core/battle/spout.ts";
import { growingAt } from "./core/battle/spreading.ts";
import { findSquad, isStanding, type Side } from "./core/battle/state.ts";
import { strikesAt } from "./core/battle/strikes.ts";
import { graves } from "./core/battle/summon.ts";
import { gustPerils } from "./core/battle/wind.ts";
import type { BattleCommand, Command } from "./core/commands.ts";
import { type Hex, sameHex } from "./core/hex.ts";
import { flat } from "./flat.ts";
import { knowsHow, movedByHand } from "./handHint.ts";
import type { Models } from "./models.ts";
import { musicChannel, playMusic, stopMusic } from "./music.ts";
import { chosenDetail, chosenSpeed, readSetting, writeSetting } from "./platform/settings.ts";
import { duePrelude } from "./prelude.ts";
import { createHistory } from "./session/history.ts";
import type { Session } from "./session/session.ts";
import type { WorkerAi } from "./session/workerAi.ts";
import { openSounds } from "./sounds.ts";
import type { StoryPack } from "./story/types.ts";
import { battleScreen, type Detail, overField } from "./ui/battle/battleScreen.ts";
import {
  type Action,
  actionOf,
  BASIC,
  commandAt,
  commandsOf,
  heals,
  onlyEnd,
  sameAction,
  targetHex,
  wishAt,
} from "./ui/battle/choice.ts";
import type { Guide } from "./ui/battle/guide.ts";
import type { Info } from "./ui/battle/infoText.ts";
import { unitLetters } from "./ui/battle/names.ts";
import { previewMarks } from "./ui/battle/preview.ts";
import type { ReportEntry } from "./ui/battle/reportText.ts";
import { changeText } from "./ui/battle/squadText.ts";
import type { Remarks } from "./ui/campaign/remarkBox.ts";
import { amountsText } from "./ui/world/worldEventText.ts";
import { createDirector } from "./view/director.ts";
import type { Frame } from "./view/frame.ts";
import type { BattlePicture, BattleViewOptions } from "./view/game.ts";

export type OpenBattle = {
  readonly element: HTMLElement;
  /** Call once the element is in the page. Returns the function that ends the battle. */
  readonly start: () => () => void;
};

type Choice = {
  readonly action: Action;
  /** The hex asked about. */
  readonly hex: Hex | null;
  /** What a second tap on it does. */
  readonly command: BattleCommand | null;
  /** The mouse only passes over it: goes away with the mouse. */
  readonly passing: boolean;
  /** The figure is being carried there. */
  readonly carried: boolean;
  /** Set if the AI has suggested the command: what it would do right after. */
  readonly followUp: readonly Foreseen[] | null;
  /** Without a command: the AI is still thinking, or suggests something without a target. */
  readonly advice: "advising" | "adviseEnd" | "adviseDefend" | "adviseWait" | null;
};
const NOTHING: Choice = {
  action: BASIC,
  hex: null,
  command: null,
  passing: false,
  carried: false,
  followUp: null,
  advice: null,
};
/** Always the same ones, so that the board sees at once that nothing has changed. */
const UNMARKED = { targets: [], healed: [], chosen: null, reach: null, preview: null };

export type BattleFrame = {
  readonly title: string;
  /** Leaves the battle. */
  readonly back: HTMLElement;
  /** What the button says once it is decided. */
  readonly done: string;
  /** The same after a defeat, if it leads somewhere else. */
  readonly lost?: string;
  readonly onDone: () => void;
  /** Squads with a name of their own, by id. */
  readonly called?: ReadonlyMap<string, string>;
  /** What the player wants to keep in mind. */
  readonly note?: string;
  /** Something from outside of the battle, next to the menu. */
  readonly beside?: HTMLElement;
  /** Next to the button once it is decided. */
  readonly atEnd?: HTMLElement;
  /** Said while somebody else thinks, instead of the usual text. */
  readonly waiting?: string;
  /** Begins with the AI on the side of the player, because it plays what is written down. False: no longer. */
  readonly watching?: () => boolean;
  /** Explains the game meanwhile. */
  readonly guide?: Guide;
  /** Somebody says something meanwhile. */
  readonly remarks?: Remarks;
  /** Shows the battle in three dimensions. */
  readonly models?: Models | null;
  /** Id of the map. */
  readonly place?: string | undefined;
  /** Of the attacker, if its faction does not say so. */
  readonly people?: string | undefined;
  /** A battle of its own that begins now: a scene may be played before it. */
  readonly prelude?: boolean;
  readonly onError: (error: unknown) => void;
};

/** The session has a battle and stays the business of the caller, also its end. */
export function openBattle(
  pack: StoryPack,
  session: Session,
  ai: WorkerAi,
  { onDone, onError, models = null, place, people, ...frameOf }: BattleFrame,
): OpenBattle {
  const begun = session.view().state.battle?.sides;
  const story = begun ? dressed(pack, begun, people) : pack;
  const letters = unitLetters(story);
  const looks = looksInBattle(story, unitLooks(story, letters));
  let choice = NOTHING;
  const history = createHistory(session.view());
  let report: readonly ReportEntry[] | null = null;
  let draw = (_picture: BattlePicture) => {};
  let turn = (_steps: number) => {};
  let setDetail = (_detail: Detail) => {};
  let rise = (_above: boolean) => {};
  const sounds = openSounds(story);

  // What the player sees. The session can be ahead of it while events are played.
  let shown = session.view();
  let frame: Frame | null = null;
  let speed = chosenSpeed();
  const director = createDirector(shown, {
    speed,
    onEvents(events) {
      screen.tell(battleNow(), events);
      frameOf.remarks?.tell(events, battleNow());
    },
    onBeat: (beat, pace) => sounds?.beat(beat, pace),
    onFrame(next) {
      const begins = frame === null;
      frame = next;
      if (begins) choose(NOTHING);
      else draw({ ...UNMARKED, battle: next.battle, motion: next });
    },
    onShown(update) {
      shown = update.view;
      frame = null;
      if (update.undone) screen.tellUndone(update.undone.turn);
      screen.update(shown);
      screen.setAutomatic(automatic.has(shown.viewer));
      choose(NOTHING);
      goOn();
    },
  });

  /** What happens by itself, now that the player sees the latest state. */
  const goOn = () => {
    automatic.go();
    // Nobody should have to press a button where there is nothing to decide
    const end = automatic.has(shown.viewer) ? null : onlyEnd(shown.legal);
    if (end) pass(end);
    if (shown.state.battle?.winner) lookBack();
  };

  const lookBack = () => {
    const { state, viewer } = shown;
    const { winner, sides } = state.battle ?? {};
    // Silence for the moment that decides it
    if (winner) stopMusic();
    if (winner) sounds?.play(sides?.[winner] === viewer ? "win" : "lose");
    const side = state.battle?.sides.attacker === viewer ? "attacker" : "defender";
    const turns = history.turns();
    ai.report(turns, side).then((points) => {
      report = reportEntries(story, state, turns, points, side);
      choose(choice);
    }, onError);
  };

  const battleNow = () => {
    const { battle } = shown.state;
    if (!battle) throw new Error("The session has no battle");
    return battle;
  };

  /** What the choice means: one preview for the board and the panel. */
  const read = (): { info: Info; picture: BattlePicture } => {
    if (frame) {
      const lying = graves(story, frame.battle);
      return {
        info: { kind: "playing" },
        picture: { ...UNMARKED, graves: lying, battle: frame.battle, motion: frame },
      };
    }
    const battle = battleNow();
    const { action, hex, command, followUp, advice, passing, carried } = choice;
    const commands = commandsOf(story, battle, action, shown.legal);
    const targets = commands.flatMap((legal) => targetHex(battle, legal) ?? []);
    const healed = commands.flatMap((legal) => (heals(story, battle, legal) ? [legal.target] : []));
    const squad = battle.squads.find((other) => hex && isStanding(other) && sameHex(other.hex, hex)) ?? null;
    // Besides an ability or a spell it would only cover what those do
    const ending = command?.type === "endTurn";
    const asked = squad && !battle.winner && (!command || command.type === "attack" || ending);
    const reach = asked ? { ...reachOf(story, battle, squad), faction: battle.sides[squad.side] } : null;
    const picture = {
      battle,
      targets: reach ? [] : targets,
      healed: reach ? [] : healed,
      closing: battle.winner
        ? []
        : [
            ...ringAt(story, battle, battle.round + 1),
            ...strikesAt(battle, battle.round),
            ...blownUpAt(story, battle),
            ...breathAt(story, battle),
            ...snapsAt(story, battle),
            ...spoutingAt(story, battle),
            ...raysOf(story, battle).flatMap(({ way }) => way),
            ...omensOf(story, battle).flatMap(({ hexes }) => hexes),
            ...turningAt(story, battle, battle.round).map(({ hex: turning }) => turning),
            ...growingAt(story, battle, battle.round).map(({ hex: growing }) => growing),
            ...gustPerils(story, battle, battle.round),
          ],
      landings: battle.winner
        ? []
        : landingsOf(story, battle).map((one) => ({ hex: one.hex, faction: battle.sides[one.squad.side] })),
      graves: battle.winner ? [] : graves(story, battle),
      pointed: frameOf.guide?.now(battle)?.at ?? [],
      chosen: hex,
      reach,
      preview: null,
      motion: null,
    };
    if (battle.winner) return { info: { kind: "ended", report }, picture };
    if (automatic.has(shown.viewer))
      return { info: { kind: "automatic" }, picture: { ...picture, targets: [], healed: [] } };
    if (advice) return { info: { kind: advice }, picture };
    if (!hex && !command && shown.active !== shown.viewer) return { info: { kind: "waiting" }, picture };
    if (!hex && !command)
      return { info: { kind: "hint", known: knowsHow(), targets: targets.length > 0 }, picture };
    if (!command) {
      if (!hex) return { info: { kind: "waiting" }, picture };
      const wish = wishAt(story, battle, action, hex);
      const answer = wish && session.preview(wish);
      const refusal = answer && !answer.ok ? answer.reason : null;
      return { info: { kind: "hex", hex, refusal }, picture };
    }
    const result = session.preview(command);
    if (!result.ok)
      return { info: hex ? { kind: "hex", hex, refusal: result.reason } : { kind: "waiting" }, picture };
    const { events } = result;
    const mover = findSquad(battle, battle.active);
    // Where it is then, and not where it was sent: a gate may be in between
    const rests = mover && result.state.battle && findSquad(result.state.battle, mover.id);
    const goes = command.type === "moveSquad" && rests ? { to: rests.hex, squad: mover } : null;
    const lasts = command.type === "moveSquad" && !onlyEnd(legalCommands(story, result.state, shown.viewer));
    const ends = ending ? "now" : command.type !== "moveSquad" || lasts ? null : "then";
    // What the current does with it at the end of the turn, as far as nobody changes anything before
    const flow = goes && result.state.battle ? driftOf(story, result.state.battle) : [];
    return {
      info: {
        kind: "preview",
        events,
        followUp,
        target: asked ? squad : null,
        to: command.type === "moveSquad" ? command.to : null,
        ends,
        harm: goes ? harmAt(story, battle, goes.to, goes.squad.unit) : 0,
        mends: goes ? mendAt(story, battle, goes.to, goes.squad) : 0,
        grants:
          goes && harmAt(story, battle, goes.to, goes.squad.unit) === 0
            ? grantAt(story, battle, goes.to, goes.squad)
            : null,
        drops: goes !== null && dropsAt(story, battle, goes.to),
        sinks: goes && rests && result.state.battle ? sinkingNow(story, result.state.battle, rests) : 0,
        flow,
        by: command.type === "giveOrder" ? "press" : carried ? "drop" : passing ? "click" : "tap",
      },
      picture: { ...picture, preview: previewMarks(battle, [...events, ...flow]) },
    };
  };

  const choose = (next: Choice) => {
    choice = next;
    const { info, picture } = read();
    screen.choose(next.action, info);
    draw(picture);
  };

  const pass = (command: Command) => {
    // At once, so that a second tap does not send it again
    choose(NOTHING);
    session.send(command).catch(onError);
  };

  /** Chosen by the player, so it also shows what has been understood. */
  const send = (command: Command) => {
    frameOf.guide?.did(command);
    pass(command);
  };

  /** All that is left at once, and without looking on: each is only a small gesture. */
  const trainAll = async () => {
    for (;;) {
      const { battle } = session.view().state;
      const command = battle && trainingNow(story, battle);
      if (!command || !(await session.send(command)).ok) break;
    }
    skip();
  };

  const sendByHand = (command: BattleCommand) => {
    movedByHand();
    send(command);
  };

  /** Whoever goes on on the board has thought better of the order. */
  const onBoard = (): Action => (choice.action.kind === "order" ? BASIC : choice.action);

  /** Carried back to where it stands, a figure stays, and does not end its turn. */
  const carry = (hex: Hex | null): BattleCommand | null => {
    const action = onBoard();
    const from = activeHex();
    const home = hex !== null && from !== null && sameHex(hex, from);
    const command = hex && !home ? commandAt(story, battleNow(), action, shown.legal, hex) : null;
    choose({ ...NOTHING, action, hex: home ? null : hex, command, carried: true });
    return command;
  };
  const activeHex = (): Hex | null => {
    const { squads, active } = battleNow();
    return squads.find(({ id }) => id === active)?.hex ?? null;
  };

  const pick = (hex: Hex | null, passing: boolean) => {
    const action = onBoard();
    const command = hex && commandAt(story, battleNow(), action, shown.legal, hex);
    choose({ ...NOTHING, action, hex, command, passing });
  };

  /** Shows the first command of a suggested turn as if the player had chosen it, and tells the rest. */
  const suggest = ([command, second]: readonly BattleCommand[]) => {
    if (command?.type === "giveOrder")
      return choose({ ...NOTHING, action: actionOf(command), command, followUp: [] });
    const hex = command && targetHex(battleNow(), command);
    if (!command || !hex) {
      const end = battleNow().moved ? "adviseEnd" : "adviseDefend";
      return choose({ ...NOTHING, advice: command?.type === "wait" ? "adviseWait" : end });
    }
    const first = session.preview(command);
    const after = first.ok && second ? foresee(story, first.state, second) : null;
    const followUp = after?.ok ? after.events : [];
    choose({ ...NOTHING, action: actionOf(command), hex, command, followUp });
  };

  /**
   * While something is played, any input only skips it: what it was meant for may be gone by then. While the AI plays
   * for this person, there is nothing else to do either.
   */
  const skipped = () => {
    if (!director.playing()) return automatic.has(shown.viewer);
    skip();
    return true;
  };

  const skip = () => {
    sounds?.hush();
    director.skip();
  };

  const automatic = createAutomatic({
    choose: ai.choose,
    // A decided battle stays on the screen until the player has seen enough of it
    shown: () => (director.playing() || shown.state.battle?.winner ? null : shown),
    send: pass,
    onError,
  });

  if (frameOf.watching?.()) automatic.toggle(shown.viewer);

  const { sides } = battleNow();
  const pictures = models
    ? (unit: string, side: Side) => models.picture(unit, sides[side], false, story.look.theme)
    : portraits(story, sides, looks);
  const screen = battleScreen(
    story,
    frameOf,
    letters,
    pictures,
    {
      speed,
      sound: sounds?.channel() ?? null,
      music: musicChannel(story),
      detail: models && chosenDetail(),
      above: models ? readSetting("above") === "true" : null,
    },
    {
      onAction(action) {
        if (skipped()) return;
        const again = sameAction(action, choice.action);
        if (action.kind !== "order") return choose({ ...NOTHING, action: again ? BASIC : action });
        const command = shown.legal.find(({ type }) => type === "giveOrder");
        if (again && command) send(command);
        else
          choose({
            ...NOTHING,
            action: again ? BASIC : action,
            command: again ? null : ((command as BattleCommand) ?? null),
          });
      },
      onInspect(hex) {
        if (!skipped()) choose({ ...NOTHING, action: choice.action, hex });
      },
      onNext() {
        if (skipped()) return;
        const battle = battleNow();
        const commands = commandsOf(story, battle, choice.action, shown.legal);
        const at = choice.command ? commands.findIndex((command) => sameTarget(command, choice.hex)) : -1;
        const command = commands[(at + 1) % commands.length];
        if (command) {
          choose({ ...NOTHING, action: choice.action, command, hex: targetHex(battle, command) });
        }
        function sameTarget(candidate: BattleCommand, hex: Hex | null): boolean {
          const target = targetHex(battle, candidate);
          return target !== null && hex !== null && sameHex(target, hex);
        }
      },
      onAdvise() {
        if (skipped() || shown.legal.length === 0 || choice.advice === "advising") return;
        const asked = shown;
        choose({ ...NOTHING, advice: "advising" });
        ai.advise(asked.state).then((commands) => {
          // The player may have gone on meanwhile
          if (shown === asked && !director.playing()) suggest(commands);
        }, onError);
      },
      onConfirm() {
        if (!skipped() && choice.command) send(choice.command);
      },
      onUndo() {
        if (skipped() || !shown.canUndo) return;
        choose(NOTHING);
        session.undo().catch(onError);
      },
      onRestart() {
        if (skipped() || !shown.canRestart) return;
        choose(NOTHING);
        session.restart().catch(onError);
      },
      onBoon(boon) {
        const command = shown.legal.find((one) => one.type === "takeBoon" && one.boon === boon);
        if (command && !skipped()) send(command);
      },
      onTrain(target, growth) {
        const command = shown.legal.find(
          (one) => one.type === "trainSquad" && one.target === target && one.growth === growth,
        );
        if (command && !skipped()) send(command);
      },
      onTrainAll() {
        if (!skipped()) trainAll().catch(onError);
      },
      onPlain(wanted) {
        if (skipped()) return;
        const command = shown.legal.find(({ type }) => type === wanted);
        if (command) send(command);
      },
      onDone,
      onGuide() {
        frameOf.guide?.next(battleNow());
        if (!director.playing()) choose(choice);
      },
      onAutomatic() {
        const { viewer } = shown;
        automatic.toggle(viewer);
        screen.setAutomatic(automatic.has(viewer));
        // An animation goes on, and what follows it looks at the change by itself
        if (director.playing()) return;
        choose(NOTHING);
        automatic.go();
      },
      onSpeed(next) {
        writeSetting("speed", String(next));
        speed = next;
        if (speed === 0) sounds?.hush();
        director.setSpeed(next);
      },
      onDetail(next) {
        writeSetting("detail", next);
        setDetail(next);
      },
      // Only another view of the same moment: neither skips an animation nor drops a choice
      onTurn: (by) => turn(by),
      onAbove(above) {
        writeSetting("above", String(above));
        rise(above);
      },
    },
  );

  return {
    element: screen.element,
    start() {
      session.subscribe(history.add);
      session.subscribe(director.add);
      const options: BattleViewOptions = {
        parent: screen.boardArea,
        ...{ theme: story.look.theme, place },
        picture: read().picture,
        units: looks,
        might: (now, squad) => changeText(mightOf(story, now, squad)),
        lootText: (loot) => amountsText(story, loot, true),
        onTap(hex) {
          if (skipped()) return;
          const { command, passing } = choice;
          // After a move the mouse still rests on the squad: the click that ends its turn must be meant
          const stray = passing && command?.type === "endTurn";
          if (hex && command && choice.hex && sameHex(hex, choice.hex) && !stray) sendByHand(command);
          else pick(hex, false);
        },
        onAim(hex) {
          if (skipped()) return;
          if (hex) pick(hex, false);
          else choose(NOTHING);
        },
        onPoint(hex) {
          if (director.playing() || automatic.has(shown.viewer)) return;
          if (hex) pick(hex, true);
          else if (choice.passing) choose({ ...NOTHING, action: choice.action });
        },
        onGrab(touches) {
          const mine = shown.active === shown.viewer && !battleNow().winner;
          const hex = mine && !director.playing() && !automatic.has(shown.viewer) ? activeHex() : null;
          return hex && touches(hex) ? hex : null;
        },
        onCarry: (hex) => void carry(hex),
        onDrop(hex) {
          const command = carry(hex);
          if (command) sendByHand(command);
          else choose({ ...choice, carried: false });
        },
        // What lies over the field grows with the letters (style.css)
        insets: { top: (frameOf.guide ? guideSpace() : 50) * letterSize(), bottom: 24 * letterSize() },
        clear: () => overField(screen.element),
        onTick: director.tick,
        still: () => speed === 0,
      };
      const solid = models?.show(options);
      const board = solid ?? flat().showBattle(options);
      if (solid) {
        setDetail = solid.setDetail;
        setDetail(chosenDetail());
        rise = solid.rise;
        rise(readSetting("above") === "true");
      }
      draw = board.show;
      turn = board.turn;
      screen.update(shown);
      screen.setAutomatic(automatic.has(shown.viewer));
      choose(NOTHING);
      const begin = () => {
        session.start();
        // A saved battle goes on where it was left
        goOn();
      };
      const scene = solid && frameOf.prelude && speed > 0 ? duePrelude(story, Object.values(sides)) : null;
      if (scene && solid?.play(scene.skit, begin)) scene.shown();
      else begin();
      // The enemy is heard first: that is what changes from battle to battle
      const { viewer } = shown;
      playMusic(story, sides.attacker === viewer ? [sides.defender, viewer] : [sides.attacker, viewer]);
      return () => {
        sounds?.hush();
        stopMusic();
        board.close();
      };
    },
  };
}

/** What the box of the tutorial covers: on a narrow screen it is higher and lies further down (hud.css). */
const guideSpace = () => (matchMedia("(max-width: 40rem)").matches ? 255 : 130);

/** How much larger than on a phone all texts are. */
const letterSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
