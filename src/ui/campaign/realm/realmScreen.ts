// So many rounds until the enemy is there: the map, what was chosen on it, and what there is to spend. Everything but a battle happens
// here, and each step is handed on at once, to be kept.
import type { CampaignState } from "../../../core/campaign.ts";
import type { Raid } from "../../../core/campaignBattle.ts";
import { distance, type Hex, hexKey, sameHex } from "../../../core/hex.ts";
import { foesOf, marchTo, nearestTo, reachOf, routeTo } from "../../../core/realm/march.ts";
import { endRound } from "../../../core/realm/round.ts";
import { build, chancesOf, dismiss, found, hire, train } from "../../../core/realm/settle.ts";
import {
  type Band,
  bandOf,
  guardsOf,
  halvesOf,
  hostOn,
  isExplored,
  isGuarded,
  landOf,
  placeOn,
  type RealmState,
  settlementOn,
  spotOf,
} from "../../../core/realm/state.ts";
import type { Difficulty } from "../../../core/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { ActDef, ChapterDef } from "../../../story/campaign.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { opponentName } from "../../battle/setupScreen.ts";
import { button, sureButton } from "../../button.ts";
import { el } from "../../el.ts";
import { fold } from "../../fold.ts";
import { storyHash } from "../../route.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { armyCard, marchCard, settlementCard, type Told } from "./realmCards.ts";
import { coming, goal, purse } from "./realmGoal.ts";
import { lookAt, realmMap } from "./realmMap.ts";
import {
  chancesText,
  foundText,
  newsText,
  oddsText,
  priceText,
  settlementName,
  stepsText,
  unitsText,
} from "./realmText.ts";
import { zoomable } from "./realmZoom.ts";

export type OnRealm = {
  readonly leaderOf: (band: Band) => Leader;
  /** A card for everybody who may rise. */
  readonly rising: readonly HTMLElement[];
  /** Null: nobody has lost, or it is as easy as it gets. */
  readonly easier: { readonly level: Difficulty; readonly take: () => void } | null;
  readonly badges: readonly HTMLElement[];
  /** What to tell as soon as it is open. */
  readonly news: readonly string[];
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
  let messages = on.news;
  let walked: readonly Hex[] | null = null;
  if (!chosenBand || !bandOf(realm, chosenBand)) chosenBand = realm.bands[0]?.person ?? null;

  const top = el("header", { class: "realm-top" });
  const middle = el("div", { class: "realm-middle" });
  const below = el("div", { class: "realm-below" });
  const buttons = zoomable(middle);
  const element = el("div", { class: "realm" }, top, middle, below);

  const step = (next: RealmState, ...told: readonly string[]) => {
    realm = next;
    messages = [...told, ...on.onKeep(next)];
    draw();
  };
  const choose = (hex: Hex | null) => {
    chosen = hex;
    messages = [];
    draw();
    below.scrollTop = 0;
  };
  const pick = (person: string) => {
    chosenBand = person;
    // A second tap leads into the settlement below
    choose(null);
  };
  const go = (band: Band, hex: Hex) => {
    const { state: moved, found: got } = marchTo(story, def, realm, band.person, hex);
    chosen = null;
    walked = routeTo(story, def, realm, band, hex)?.hexes ?? null;
    step(moved, ...(got ? [foundText(story, got)] : []));
  };

  const endButton = () => {
    const end = () => {
      const { state: next, news } = endRound(story, def, realm);
      step(next, ...news.map((one) => newsText(story, next.settlements, one)));
      if (news.some(({ type }) => type === "due")) on.onDue();
    };
    return button(t("realm.end"), end, "primary");
  };

  /** Somebody in the way: who they are, what there is to gain, and how it would go. */
  function foeCard(hex: Hex, band: Band | null): HTMLElement {
    const host = hostOn(def, realm, hex);
    const place = placeOn(def, hex);
    const guards = place && guardsOf(def, realm, place);
    const about: string[] = [];
    if (host?.visit) about.push(text(`chapter.${host.visit}.aim`));
    const camp = def.places.find(({ id }) => id === host?.errand);
    if (host && camp) {
      about.push(text(`settlement.${host.id}.errand`));
      const show = t("realm.showCamp", { place: text(`place.${camp.id}`) });
      return cardOf(text(`settlement.${host.id}`), about, [
        button(
          show,
          () => {
            choose(spotOf(camp));
            lookAt(middle.firstElementChild as HTMLElement, def, spotOf(camp));
          },
          "primary",
        ),
      ]);
    }
    const asked = place && def.settlements.find(({ errand }) => errand === place.id);
    if (guards && asked && hostOn(def, realm, spotOf(asked)) && isExplored(realm, spotOf(asked)))
      about.push(t("realm.asked", { settlement: text(`settlement.${asked.id}`) }));
    if (guards)
      about.push(
        t("realm.guards", {
          faction: text(`faction.${guards.faction}`),
          units: unitsText(story, guards.units),
        }),
      );
    if (guards?.boss || act.chapters.some(({ id, boss }) => boss && id === host?.visit))
      about.push(t("realm.boss"));
    if (guards && place?.gain) about.push(t("realm.loot", { amounts: priceText(story, place.gain) }));
    if (place?.income) about.push(t("realm.income", { amounts: priceText(story, place.income) }));
    const terrain = landOf(def).get(hexKey(hex))?.terrain;
    const title = host
      ? text(`settlement.${host.id}`)
      : text(place && (guards || place.income) ? `place.${place.id}` : `terrain.${terrain}`);
    const actions: Node[] = [];
    if (band && (host || guards)) {
      const { name } = on.leaderOf(band);
      about.push(t("realm.odds", { name, odds: oddsText(on.odds(realm, band.person, hex)) }));
      if (foesOf(def, realm, band).some((one) => sameHex(one, hex)))
        actions.push(
          button(
            t(host ? "realm.visit" : "realm.attack", { name }),
            () =>
              host?.visit ? on.onFight(host.visit, band.person) : on.onRaid({ person: band.person, hex }),
            "primary",
          ),
        );
      else {
        const near = nearTo(band, hex);
        if (near) {
          about.push(routeText(band, near));
          actions.push(button(t("realm.approach", { name }), () => go(band, near), "primary"));
        } else about.push(t(distance(band.hex, hex) === 1 ? "realm.tired" : "realm.tooFar", { name }));
      }
    } else if (band && !sameHex(band.hex, hex)) {
      if (reachOf(story, def, realm, band).has(hexKey(hex))) {
        about.push(routeText(band, hex));
        actions.push(
          button(t("realm.goHere", { name: on.leaderOf(band).name }), () => go(band, hex), "primary"),
        );
      } else about.push(t("realm.tooFar", { name: on.leaderOf(band).name }));
    }
    return cardOf(title, about, actions);
  }

  const cardOf = (title: string, about: readonly string[], actions: readonly Node[]) =>
    el(
      "section",
      { class: "realm-card" },
      el("h2", {}, title),
      ...about.map((line) => el("p", {}, line)),
      el("div", { class: "realm-row" }, ...actions),
    );

  const nearTo = (band: Band, hex: Hex) => nearestTo(story, def, realm, band, hex);

  function routeText(band: Band, to: Hex): string {
    const cost = routeTo(story, def, realm, band, to)?.cost ?? 0;
    return t("realm.route", { steps: stepsText(cost), left: stepsText(halvesOf(band) - cost) });
  }

  /** The way to what was chosen, or as near to it as the army gets. */
  function routeFor(band: Band, hex: Hex): readonly Hex[] | null {
    const guarded = hostOn(def, realm, hex) || isGuarded(def, realm, hex);
    const to = guarded ? nearTo(band, hex) : hex;
    return (to && routeTo(story, def, realm, band, to)?.hexes) ?? null;
  }

  /** Who has steps left and where something can be done: each one leads there. */
  function open(band: Band | null): HTMLElement {
    const homes = realm.settlements.flatMap((home) => {
      const chances = chancesOf(story, def, realm, home);
      const what = `${settlementName(story, home)}: ${chancesText(chances)}`;
      return chances.length > 0 ? [button(what, () => choose(home.hex))] : [];
    });
    const armies = realm.bands
      .filter((one) => one.person !== band?.person && halvesOf(one) > 0)
      .map((one) =>
        button(
          `${on.leaderOf(one).name}: ${t("realm.steps", { steps: stepsText(halvesOf(one)), march: def.march })}`,
          () => pick(one.person),
        ),
      );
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

  function card(band: Band | null): HTMLElement[] {
    const told: Told = { story, def, realm, picture };
    const home = chosen && settlementOn(realm, chosen);
    if (home) {
      const reached = band && reachOf(story, def, realm, band).has(hexKey(home.hex));
      const enter = reached
        ? [button(t("realm.goHere", { name: on.leaderOf(band).name }), () => go(band, home.hex))]
        : [];
      return [
        ...enter,
        settlementCard(told, home, {
          onBuild: (id) => step(build(def, realm, home.id, id)),
          onHire: (unit) => step(hire(story, def, realm, home.id, unit)),
        }),
      ];
    }
    if (chosen) return [foeCard(chosen, band)];
    if (!band) return [];
    const { person } = band;
    return [
      armyCard(told, band, on.leaderOf(band), {
        onTrain: (index, to) => step(train(story, def, realm, person, index, to)),
        onDismiss: (index) => step(dismiss(realm, person, index)),
        onFound: () => {
          chosen = band.hex;
          step(found(def, realm, person));
        },
      }),
    ];
  }

  let looked: string | null = null;
  function draw(): void {
    const band = chosenBand ? bandOf(realm, chosenBand) : null;
    const before = middle.firstElementChild;
    const [left, up] = [before?.scrollLeft ?? 0, before?.scrollTop ?? 0];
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
    const route = band && chosen && routeFor(band, chosen);
    const faces = { picture, painting, leaderOf: on.leaderOf };
    const map = realmMap(story, def, { realm, band, chosen, route, walked }, faces, {
      // The first tap shows the way, the second one goes it
      onGo: (hex) => band && (chosen && sameHex(chosen, hex) ? go(band, hex) : choose(hex)),
      onChoose: choose,
      onBand: pick,
    });
    walked = null;
    middle.replaceChildren(map, buttons);
    map.scrollLeft = left;
    map.scrollTop = up;
    if (band && looked !== band.person) {
      looked = band.person;
      // Only once it has a size
      requestAnimationFrame(() => lookAt(map, def, band.hex));
    }
    below.replaceChildren(
      ...(messages.length > 0
        ? [
            el(
              "ul",
              { class: "realm-news", attrs: { "aria-live": "polite" } },
              ...messages.map((one) => el("li", {}, one)),
            ),
          ]
        : []),
      ...(chosen ? [button(t("realm.toArmy"), () => choose(null), "quiet")] : []),
      ...(!chosen && band ? [marchCard({ story, def, realm, picture }, band, on.leaderOf(band).name)] : []),
      ...(!chosen && on.easier
        ? [
            button(
              t("campaign.easier", { level: opponentName(story, on.easier.level) }),
              on.easier.take,
              "quiet",
            ),
          ]
        : []),
      ...(!chosen && on.onListen ? [button(t("campaign.listen"), on.onListen)] : []),
      ...(chosen ? [] : [open(band)]),
      ...card(band),
      ...(chosen
        ? []
        : [
            ...(on.rising.length > 0
              ? [
                  fold(
                    "realm-rising",
                    el("summary", {}, t("realm.rising", { count: on.rising.length })),
                    ...on.rising,
                  ),
                ]
              : []),
            coming(story, act, band && ((chapter) => on.against(realm, band.person, chapter))),
            fold(
              "realm-help",
              el("summary", {}, t("realm.help")),
              ...(["march", "places", "build", "battle", "people"] as const).map((id) =>
                el("p", {}, t(`realm.help.${id}`, { march: def.march, wins: def.proven ?? 0 })),
              ),
            ),
            ...on.badges,
            sureButton(t("campaign.restart"), t("campaign.restartSure"), on.onRestart, { extra: "quiet" }),
          ]),
    );
  }
  element.setAttribute("aria-label", text(`act.${act.id}`));
  draw();
  return element;
}
