// Plays the factions of a ladder against each other with the AI on both sides, for `npm run peoples` and its test: free
// battles with the same roles on both sides, so that only what a faction can do makes the difference.
import { chooseBattleCommand } from "../../src/ai/battle/choose.ts";
import { SKILLS } from "../../src/ai/battle/skill.ts";
import { apply } from "../../src/core/apply.ts";
import { freeBattle, freePlaces } from "../../src/core/ladderFree.ts";
import { drawnOrder } from "../../src/core/ladderOrders.ts";
import { createRng, seedRng } from "../../src/core/rng.ts";

const MAX_ROUNDS = 30;

/**
 * Every pairing `games` times from either side. Both battles of such a pair share place, size and seed, so neither the
 * board nor the first turn favours a faction. Game by game: whoever stops early has still played all pairings equally often.
 * `against`: only the pairing of `faction` with this one.
 */
export function peopleJobs(def, { games, seed, sizes, faction, against }) {
  const known = (def.free ?? []).map(({ id }) => id);
  for (const size of sizes) if (!known.includes(size)) throw new Error(`Unknown size "${size}": ${known}`);
  const factions = Object.keys(def.armies);
  for (const one of [faction, against])
    if (one && !factions.includes(one)) throw new Error(`Unknown faction "${one}"`);
  if (against && (!faction || faction === against)) throw new Error("A pairing needs two factions");
  const pairs = factions.flatMap((one, index) => factions.slice(index + 1).map((two) => [one, two]));
  const wanted = pairs.filter((pair) => [faction, against].every((one) => !one || pair.includes(one)));
  // Each place once before one comes again, and in another order for another seed
  const places = createRng(seedRng(seed, "peoples")).shuffled(freePlaces(def));
  return Array.from({ length: games }, (_, game) => ({
    place: places[game % places.length],
    size: sizes[game % sizes.length],
    seed: seed + game,
  })).flatMap((game) =>
    wanted.flatMap(([one, two]) => [
      { ...game, own: one, other: two },
      { ...game, own: two, other: one },
    ]),
  );
}

/** `counted`: types of events, to see how often each faction makes use of what only it can do. */
export function playPeoples(rules, def, { seed, ...choice }, level, counted = []) {
  const seen = {};
  const order = drawnOrder(rules, choice.own, seed);
  let game = freeBattle(rules, def, { ...choice, opponent: level, ...(order && { order }) }, seed);
  while (!game.battle.winner && game.battle.round <= MAX_ROUNDS) {
    const command = chooseBattleCommand(rules, game.battle, SKILLS[level], game.random);
    const result = apply(rules, game, command);
    if (!result.ok) throw new Error(`${command.type}: ${result.reason}`);
    const { squads, sides } = game.battle;
    for (const event of result.events) {
      const by = counted.includes(event.type) && squads.find(({ id }) => id === event.squad);
      if (!by) continue;
      const name = `${event.type} ${sides[by.side]}`;
      seen[name] = (seen[name] ?? 0) + 1;
    }
    game = result.state;
  }
  const { winner, round } = game.battle;
  return { winner: winner && (winner === "attacker" ? choice.own : choice.other), round, seen };
}

/**
 * The pack with other values for a faction, a kind or a single form, in all ranks at once: "dwarves.health=+8%",
 * "dwarves.axeman.speed=+1", "humans.guard.abilities.0.reload=+1". Units without such a value stay as they are.
 */
export function tuned(rules, changes) {
  // One by one: the ranks of a kind share their abilities, and each would add to the same one
  const copy = { ...rules, units: rules.units.map((unit) => structuredClone(unit)) };
  for (const change of changes) {
    const [, who, path, by, percent] =
      change.match(/^(.+?)\.((?:abilities\.\d+\.)?[a-zA-Z]+)=([+-]\d+)(%?)$/) ?? [];
    let found = 0;
    for (const unit of copy.units) {
      if (!who || (unit.id !== who && !unit.id.startsWith(`${who}.`))) continue;
      const keys = path.split(".");
      const last = keys.pop();
      const target = keys.reduce((part, key) => part?.[key], unit);
      if (typeof target?.[last] !== "number") continue;
      target[last] = percent
        ? Math.round((target[last] * (100 + Number(by))) / 100)
        : target[last] + Number(by);
      found++;
    }
    // A typing error would otherwise measure nothing
    if (found === 0) throw new Error(`cannot tune "${change}"`);
  }
  return copy;
}

/** Percent of the battles won, for each faction against each other one. */
export function peoplesText(jobs, results) {
  const played = jobs
    .map((job, index) => ({ ...job, ...results[index] }))
    .filter((_, index) => results[index]);
  const factions = [...new Set(jobs.flatMap(({ own, other }) => [own, other]))];
  const share = (one, battles) => {
    const decided = battles.filter(({ winner }) => winner);
    if (decided.length === 0) return "-";
    return `${Math.round((100 * decided.filter(({ winner }) => winner === one).length) / decided.length)}`;
  };
  const of = (one) => played.filter(({ own, other }) => own === one || other === one);
  const sizes = [...new Set(jobs.map(({ size }) => size))];
  const width = Math.max(...factions.map((one) => one.length));
  const line = (name, cells) => [name.padEnd(width), ...cells.map((cell) => cell.padStart(6))].join(" ");
  const lines = [
    line("won in %", [
      ...factions.map((one) => one.slice(0, 6)),
      "all",
      "+-",
      ...sizes.map((id) => id.slice(0, 6)),
    ]),
    ...factions.map((one) => {
      const all = of(one);
      return line(one, [
        ...factions.map((two) =>
          share(one, one === two ? [] : all.filter(({ own, other }) => [own, other].includes(two))),
        ),
        share(one, all),
        // Two standard deviations of a coin
        `${Math.round(100 / Math.sqrt(Math.max(1, all.length)))}`,
        ...sizes.map((id) =>
          share(
            one,
            all.filter(({ size }) => size === id),
          ),
        ),
      ]);
    }),
  ];
  const rounds = played.reduce((sum, { round }) => sum + round, 0) / Math.max(1, played.length);
  const left = played.filter(({ winner, own }) => winner === own).length;
  const undecided = played.filter(({ winner }) => !winner).length;
  lines.push(
    `${played.length} battles · ${rounds.toFixed(1)} rounds · attackers won ${left} · undecided ${undecided}`,
  );
  // Both battles of a pair share the board: where the same side wins both, it was not the faction that decided
  const pairs = jobs.flatMap((job, index) =>
    index % 2 === 0 && results[index]?.winner && results[index + 1]?.winner
      ? [[results[index].winner === job.own, results[index + 1].winner === jobs[index + 1].own]]
      : [],
  );
  const [twice, never] = [true, false].map(
    (side) => pairs.filter((won) => won.every((one) => one === side)).length,
  );
  lines.push(
    `${pairs.length} boards played from both sides · the same side won both: attacker ${twice}, defender ${never}`,
  );
  if (played.length < jobs.length)
    lines.push(`${jobs.length - played.length} battles not played for lack of time`);
  return lines.join("\n");
}
