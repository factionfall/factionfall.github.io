// So many rounds until the enemy is there: the map or a settlement on it, what was chosen there, and what there is to spend. Everything
// but a battle happens here, and each step is handed on at once, to be kept.
import type { CampaignState } from "../../../core/campaign.ts";
import type { Raid } from "../../../core/campaignBattle.ts";
import { type Hex, hexKey, neighbours, sameHex } from "../../../core/hex.ts";
import { marchTo, reachOf, routeTo } from "../../../core/realm/march.ts";
import { endRound } from "../../../core/realm/round.ts";
import { build, canRise, chancesOf, dismiss, found, hire, train } from "../../../core/realm/settle.ts";
import {
  type Band,
  bandOf,
  halvesOf,
  landOf,
  type RealmState,
  type Settlement,
  settlementOn,
} from "../../../core/realm/state.ts";
import { terrainDef } from "../../../core/rules.ts";
import type { Difficulty } from "../../../core/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { ActDef, ChapterDef } from "../../../story/campaign.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { SoundCue } from "../../../story/sound.ts";
import type { StoryPack } from "../../../story/types.ts";
import { opponentName } from "../../battle/setupScreen.ts";
import { button, sureButton } from "../../button.ts";
import { el } from "../../el.ts";
import { fold, reveal } from "../../fold.ts";
import { keepPlace } from "../../keepPlace.ts";
import { storyHash } from "../../route.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { armyPanel, type Picked } from "./armyPanel.ts";
import { foeCard, routeFor } from "./foeCard.ts";
import { marchCard, marchHint, type Told } from "./realmCards.ts";
import { coming, goal, purse } from "./realmGoal.ts";
import { lookAt, realmMap } from "./realmMap.ts";
import { chancesText, foundText, newsText, settlementName, stepsText } from "./realmText.ts";
import { zoomable } from "./realmZoom.ts";
import { structureCard, townCard } from "./town/townPanel.ts";
import { type InTown, type TownPictures, townView } from "./town/townView.ts";

export type OnRealm = {
  readonly leaderOf: (band: Band) => Leader;
  /** A card for everybody who may rise. */
  readonly rising: readonly { readonly person: string; readonly card: HTMLElement }[];
  /** Null: nobody has lost, or it is as easy as it gets. */
  readonly easier: { readonly level: Difficulty; readonly take: () => void } | null;
  readonly badges: readonly HTMLElement[];
  /** What to tell as soon as it is open. */
  readonly news: readonly string[];
  /** What settlements look like from the inside. Null: only signs. */
  readonly town: TownPictures | null;
  /** `unit`: in its own voice. */
  readonly play: (cue: SoundCue, unit?: string) => void;
  /** What else has come of it. */
  readonly onKeep: (realm: RealmState) => readonly string[];
  /** The enemy is there: something else has to be shown. */
  readonly onDue: () => void;
  readonly onFight: (chapter: string, person: string) => void;
  readonly onRaid: (raid: Raid) => void;
  /** In percent, see `oddsIn`. */
  readonly odds: (realm: RealmState, person: string, hex: Hex) => number;
  /** The same against a column of the enemy, as the army is now. */
  readonly against: (realm: RealmState, person: string, chapter: ChapterDef) => string;
  /** Null: nobody has anything to tell. */
  readonly onListen: (() => void) | null;
  readonly onRestart: () => void;
};
type Leader = { readonly name: string; readonly unit: string };

/** Also after a battle: who was chosen before. */
let chosenBand: string | null = null;

export function realmScreen(
  story: StoryPack,
  act: ActDef & { readonly realm: RealmDef },
  state: CampaignState & { readonly realm: RealmState },
  picture: UnitPicture,
  painting: HTMLElement | null,
  on: OnRealm,
): HTMLElement {
  const def = act.realm;
  const text = (key: string) => storyText(story.texts, key);
  let realm = state.realm;
  let chosen: Hex | null = null;
  /** In the settlement, and in the army. */
  let structure: string | null = null;
  let picked: Picked = null;
  let messages = on.news;
  let walked: readonly Hex[] | null = null;
  /** What is new since the last picture: it jumps into sight. */
  let fresh: readonly string[] = [];
  let risen: Picked = null;
  let says: InTown["says"] = null;
  /** How often somebody has been asked, so that each time something else is said. */
  let asked = 0;
  if (!chosenBand || !bandOf(realm, chosenBand)) chosenBand = realm.bands[0]?.person ?? null;

  const top = el("header", { class: "realm-top" });
  const middle = el("div", { class: "realm-middle" });
  const below = el("div", { class: "realm-below" });
  const buttons = zoomable(middle);
  const element = el("div", { class: "realm" }, top, middle, below);

  const redraw = () => {
    keepPlace(element, draw);
    [fresh, risen, says, walked] = [[], null, null, null];
  };
  const step = (next: RealmState, ...told: readonly string[]) => {
    realm = next;
    messages = [...told, ...on.onKeep(next)];
    redraw();
  };
  const choose = (hex: Hex | null) => {
    chosen = hex;
    [structure, picked, messages] = [null, null, []];
    redraw();
    below.scrollTop = 0;
  };
  const pickBand = (person: string) => {
    chosenBand = person;
    // A second tap leads into the settlement below
    choose(null);
  };
  const go = (band: Band, hex: Hex) => {
    const { state: moved, found: got } = marchTo(story, def, realm, band.person, hex);
    // Whoever comes home wants to see what there is
    chosen = settlementOn(moved, hex) ? hex : null;
    [structure, picked] = [null, null];
    walked = routeTo(story, def, realm, band, hex)?.hexes ?? null;
    on.play("step");
    step(moved, ...(got ? [foundText(story, got)] : []));
  };

  const endButton = () => {
    const end = () => {
      const { state: next, news } = endRound(story, def, realm);
      fresh = news.flatMap((one) => (one.type === "built" ? [one.structure] : []));
      step(next, ...news.map((one) => newsText(story, next.settlements, one)));
      if (news.some(({ type }) => type === "due")) on.onDue();
    };
    return button(t("realm.end"), end, "primary");
  };

  /** Where something can be done, and who has steps left: each one leads there. */
  function open(band: Band | null): HTMLElement {
    const homes = realm.settlements.flatMap((home) => {
      const chances = chancesOf(def, realm, home);
      const what = `${settlementName(story, home)}: ${chancesText(chances)}`;
      return chances.length > 0 ? [button(what, () => choose(home.hex))] : [];
    });
    const armies = realm.bands
      .filter((one) => one.person !== band?.person)
      .filter((one) => halvesOf(one) > 0 || canRise(story, def, realm, one))
      .map((one) => {
        const { name } = on.leaderOf(one);
        const steps = t("realm.steps", { steps: stepsText(halvesOf(one)), march: def.march });
        const rises = canRise(story, def, realm, one) ? "▲ " : "";
        return button(`${rises}${name}: ${steps}`, () => pickBand(one.person));
      });
    const idle = homes.length + armies.length === 0 && (!band || halvesOf(band) === 0);
    return el(
      "div",
      { class: "realm-open" },
      ...(idle ? [el("p", {}, t("realm.done"))] : []),
      ...(homes.length + armies.length > 0
        ? [el("h3", {}, t("realm.open")), el("div", { class: "realm-row" }, ...homes, ...armies)]
        : []),
    );
  }

  function army(told: Told, band: Band): HTMLElement {
    const { person } = band;
    const here = settlementOn(realm, band.hex);
    // The nearest place is the one where it stands
    const source = here?.faction === band.faction ? here : realm.settlements.find(sends(band));
    const first = source?.built.find((id) => hiresIn(id, band.faction));
    return armyPanel(
      told,
      band,
      on.leaderOf(band),
      { picked, fresh: risen, rising: on.rising.find((one) => one.person === person)?.card ?? null },
      {
        onPick: (who) => {
          picked = who;
          redraw();
          const card = below.querySelector<HTMLElement>(".fighters + *");
          if (who !== null && card) reveal(card, "nearest");
        },
        onTrain: (index, to) => {
          risen = index;
          on.play("heal");
          step(train(story, def, realm, person, index, to));
        },
        onDismiss: (index) => {
          picked = null;
          step(dismiss(realm, person, index));
        },
        onFound: () => {
          chosen = band.hex;
          on.play("barrier");
          step(found(def, realm, person));
        },
        onMore:
          source && first
            ? () => {
                choose(source.hex);
                enter(source, first);
              }
            : null,
      },
    );
  }
  const hiresIn = (id: string, faction: string) =>
    (def.structures.find((one) => one.id === id)?.hires?.[faction]?.length ?? 0) > 0;
  const sends = (band: Band) => (home: Settlement) =>
    home.faction === band.faction && home.built.some((id) => hiresIn(id, band.faction));

  /** To a structure. Whoever works there has something to say. */
  function enter(home: Settlement, id: string | null): void {
    [structure, picked, messages] = [id, null, []];
    const count = on.town?.look.says ?? 0;
    if (id && count > 0 && home.built.includes(id))
      says = { who: id, text: called(`structure.${id}.said`, count) };
    redraw();
    below.scrollTop = 0;
  }
  /** A town stands on paving, but around it grows what grows there. */
  function groundAt(hex: Hex): string {
    const fields = [...neighbours(hex), hex].flatMap((one) => landOf(def).get(hexKey(one))?.terrain ?? []);
    const open = fields.filter((id) => terrainDef(story, id).moveCost !== null);
    const often = (id: string) => open.filter((one) => one === id).length;
    return open.reduce((most, id) => (often(id) > often(most) ? id : most));
  }
  const called = (key: string, count: number) => text(`${key}.${(asked++ % count) + 1}`);

  function town(told: Told, home: Settlement, band: Band | null): readonly [HTMLElement, HTMLElement[]] {
    const guest = [band, ...realm.bands].find((one) => one !== null && sameHex(one.hex, home.hex)) ?? null;
    const view = townView(
      told,
      on.town,
      {
        ...{ home, band: guest, leader: guest && on.leaderOf(guest), chosen: structure, fresh, says },
        terrain: groundAt(home.hex),
      },
      {
        onChoose: (id) => enter(home, id),
        onPet: () => {
          const { pet } = on.town?.look ?? {};
          if (!pet) return;
          on.play("cast", pet.voice);
          says = { who: "pet", text: called("pet", pet.says) };
          redraw();
        },
        onLeave: () => choose(null),
        onNext:
          realm.settlements.length > 1
            ? () => {
                const at = realm.settlements.findIndex(({ id }) => id === home.id);
                choose(realm.settlements[(at + 1) % realm.settlements.length]?.hex ?? null);
              }
            : null,
      },
    );
    const reached = band && !guest && reachOf(story, def, realm, band).has(hexKey(home.hex));
    const comes = reached
      ? [button(t("realm.goHere", { name: on.leaderOf(band).name }), () => go(band, home.hex), "primary")]
      : [];
    if (structure === null)
      return [view, [townCard(told, home, guest !== null), ...comes, ...(guest ? [army(told, guest)] : [])]];
    const id = structure;
    const card = structureCard(told, home, id, {
      onBuild: () => {
        fresh = [id];
        on.play("barrier");
        step(build(def, realm, home.id, id));
      },
      onHire: (unit) => {
        fresh = ["army"];
        on.play("shield");
        step(hire(story, def, realm, home.id, unit));
      },
    });
    return [view, [button(t("realm.toSquare"), () => enter(home, null), "quiet"), card, ...comes]];
  }

  /** What an army sees around it, and everything that is not needed each round. */
  function usual(told: Told, band: Band | null): HTMLElement[] {
    const others = on.rising.filter(({ person }) => !bandOf(realm, person)).map(({ card }) => card);
    const { easier, onListen } = on;
    return [
      ...(band
        ? [
            marchCard(told, band, on.leaderOf(band).name),
            army(told, band),
            ...marchHint(told, band, on.leaderOf(band).name),
          ]
        : []),
      ...(easier
        ? [button(t("campaign.easier", { level: opponentName(story, easier.level) }), easier.take, "quiet")]
        : []),
      ...(onListen ? [button(t("campaign.listen"), onListen)] : []),
      open(band),
      ...(others.length > 0
        ? [fold("realm-rising", el("summary", {}, t("realm.rising", { count: others.length })), ...others)]
        : []),
      coming(story, act, band && ((chapter) => on.against(realm, band.person, chapter))),
      fold(
        "realm-help",
        el("summary", {}, t("realm.help")),
        ...(["march", "places", "build", "battle", "people"] as const).map((id) =>
          el("p", {}, t(`realm.help.${id}`, { march: def.march, wins: def.proven ?? 0 })),
        ),
      ),
      fold(
        "realm-rest",
        el("summary", {}, t("realm.rest")),
        ...on.badges,
        sureButton(t("campaign.restart"), t("campaign.restartSure"), on.onRestart, { extra: "quiet" }),
      ),
    ];
  }

  let looked: string | null = null;
  let place = { left: 0, up: 0 };
  function draw(): void {
    const band = chosenBand ? bandOf(realm, chosenBand) : null;
    const told: Told = { story, def, realm, picture };
    const before = middle.querySelector(".realm-map");
    if (before) place = { left: before.scrollLeft, up: before.scrollTop };
    top.replaceChildren(
      el(
        "a",
        { class: "button", attrs: { href: storyHash(story.id), "aria-label": t("campaign.back") } },
        "←",
      ),
      goal(story, act, realm),
      purse(story, def, realm),
      endButton(),
    );
    const news = el(
      "ul",
      { class: "realm-news", attrs: { "aria-live": "polite" } },
      ...messages.map((one) => el("li", {}, one)),
    );
    const told0 = messages.length > 0 ? [news] : [];
    const home = chosen && settlementOn(realm, chosen);
    if (home) {
      const [view, cards] = town(told, home, band);
      middle.replaceChildren(view);
      below.replaceChildren(...told0, ...cards);
      return;
    }
    const route = band && chosen && routeFor(told, band, chosen);
    const faces = { picture, painting, leaderOf: on.leaderOf };
    const map = realmMap(story, def, { realm, band, chosen, route, walked }, faces, {
      // The first tap shows the way, the second one goes it
      onGo: (hex) => band && (chosen && sameHex(chosen, hex) ? go(band, hex) : choose(hex)),
      onChoose: choose,
      onBand: pickBand,
    });
    middle.replaceChildren(map, buttons);
    map.scrollLeft = place.left;
    map.scrollTop = place.up;
    if (band && looked !== band.person) {
      looked = band.person;
      // Only once it has a size
      requestAnimationFrame(() => lookAt(map, def, band.hex));
    }
    below.replaceChildren(
      ...told0,
      ...(chosen
        ? [
            button(t("realm.toArmy"), () => choose(null), "quiet"),
            foeCard(told, act.chapters, chosen, band, {
              nameOf: (one) => on.leaderOf(one).name,
              odds: (person, hex) => on.odds(realm, person, hex),
              onGo: (hex) => band && go(band, hex),
              onShow: (hex) => {
                choose(hex);
                lookAt(middle.firstElementChild as HTMLElement, def, hex);
              },
              onFight: on.onFight,
              onRaid: on.onRaid,
            }),
          ]
        : usual(told, band)),
    );
  }
  element.addEventListener("keydown", ({ key }) => key === "Escape" && chosen && choose(null));
  element.setAttribute("aria-label", text(`act.${act.id}`));
  redraw();
  return element;
}
