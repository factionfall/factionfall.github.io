// Sounds that are worked out instead of recorded, for scripts/build/sounds.mjs: noise and tones, bent into shape.
// Samples are Float32Array, mono. The same name always gives the same samples.
import { RATE } from "./sound-mix.mjs";

/** Noise that is the same every time. */
function noise(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 31 - 1;
  };
}

/** Each sample from the time in seconds and the part of the length, from 0 to 1. */
const made = (seconds, sampleAt) => {
  const length = Math.round(seconds * RATE);
  return Float32Array.from({ length }, (_, index) => sampleAt(index / RATE, index / length));
};

/** Lets through what is below a frequency that may change. */
function below() {
  let last = 0;
  return (sample, hertz) => {
    last += (1 - Math.exp((-2 * Math.PI * hertz) / RATE)) * (sample - last);
    return last;
  };
}

/** A tone whose pitch may change without a jump. */
function tone() {
  let phase = 0;
  return (hertz) => {
    phase += (2 * Math.PI * hertz) / RATE;
    return Math.sin(phase);
  };
}

const fades = (time, seconds) => Math.exp(-time / seconds);
/** Up within `seconds`, so that nothing begins with a crack. */
const rises = (time, seconds) => Math.min(1, time / seconds);

export const MADE = {
  /** A match, and a cord that spits sparks. */
  fuse(seed) {
    const [hiss, sparks, low] = [noise(seed), noise(seed + 99), below()];
    let spark = 0;
    return made(0.85, (time, part) => {
      const sample = hiss();
      const sharp = sample - low(sample, 3200);
      if (sparks() > 0.9985) spark = 1;
      spark *= 0.996;
      const flare = 1.2 * fades(time, 0.07);
      return sharp * rises(time, 0.004) * (flare + 0.28 + 0.9 * spark) * (1 - part) ** 0.6;
    });
  },
  /** A lid that jumps off, and a lot of air behind it. */
  puff(seed) {
    const [air, low, lower, thump] = [noise(seed), below(), below(), tone()];
    return made(1.1, (time) => {
      const hertz = 260 + 1500 * fades(time, 0.16);
      const cloud = lower(low(air(), hertz), hertz) * 2.6 * rises(time, 0.012) * fades(time, 0.3);
      return cloud + 0.5 * thump(55 + 70 * fades(time, 0.05)) * fades(time, 0.09);
    });
  },
  /** Two ticks, and then the sand runs. */
  sand(seed) {
    const [grains, low, high, deep] = [noise(seed), below(), tone(), tone()];
    const tickAt = (time, start) =>
      time < start ? 0 : rises(time - start, 0.001) * fades(time - start, 0.018);
    return made(0.95, (time, part) => {
      const ticks = 0.8 * high(1900) * tickAt(time, 0) + 0.9 * deep(1250) * tickAt(time, 0.17);
      const sample = grains();
      const grain = Math.abs(sample) > 0.8 ? sample : 0.15 * sample;
      const run = (grain - low(grain, 2600)) * rises(time - 0.2, 0.12) * (1 - part) * 0.55;
      return ticks + (time > 0.2 ? run : 0);
    });
  },
  /** One goes up and one goes down, and they meet in the middle. */
  swap(seed) {
    const [up, down, over, air, low] = [tone(), tone(), tone(), noise(seed), below()];
    const from = 300 + (seed % 5) * 20;
    return made(0.6, (_, part) => {
      const bell = Math.sin(Math.PI * part) ** 1.5;
      const way = part * part * (3 - 2 * part);
      const rise = from * 3 ** way;
      const fall = from * 3 ** (1 - way);
      return (
        bell *
        (0.5 * up(rise) + 0.5 * down(fall) + 0.15 * over(rise * 2) + 1.1 * low(air(), 700 + 900 * bell))
      );
    });
  },
  /** A needle through sackcloth, and something small that squeaks. */
  prick(seed) {
    const [cloth, low, needle, voice, over] = [noise(seed), below(), tone(), tone(), tone()];
    const high = 760 + (seed % 7) * 35;
    return made(0.5, (time, part) => {
      const sample = cloth();
      const rip = (sample - low(sample, 2400)) * 0.7 * rises(time, 0.002) * fades(time, 0.03);
      const ping = 0.35 * needle(3400) * rises(time, 0.002) * fades(time, 0.06);
      const since = time - 0.09;
      const squeak = since < 0 ? 0 : rises(since, 0.015) * fades(since, 0.11) * (1 - part);
      const pitch = high * (1 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, since) / 0.22)));
      return rip + ping + squeak * (0.6 * voice(pitch) + 0.2 * over(2 * pitch));
    });
  },
  /** Two strokes on a hollow trunk, and a low choir that answers. */
  totem(seed) {
    const [skin, low, first, second, bass, middle, top] = [
      ...[noise(seed), below()],
      ...[tone(), tone(), tone(), tone(), tone()],
    ];
    const base = 98 + (seed % 5) * 4;
    const stroke = (drum, time, start) => {
      const since = time - start;
      return since < 0 ? 0 : drum(70 + 90 * fades(since, 0.03)) * rises(since, 0.003) * fades(since, 0.13);
    };
    return made(1.15, (time, part) => {
      const slap = low(skin(), 900) * (fades(time, 0.02) + (time > 0.2 ? fades(time - 0.2, 0.02) : 0));
      const choir = rises(Math.max(0, time - 0.22), 0.2) * (1 - part) ** 1.2;
      const shaken = 1 + 0.008 * Math.sin(2 * Math.PI * 5.5 * time);
      const voices =
        0.4 * bass(base * shaken) + 0.3 * middle(base * 1.5 * shaken) + 0.2 * top(base * 2 * shaken);
      return (
        (0.9 * stroke(first, time, 0) + stroke(second, time, 0.2) + 0.8 * slap) * rises(time, 0.003) +
        choir * voices
      );
    });
  },
  /** Snow that is pressed together, once for each time round. */
  snow(seed) {
    const [grains, low, lower] = [noise(seed), below(), below()];
    let grain = 0;
    return made(0.8, (time, part) => {
      const sample = grains();
      // Many small cracks instead of an even hiss
      grain = Math.abs(sample) > 0.93 ? sample : grain * 0.86;
      const turns = 0.35 + 0.65 * Math.sin(Math.PI * time * 6) ** 2;
      const crunch = low(grain, 2400) - lower(grain, 260);
      return crunch * turns * rises(time, 0.03) * (1 - part) ** 0.7;
    });
  },
  /** It hits, and falls down in pieces. */
  splat(seed) {
    const [air, low, bits, soft, body] = [noise(seed), below(), noise(seed + 50), below(), tone()];
    let bit = 0;
    return made(0.7, (time, part) => {
      const slap = low(air(), 500 + 2600 * fades(time, 0.03)) * rises(time, 0.002) * fades(time, 0.06);
      const sample = bits();
      bit = Math.abs(sample) > 0.985 ? sample : bit * 0.9;
      const falling = soft(bit, 1800) * rises(Math.max(0, time - 0.06), 0.05) * (1 - part) ** 1.6;
      return 1.6 * slap + 0.6 * body(60 + 80 * fades(time, 0.04)) * fades(time, 0.08) + 1.1 * falling;
    });
  },
  /** Cream in a face: wet, soft, and some of it comes down later. */
  cream(seed) {
    const [air, low, wet, body, suck] = [noise(seed), below(), below(), tone(), tone()];
    return made(0.75, (time) => {
      const slap = low(air(), 300 + 1900 * fades(time, 0.045)) * rises(time, 0.003) * fades(time, 0.07);
      const since = Math.max(0, time - 0.16);
      // It comes off again, and that is the part everybody laughs about
      const squelch =
        suck(190 + 620 * Math.min(1, since / 0.16)) *
        (0.5 + 0.5 * wet(air(), 90) * 9) *
        rises(since, 0.05) *
        fades(since, 0.07);
      return 2 * slap + 0.6 * body(70 + 60 * fades(time, 0.05)) * fades(time, 0.09) + 0.35 * squelch;
    });
  },
  /** Something flat that turns in the air: away, around, and louder again. */
  whirl(seed) {
    const [air, low, lower, hum] = [noise(seed), below(), below(), tone()];
    return made(1.25, (time, part) => {
      // Furthest away in the middle
      const near = 0.35 + 0.65 * Math.abs(1 - 2 * part) ** 1.2;
      const turns = 0.5 + 0.5 * Math.sin(2 * Math.PI * (13 + 3 * near) * time);
      const sample = air();
      const wind = low(sample, 500 + 1500 * near * turns) - lower(sample, 220);
      const ends = rises(time, 0.03) * Math.min(1, (1 - part) * 12);
      return (1.5 * wind * turns ** 2 + 0.22 * hum(150 + 90 * near) * turns) * near * ends;
    });
  },
  /** A line that whips through the air, a plop, and the reel winds in. */
  cast(seed) {
    const [air, low, lower, plop, click] = [noise(seed), below(), below(), tone(), tone()];
    return made(1.3, (time) => {
      const whips = time < 0.28 ? Math.sin((Math.PI * time) / 0.28) ** 2 : 0;
      const sample = air();
      const swish = (low(sample, 900 + 3800 * whips) - lower(sample, 500)) * whips;
      const fallen = Math.max(0, time - 0.36);
      const drop = plop(340 + 900 * Math.min(1, fallen / 0.07)) * rises(fallen, 0.004) * fades(fallen, 0.05);
      const winding = Math.max(0, time - 0.55);
      // Slower towards the end: something heavy is on it
      const teeth = Math.max(0, Math.sin(2 * Math.PI * (30 - 14 * winding) * winding)) ** 12;
      const ratchet = click(2100) * teeth * rises(winding, 0.02) * Math.min(1, Math.max(0, 1.3 - time) * 6);
      return 1.3 * swish + 0.8 * drop + 0.3 * ratchet;
    });
  },
  /** A spoonful, a moment of nothing, and then a kettle. */
  gulp(seed) {
    const [air, low, throat, kettle, hiss] = [noise(seed), below(), tone(), tone(), below()];
    const base = 1250 + (seed % 4) * 60;
    return made(1.5, (time) => {
      const swallow = throat(300 - 170 * Math.min(1, time / 0.12)) * rises(time, 0.01) * fades(time, 0.06);
      const since = Math.max(0, time - 0.5);
      const climbs = Math.min(1, since / 0.6);
      const ends = Math.min(1, Math.max(0, 1.5 - time) * 8);
      const whistle = kettle(base + 1100 * climbs + 30 * Math.sin(2 * Math.PI * 11 * time));
      const sample = air();
      const steam = sample - hiss(sample, 2600);
      return (
        1.1 * swallow +
        0.25 * low(sample, 700) * fades(time, 0.05) +
        (0.3 * whistle * climbs + 0.35 * steam * climbs ** 2) * ends
      );
    });
  },
  /** In with a rattle, out with a whistle. */
  nap(seed) {
    const [air, low, rattle, throat, whistle] = [noise(seed), below(), below(), tone(), tone()];
    const base = 62 + (seed % 4) * 5;
    return made(1.7, (time) => {
      const draws = time < 0.8 ? Math.sin((Math.PI * time) / 0.8) ** 1.4 : 0;
      const since = time - 0.95;
      const blows = since > 0 && since < 0.6 ? Math.sin((Math.PI * since) / 0.6) ** 1.5 : 0;
      const sample = air();
      const flaps = Math.max(0, throat(base + 22 * draws)) ** 3;
      const deep = rattle(sample, 900) * flaps * 3.2 + 0.5 * flaps;
      return (
        draws * deep + blows * (0.5 * low(sample, 1400) + 0.16 * whistle(980 - 420 * Math.max(0, since)))
      );
    });
  },
  /** A whole tub at once, and somewhere in it a duck. */
  slosh(seed) {
    const [air, low, lower, drops, duck] = [noise(seed), below(), below(), tone(), tone()];
    const base = 1020 + (seed % 5) * 70;
    return made(1.15, (time, part) => {
      const swell = rises(time, 0.07) * (1 - part) ** 1.3;
      const sample = air();
      const wave =
        low(sample, 700 + 1500 * Math.sin(Math.PI * Math.min(1, time * 1.6)) ** 2) - lower(sample, 130);
      const gurgle = drops(320 + 190 * Math.sin(2 * Math.PI * 9 * time + seed)) * 0.16;
      const since = time - 0.52;
      const quack =
        since < 0 || since > 0.2
          ? 0
          : duck(base + 420 * Math.sin((Math.PI * since) / 0.2)) * Math.sin((Math.PI * since) / 0.2);
      return 1.5 * wave * swell + gurgle * swell + 0.34 * quack;
    });
  },
  /** Somebody large breathes in, rattling, and grumbles. */
  snore(seed) {
    const [air, low, lower, throat, chest] = [noise(seed), below(), below(), tone(), tone()];
    const base = 62 + (seed % 5) * 3;
    return made(1.1, (time, part) => {
      const bell = Math.sin(Math.PI * part) ** 0.8;
      const flutter = 0.45 + 0.55 * Math.sin(2 * Math.PI * (17 + 9 * part) * time) ** 2;
      const breath = lower(low(air(), 900), 1100) * 1.6;
      const pitch = base * (1.25 - 0.45 * part);
      return bell * flutter * (breath + 0.5 * throat(pitch * 2) + 0.55 * chest(pitch));
    });
  },
  /** A shot, and a whistle that goes up with whoever flies. */
  launch(seed) {
    const [air, low, body, pipe, over] = [noise(seed), below(), tone(), tone(), tone()];
    const base = 520 + (seed % 5) * 30;
    return made(1.15, (time, part) => {
      const shot =
        2.2 * low(air(), 300 + 2200 * fades(time, 0.05)) * rises(time, 0.002) * fades(time, 0.1) +
        0.9 * body(48 + 90 * fades(time, 0.05)) * rises(time, 0.002) * fades(time, 0.14);
      const since = time - 0.12;
      if (since < 0) return shot;
      const way = Math.min(1, since / 0.95);
      // Up quickly and down again, as on a slide whistle
      const pitch = base * (1 + 1.5 * Math.sin(Math.PI * way ** 0.7));
      const flute = rises(since, 0.04) * (1 - part) ** 0.7;
      return shot + flute * (0.34 * pipe(pitch) + 0.08 * over(pitch * 2));
    });
  },
  /** Two rows of teeth, something that gives way between them, and a gulp. */
  chomp(seed) {
    const [teeth, low, stalks, soft, wood, throat] = [
      ...[noise(seed), below(), noise(seed + 31), below()],
      ...[tone(), tone()],
    ];
    let stalk = 0;
    const base = 150 + (seed % 5) * 8;
    return made(0.85, (time) => {
      const clapAt = (start) => {
        const since = time - start;
        return since < 0 ? 0 : rises(since, 0.001) * fades(since, 0.022);
      };
      const claps = clapAt(0) + 0.8 * clapAt(0.2);
      const sample = stalks();
      stalk = Math.abs(sample) > 0.96 ? sample : stalk * 0.8;
      const chewed = soft(stalk, 2600) * rises(time, 0.01) * fades(time, 0.16);
      const since = time - 0.46;
      const gulp =
        since < 0
          ? 0
          : throat(base * (1 + 1.1 * Math.min(1, since / 0.13))) * rises(since, 0.02) * fades(since, 0.07);
      return claps * (1.3 * low(teeth(), 1900) + 0.6 * wood(420)) + 1.2 * chewed + 0.9 * gulp;
    });
  },
  /** A lid, a spring that swings longer than it has to, and leather on somebody's chin. */
  spring(seed) {
    const [air, low, lid, coil, over, chin] = [noise(seed), below(), tone(), tone(), tone(), tone()];
    const base = 170 + (seed % 5) * 9;
    return made(1.05, (time) => {
      const clack = (0.5 * lid(610) + low(air(), 2600)) * rises(time, 0.001) * fades(time, 0.018);
      const swing = Math.sin(2 * Math.PI * 13 * time) * fades(time, 0.34);
      const pitch = base * (1 + 1.4 * Math.min(1, time / 0.16)) * (1 + 0.34 * swing);
      const boing = (0.62 * coil(pitch) + 0.26 * over(pitch * 2.02)) * rises(time, 0.006) * fades(time, 0.3);
      const since = time - 0.14;
      const blow =
        since < 0 ? 0 : chin(62 + 110 * fades(since, 0.04)) * rises(since, 0.002) * fades(since, 0.08);
      return 0.8 * clack + boing + 0.9 * blow;
    });
  },
  /** Not amused at all: a voice through the nose, chopped up as only goats do it. */
  bleat(seed) {
    const [air, low] = [noise(seed), below()];
    const voices = Array.from({ length: 14 }, () => tone());
    const base = 265 + (seed % 5) * 14;
    // Where a goat's mouth makes it louder
    const mouth = (pitch) =>
      [
        [820, 260, 1],
        [1750, 380, 0.7],
        [2900, 500, 0.3],
      ].reduce((sum, [at, wide, loud]) => sum + loud * Math.exp(-(((pitch - at) / wide) ** 2)), 0.05);
    return made(0.95, (time, part) => {
      const pitch = base * (1 + 0.12 * Math.sin(Math.PI * part) - 0.1 * part);
      const voice = voices.reduce(
        (sum, one, index) => sum + mouth(pitch * (index + 1)) * one(pitch * (index + 1)),
        0,
      );
      const chop = 0.5 + 0.5 * Math.sin(2 * Math.PI * 10.5 * time - 0.8);
      const open = rises(time, 0.05) * Math.min(1, (1 - part) / 0.22);
      return open * (0.3 + 0.7 * chop ** 1.4) * (0.42 * voice + 0.1 * low(air(), 1800));
    });
  },
  /** A roar that turns into fire. */
  roar(seed) {
    const [air, low, lower, one, two, three] = [noise(seed), below(), below(), tone(), tone(), tone()];
    const base = 92 + (seed % 5) * 5;
    return made(1.5, (time, part) => {
      const pitch = base * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, part * 1.6))) * (1 - 0.3 * part);
      const rough = 0.6 + 0.4 * Math.sin(2 * Math.PI * 31 * time);
      // Bent, so that it growls instead of singing
      const voice = Math.tanh(
        2.4 * (0.6 * one(pitch) + 0.45 * two(pitch * 1.51) + 0.35 * three(pitch * 2.03)),
      );
      const flame = lower(low(air(), 700 + 1500 * part), 2400) * 2.2 * rises(Math.max(0, time - 0.25), 0.2);
      return rises(time, 0.03) * (voice * rough * (1 - part) ** 1.4 * 0.7 + flame * (1 - part) ** 0.8);
    });
  },
  /** Deeper and longer than a keg. */
  boom(seed) {
    const [air, low, lower, body] = [noise(seed), below(), below(), tone()];
    return made(1.5, (time) => {
      const hertz = 120 + 3800 * fades(time, 0.07);
      const blast = lower(low(air(), hertz), hertz * 1.5) * 2.4 * fades(time, 0.38);
      return (
        Math.tanh(1.6 * (blast + body(34 + 96 * fades(time, 0.08)) * fades(time, 0.32))) * rises(time, 0.002)
      );
    });
  },
};
