// Events of a battle as lines of text, for the preview and the log.
import type { Foreseen, Span } from "../../core/battle/foresee.ts";
import { orderOf } from "../../core/battle/orders.ts";
import { STUCK } from "../../core/battle/sink.ts";
import type { BattleState } from "../../core/battle/state.ts";
import type { BattleEvent } from "../../core/commands.ts";
import { distance } from "../../core/hex.ts";
import { storyText, t } from "../../i18n/i18n.ts";
import { amountsText } from "../world/worldEventText.ts";
import { type Names, squadName, unitName } from "./names.ts";
import { timesText } from "./squadText.ts";

/** What may happen, with both ends where luck decides. */
export function foreseenText(story: Names, battle: BattleState, { event, certain, span }: Foreseen): string {
  const text = eventText(story, battle, event, span);
  return certain ? text : t("event.possible", { text });
}

const spanText = ([least, most]: Span) => (least === most ? `${least}` : `${least}–${most}`);

export function eventText(
  story: Names,
  battle: BattleState,
  event: BattleEvent,
  span: Foreseen["span"] = null,
): string {
  const name = (id: string) => squadName(story, battle, id);
  const terrain = (id: string) => storyText(story.texts, `terrain.${id}`);
  const obstacle = (id: string) => storyText(story.texts, `obstacle.${id}`);
  // A shield that took nothing is not worth a word
  const shield = (absorbed: number, range: Span = [absorbed, absorbed]) =>
    range[1] > 0 ? ` ${t("event.absorbed", { absorbed: spanText(range) })}` : "";
  switch (event.type) {
    case "squadMoved":
      return t("event.squadMoved", { squad: name(event.squad), steps: event.path.length - 1 });
    case "dollPricked":
      return t("event.dollPricked", {
        squad: name(event.squad),
        target: name(event.target),
        obstacle: obstacle(event.obstacle),
      });
    case "sleeperStirred":
      return t(event.hexes.length > 0 ? "event.sleeperWoke" : "event.sleeperStirred", {
        obstacle: obstacle(event.obstacle),
      });
    case "squadHurled":
      return t("event.squadHurled", {
        squad: name(event.squad),
        obstacle: obstacle(event.obstacle),
        steps: distance(event.from, event.to),
      });
    case "plantSnapped":
      return t("event.plantSnapped", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "plantsDigested":
      return t("event.plantsDigested");
    case "totemTurned":
      return t("event.totemTurned", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "squadsSwapped":
      return t("event.squadsSwapped", { squad: name(event.squad), target: name(event.target) });
    case "fuseLit":
      return t("event.fuseLit", { obstacle: obstacle(event.obstacle) });
    case "squadPassed":
      return t("event.squadPassed", { squad: name(event.squad) });
    case "glovePunched":
      return t("event.glovePunched", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "cakeThrown":
      return t("event.cakeThrown", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "boomerangThrown":
      return t("event.boomerangThrown", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "hookCast":
      return t("event.hookCast", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "potTasted":
      return t("event.potTasted", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "bedUsed":
      return t("event.bedUsed", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "tubSpilled":
      return t("event.tubSpilled", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "hitSpared":
      return t(event.leaves === null ? "event.goatLeft" : "event.hitSpared", {
        squad: name(event.squad),
        obstacle: obstacle(event.obstacle),
      });
    case "squadHit": {
      const { absorbed, counter } = event;
      if (event.spared)
        return t("event.squadMissed", { squad: name(event.squad), target: name(event.target) });
      if (event.warded)
        return t("event.squadWards", { squad: name(event.squad), target: name(event.target) });
      const values = {
        squad: name(event.squad),
        target: name(event.target),
        damage: span ? spanText(span.damage) : event.damage,
        health: span ? spanText(span.health) : event.health,
      };
      const kind = counter ? "squadCountered" : event.again ? "squadHitAgain" : "squadHit";
      const text = t(`event.${kind}`, values);
      return text + shield(absorbed, span?.absorbed);
    }
    case "spellCast":
      return t("event.spellCast", {
        squad: name(event.squad),
        spell: storyText(story.texts, `spell.${event.spell}`),
        power: event.power,
      });
    case "squadShoved":
      return t("event.squadShoved", { target: name(event.target), steps: event.path.length - 1 });
    case "squadScared":
      return t("event.squadScared", { target: name(event.target), steps: event.path.length - 1 });
    case "squadRobbed":
      return t("event.squadRobbed", { squad: name(event.squad), target: name(event.target) });
    case "squadSlipped":
      return t("event.squadSlipped", { squad: name(event.squad), steps: event.path.length - 1 });
    case "squadFell": {
      if (event.deep) return t("event.squadLost", { squad: name(event.squad) });
      const { damage, absorbed, health } = event;
      return t("event.squadFell", { squad: name(event.squad), damage, health }) + shield(absorbed);
    }
    case "terrainChanged":
      return t("event.terrainChanged", { from: terrain(event.from), to: terrain(event.to) });
    case "groundGave": {
      const [from, to] = [terrain(event.from), terrain(event.to)];
      return event.squad === null
        ? t("event.groundShaken", { from, to })
        : t("event.groundGave", { squad: name(event.squad), from, to });
    }
    case "barrierRaised":
      return t("event.barrierRaised", {
        squad: name(event.squad),
        hexes: event.hexes.length,
        round: event.until,
      });
    case "wallRaised":
      return t("event.wallRaised", {
        ...{ squad: name(event.squad), obstacle: obstacle(event.obstacle) },
        ...{ hexes: event.hexes.length, round: event.until },
      });
    case "wallCrumbled":
      return t("event.wallCrumbled", { obstacle: obstacle(event.obstacle), hexes: event.hexes.length });
    case "barriersFell":
      return t("event.barriersFell", { hexes: event.hexes.length });
    case "squadShielded":
      return t("event.squadShielded", { target: name(event.target), shield: event.shield });
    case "squadHealed":
      return t("event.squadHealed", {
        target: name(event.target),
        amount: event.amount,
        health: event.health,
      });
    case "squadPoisoned":
      return t("event.squadPoisoned", {
        target: name(event.target),
        damage: event.damage,
        turns: event.turns,
      });
    case "weaponImbued":
      return t(event.harm > 0 ? "event.weaponIgnited" : "event.weaponChilled", {
        target: name(event.target),
      });
    case "squadRoused":
      return t("event.squadRoused", { target: name(event.target), times: timesText(event.percent) });
    case "squadWarded":
      return t("event.squadWarded", { target: name(event.target), hits: event.hits });
    case "squadStunned":
      return t("event.squadStunned", { target: name(event.target) });
    case "squadSummoned": {
      const { unit, origin } = event.summoned;
      return t(origin?.of ? "event.squadRaised" : "event.squadSummoned", {
        ...{ squad: name(event.squad), unit: unitName(story, unit) },
        fallen: origin?.of ? name(origin.of) : "",
      });
    }
    case "hexesDarkened":
      return t("event.hexesDarkened", {
        ...{ squad: name(event.squad), hexes: event.hexes.length, round: event.until },
      });
    case "moraleFull":
      return t("event.moraleFull", { side: storyText(story.texts, `faction.${battle.sides[event.side]}`) });
    case "darknessLifted":
      return t("event.darknessLifted", { hexes: event.hexes.length });
    case "squadFaded":
      return t("event.squadFaded", { squad: name(event.squad) });
    case "turnLost":
      return t("event.turnLost", { squad: name(event.squad) });
    case "areaStruck":
      return t("event.areaStruck", { squad: name(event.squad), hexes: event.hexes.length });
    case "obstacleRolled": {
      const values = { obstacle: obstacle(event.obstacle), steps: event.path.length - 1 };
      if (event.leaves !== undefined) return t("event.obstacleGrew", values);
      return t(event.lost ? "event.obstacleLost" : "event.obstacleRolled", values);
    }
    case "obstacleToppled":
      return t("event.obstacleToppled", { obstacle: obstacle(event.obstacle) });
    case "squadBounced":
      return t("event.squadBounced", {
        ...{ squad: name(event.squad), obstacle: obstacle(event.obstacle) },
        steps: distance(event.from, event.to),
      });
    case "squadTossed":
      return t("event.squadTossed", { squad: name(event.squad), steps: distance(event.from, event.to) });
    case "obstacleRammed":
      return t("event.obstacleRammed", { obstacle: obstacle(event.obstacle) });
    case "obstacleBurst": {
      const smokes = story.obstacles?.find(({ id }) => id === event.obstacle)?.blast?.smokes;
      const gentle = smokes ? "event.obstacleSmoked" : "event.obstacleSpilt";
      return t(event.gentle ? gentle : "event.obstacleBurst", {
        obstacle: obstacle(event.obstacle),
        hexes: event.hexes.length,
      });
    }
    case "leverPulled":
      return t("event.leverPulled", {
        squad: name(event.squad),
        obstacle: obstacle(event.obstacle),
        hexes: event.changed.length,
      });
    case "waveCame":
      return t("event.waveCame", { number: event.number, count: event.squads.length });
    case "reservesCame":
      return t("event.reservesCame", {
        side: storyText(story.texts, `faction.${battle.sides[event.side]}`),
        squads: event.squads.map(({ id }) => name(id)).join(", "),
      });
    case "boonTaken":
      return t("event.boonTaken", {
        squad: name(event.squad),
        boon: storyText(story.texts, `boon.${event.boon}`),
      });
    case "squadTrained":
      return t("event.squadTrained", {
        squad: name(event.target),
        growth: storyText(story.texts, `growth.${event.growth}`),
      });
    case "orderGiven":
      return t("event.orderGiven", {
        order: storyText(story.texts, `order.${orderOf(story, battle, event.side)?.id}`),
      });
    case "lootTaken":
      return t("event.lootTaken", {
        squad: name(event.squad),
        obstacle: obstacle(event.obstacle),
        loot: amountsText(story, event.loot, true),
      });
    case "captiveFreed":
      return t("event.captiveFreed", {
        squad: name(event.squad),
        unit: unitName(story, event.freed.unit),
        health: event.freed.health,
      });
    case "ringSpun":
      return t("event.ringSpun", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "boomSounded":
      return t(event.pulls ? "event.boomPulled" : "event.boomSounded", {
        squad: name(event.squad),
        obstacle: obstacle(event.obstacle),
      });
    case "engineFired":
      return t("event.engineFired", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "groundBroke":
      return t(event.to === null ? "event.groundBurns" : "event.groundBroke", {
        squad: name(event.squad),
        hexes: event.hexes.length,
        terrain: event.to === null ? "" : storyText(story.texts, `terrain.${event.to}`),
      });
    case "burdenTaken":
      return t("event.burdenTaken", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "burdenLeft":
      return t("event.burdenLeft", { obstacle: obstacle(event.obstacle) });
    case "obstacleStruck":
      return t("event.obstacleStruck", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "obstacleBroken":
      return t(event.burnt ? "event.obstacleBurnt" : "event.obstacleBroken", {
        obstacle: obstacle(event.obstacle),
      });
    case "fireSpread":
      return t("event.fireSpread", { hexes: event.hexes.length, round: event.until });
    case "steamRose":
      return t(event.smoke ? "event.smokeRose" : "event.steamRose", {
        hexes: event.hexes.length,
        round: event.until,
      });
    case "firesOut":
      return t("event.firesOut", { hexes: event.hexes.length });
    case "ringClosed":
      return t("event.ringClosed", { terrain: terrain(event.to) });
    case "groundGrew":
      return t("event.groundGrew", {
        terrain: terrain(event.changed[0]?.to ?? ""),
        hexes: event.changed.length,
      });
    case "groundBurnt":
      return t(
        event.covered ? "event.groundCovered" : event.melted ? "event.groundMelted" : "event.groundBurnt",
        {
          hexes: event.hexes.length,
          terrain: terrain(event.to),
        },
      );
    case "spoutsBlew":
      return t(event.hexes.length > 0 ? "event.spoutsBlew" : "event.spoutsBoil");
    case "raftsDrifted":
      return t("event.raftsDrifted");
    case "snowSlid":
      return t("event.snowSlid", { hexes: event.changed.length });
    case "bridgeFell":
      return t("event.bridgeFell", { hexes: event.hexes.length });
    case "floodCame":
      return t("event.floodCame", { hexes: event.changed.length });
    case "groundTurned":
      return t("event.groundTurned", { hexes: event.changed.length });
    case "mistMoved":
      return event.sight === null ? t("event.mistLifted") : t("event.mistCame", { hexes: event.sight });
    case "windBlew":
      return t("event.windBlew");
    case "omenSet":
      return t("event.omenSet", { squad: name(event.squad), hexes: event.hexes.length });
    case "omenFell":
      return t("event.omenFell", { squad: name(event.squad) });
    case "lightShone":
      return t("event.lightShone");
    case "glassTurned":
      return t(event.backwards ? "event.glassTurned" : "event.glassBack", { squad: name(event.squad) });
    case "mirrorTurned":
      return t("event.ringSpun", { squad: name(event.squad), obstacle: obstacle(event.obstacle) });
    case "stonesFell":
      return t("event.stonesFell", { terrain: terrain(event.to) });
    case "pointWon":
      return t("event.pointWon", {
        side: storyText(story.texts, `faction.${battle.sides[event.side]}`),
        points: event.points,
        needed: event.needed,
      });
    case "squadHarmed": {
      const values = { squad: name(event.squad), damage: event.damage, health: event.health };
      if (event.by) return t("event.squadHarmed", { ...values, terrain: obstacle(event.by) });
      if (event.terrain === null) return t("event.squadBurned", values);
      const terrain = storyText(story.texts, `terrain.${event.terrain}`);
      return t("event.squadHarmed", { ...values, terrain });
    }
    case "squadCarried":
      return t("event.squadCarried", { squad: name(event.squad), steps: event.path.length - 1 });
    case "squadCrashed": {
      const { damage, absorbed, health } = event;
      const values = { squad: name(event.squad), obstacle: obstacle(event.obstacle), damage, health };
      return t("event.squadCrashed", values) + shield(absorbed);
    }
    case "trapSet":
      return t("event.trapSet", { squad: name(event.squad), harm: event.harm });
    case "trapSprung": {
      const { damage, absorbed, health } = event;
      return t("event.trapSprung", { squad: name(event.squad), damage, health }) + shield(absorbed);
    }
    case "swarmCame":
      return t("event.swarmCame", { squad: name(event.squad) });
    case "squadSank":
      return t(
        event.lost ? "event.squadSwallowed" : event.sunk >= STUCK ? "event.squadStuck" : "event.squadSank",
        { squad: name(event.squad) },
      );
    case "squadSurfaced":
      return t("event.squadSurfaced", { squad: name(event.squad) });
    case "squadRescued":
      return t("event.squadRescued", { squad: name(event.squad), target: name(event.target) });
    case "swarmLeft":
      return t("event.swarmLeft", { squad: name(event.squad) });
    case "swarmStung": {
      const { damage, absorbed, health } = event;
      return t("event.swarmStung", { squad: name(event.squad), damage, health }) + shield(absorbed);
    }
    case "poisonHurt":
      return t("event.poisonHurt", {
        squad: name(event.squad),
        damage: event.damage,
        health: event.health,
      });
    case "squadRouted":
      return t("event.squadRouted", { squad: name(event.squad) });
    case "squadWaited":
      return t("event.squadWaited", { squad: name(event.squad) });
    case "squadDefended":
      return t("event.squadDefended", { squad: name(event.squad) });
    case "sideRetreated":
      return t("event.sideRetreated", {
        side: storyText(story.texts, `faction.${battle.sides[event.side]}`),
        squad: name(event.squad),
        damage: event.damage,
      });
    case "roundStarted":
      return t("event.roundStarted", { round: event.round });
    case "turnStarted":
      return t("event.turnStarted", { squad: name(event.squad) });
    case "squadsTurned":
      return t("event.squadsTurned", {
        squads: event.squads.map(name).join(", "),
        side: storyText(story.texts, `faction.${battle.sides[event.side]}`),
      });
    case "taskDone": {
      const side = storyText(story.texts, `faction.${battle.sides[event.side]}`);
      const { task } = battle;
      if (task?.kind === "fetch") return t("event.fetched", { side, obstacle: obstacle(task.thing) });
      if (task?.kind === "raze") return t("event.razed", { side });
      if (task?.kind !== "escort") return t("event.held", { side });
      return t(event.side === task.side ? "event.arrived" : "event.guestLost", { squad: name(task.squad) });
    }
    case "battleEnded":
      return t("event.battleEnded", {
        side: storyText(story.texts, `faction.${battle.sides[event.winner]}`),
      });
  }
}
