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
