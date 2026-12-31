// So many rounds until the enemy is there: the map, what was chosen on it, and what there is to spend. Everything but a battle happens
// here, and each step is handed on at once, to be kept.
import type { CampaignState } from "../../../core/campaign.ts";
import type { Raid } from "../../../core/campaignBattle.ts";
import { distance, type Hex, hexFrom, hexKey, sameHex } from "../../../core/hex.ts";
import { foesOf, marchTo, reachOf } from "../../../core/realm/march.ts";
import { endRound } from "../../../core/realm/round.ts";
import { build, dismiss, found, hire, train } from "../../../core/realm/settle.ts";
import {
  type Band,
  bandOf,
  guardsOf,
  hostOn,
  incomeOf,
  placeOn,
  type RealmState,
  settlementOn,
} from "../../../core/realm/state.ts";
import type { Difficulty } from "../../../core/state.ts";
import { storyText, t } from "../../../i18n/i18n.ts";
import type { ActDef } from "../../../story/campaign.ts";
import type { RealmDef } from "../../../story/realm.ts";
import type { StoryPack } from "../../../story/types.ts";
import { opponentName } from "../../battle/setupScreen.ts";
import { button, sureButton } from "../../button.ts";
import { el } from "../../el.ts";
import { fold } from "../../fold.ts";
import { storyHash } from "../../route.ts";
import { signedText } from "../../world/worldEventText.ts";
import type { UnitPicture } from "../../world/worldInfo.ts";
import { armyCard, settlementCard, type Told } from "./realmCards.ts";
import { lookAt, realmMap } from "./realmMap.ts";
import { foundText, newsText, oddsText, priceText, settlementName, unitsText } from "./realmText.ts";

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
  if (!chosenBand || !bandOf(realm, chosenBand)) chosenBand = realm.bands[0]?.person ?? null;

  const top = el("header", { class: "realm-top" });
  const middle = el("div", { class: "realm-middle" });
  const below = el("div", { class: "realm-below" });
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
  const go = (band: Band, hex: Hex) => {
    const { state: moved, found: got } = marchTo(story, def, realm, band.person, hex);
    chosen = null;
    step(moved, ...(got ? [foundText(story, got)] : []));
  };

  function goal(): HTMLElement {
    const left = def.rounds - realm.round + 1;
    const bar = el("progress", {
      attrs: {
        max: def.rounds,
        value: realm.round - 1,
        "aria-label": t("realm.round", { round: realm.round, rounds: def.rounds }),
      },
    });
    return el(
      "div",
      { class: "realm-goal" },
      el(
        "strong",
        {},
        (left === 1 ? text(`act.${act.id}.last`) : text(`act.${act.id}.goal`)).replace("{count}", `${left}`),
      ),
      bar,
    );
  }

  function purse(): HTMLElement {
    const income = incomeOf(def, realm);
    return el(
      "ul",
      { class: "realm-purse" },
      ...Object.keys(def.purse).map((id) =>
        el(
          "li",
          {},
          `${text(`resource.${id}`)} `,
          el("strong", {}, `${realm.purse[id] ?? 0}`),
          el("span", { class: "muted" }, ` ${signedText(income[id] ?? 0)}`),
        ),
      ),
    );
  }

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
    if (guards)
      about.push(
        t("realm.guards", {
          faction: text(`faction.${guards.faction}`),
          units: unitsText(story, guards.units),
        }),
      );
    if (place?.income) about.push(t("realm.income", { amounts: priceText(story, place.income) }));
    const title = host ? text(`settlement.${host.id}`) : place ? text(`place.${place.id}`) : "";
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
      else actions.push(...approach(band, hex, name));
    } else if (band && !sameHex(band.hex, hex)) {
      if (reachOf(story, def, realm, band).has(hexKey(hex)))
        actions.push(
          button(t("realm.goHere", { name: on.leaderOf(band).name }), () => go(band, hex), "primary"),
        );
      else about.push(t("realm.tooFar", { name: on.leaderOf(band).name }));
    }
    return el(
      "section",
      { class: "realm-card" },
      el("h2", {}, title),
      ...about.map((line) => el("p", {}, line)),
      el("div", { class: "realm-row" }, ...actions),
    );
  }

  /** As near as possible, and with a step left for the attack if there is one. */
  function approach(band: Band, hex: Hex, name: string): Node[] {
    if (distance(band.hex, hex) === 1) return [el("p", { class: "muted" }, t("realm.tired", { name }))];
    const near = [...reachOf(story, def, realm, band)]
      .map(hexFrom)
      .filter((one) => distance(one, hex) < distance(band.hex, hex))
      .map((one) => ({ one, after: marchTo(story, def, realm, band.person, one).state }))
      .map(({ one, after }) => ({ one, moves: bandOf(after, band.person)?.moves ?? 0 }))
      .sort((a, b) => distance(a.one, hex) - distance(b.one, hex) || b.moves - a.moves)[0];
    if (!near) return [el("p", { class: "muted" }, t("realm.tooFar", { name }))];
    const closer = () => {
      const { state: moved, found: got } = marchTo(story, def, realm, band.person, near.one);
      step(moved, ...(got ? [foundText(story, got)] : []));
    };
    return [button(t("realm.approach", { name }), closer, "primary")];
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
    const under = settlementOn(realm, band.hex);
    return [
      ...(under
        ? [
            button(
              t("realm.toSettlement", { settlement: settlementName(story, under) }),
              () => choose(under.hex),
              "primary",
            ),
          ]
        : []),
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

  function coming(): HTMLElement {
    const chapters = def.columns.flatMap((id) => act.chapters.find((one) => one.id === id) ?? []);
    return fold(
      "realm-coming",
      el("summary", {}, t("realm.coming")),
      ...chapters.map(({ id, battle }) =>
        el(
          "p",
          {},
          el("strong", {}, `${text(`chapter.${id}`)}: `),
          unitsText(
            story,
            battle.defender.squads.map(({ unit }) => unit),
          ),
        ),
      ),
      el("p", { class: "muted" }, t("realm.comingAdvice")),
    );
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
      goal(),
      purse(),
      endButton(),
    );
    const map = realmMap(story, def, { realm, band, chosen }, picture, painting, on.leaderOf, {
      onGo: (hex) => band && go(band, hex),
      onChoose: choose,
      onBand: (person) => {
        chosenBand = person;
        // A second tap leads into the settlement below
        choose(null);
      },
    });
    middle.replaceChildren(map);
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
            coming(),
            fold(
              "realm-help",
              el("summary", {}, t("realm.help")),
              ...(["build", "march", "battle", "people"] as const).map((id) =>
                el("p", {}, t(`realm.help.${id}`)),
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
