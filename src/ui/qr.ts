// Makes a QR code out of a link (ISO/IEC 18004): bytes, error correction M, versions 1 to 10, which is up to 213 letters. Of our
// own, because a service that draws them would learn the links, and those here open games and servers.

/** By version, from 1: codewords in all, those for correction in each block, and blocks. */
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const CORRECTION = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const ALIGNED = [
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];
/** Correction M in the format bits. */
const LEVEL_M = 0;

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

type Grid = boolean[][];
const grid = (size: number): Grid => Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

/** Rows of modules, true = dark, without the quiet border. Null if the text is too long. */
export function qrCode(text: string): Grid | null {
  const bytes = [...new TextEncoder().encode(text)];
  const version = TOTAL.findIndex((_, index) => bytes.length <= roomIn(index)) + 1;
  if (version === 0) return null;
  const size = version * 4 + 17;
  const [dark, fixed] = [grid(size), grid(size)];
  const set = (x: number, y: number, on: boolean) => {
    const [row, taken] = [dark[y], fixed[y]];
    if (!row || !taken || x < 0 || x >= size) return;
    row[x] = on;
    taken[x] = true;
  };
  drawPatterns(set, version, size);
  drawFormat(set, size, 0);
  const places = pathOf(fixed);
  const bits = codewords(bytes, version).flatMap((word) => bitsOf(word, 8));
  places.forEach(([x, y], index) => {
    const row = dark[y];
    if (row) row[x] = bits[index] ?? false;
  });
  // Whichever is the easiest to read
  let best: { readonly grid: Grid; readonly penalty: number } | null = null;
  for (const [index, mask] of MASKS.entries()) {
    const masked = dark.map((row, y) => row.map((on, x) => on !== (!fixed[y]?.[x] && mask(x, y))));
    drawFormat(
      (x, y, on) => {
        const row = masked[y];
        if (row) row[x] = on;
      },
      size,
      index,
    );
    const penalty = penaltyOf(masked);
    if (!best || penalty < best.penalty) best = { grid: masked, penalty };
  }
  return best?.grid ?? null;
}

const at = (list: readonly number[], index: number): number => list[index] ?? 0;
const dataIn = (index: number): number => at(TOTAL, index) - at(CORRECTION, index) * at(BLOCKS, index);
/** Letters: without the four bits of the mode and the length. */
const roomIn = (index: number): number => dataIn(index) - (index + 1 < 10 ? 2 : 3);

const bitsOf = (value: number, length: number): boolean[] =>
  Array.from({ length }, (_, index) => ((value >>> (length - 1 - index)) & 1) === 1);

type Put = (x: number, y: number, on: boolean) => void;

function drawPatterns(set: Put, version: number, size: number): void {
  for (let index = 0; index < size; index++) {
    set(6, index, index % 2 === 0);
    set(index, 6, index % 2 === 0);
  }
  for (const [left, top] of [
    [3, 3],
    [size - 4, 3],
    [3, size - 4],
  ] as const)
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        const y = top + dy;
        if (y >= 0 && y < size) set(left + dx, y, ring !== 2 && ring !== 4);
      }
  const aligned = ALIGNED[version - 1] ?? [];
  const last = size - 7;
  for (const x of aligned)
    for (const y of aligned) {
      if ((x === 6 && y === 6) || (x === 6 && y === last) || (x === last && y === 6)) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  if (version < 7) return;
  const bits = (version << 12) | rest(version, 12, 0x1f25);
  for (let index = 0; index < 18; index++) {
    const on = ((bits >>> index) & 1) === 1;
    const [far, near] = [size - 11 + (index % 3), Math.floor(index / 3)];
    set(far, near, on);
    set(near, far, on);
  }
}

/** What is left after a division of polynomials: protects format and version. */
function rest(value: number, length: number, divisor: number): number {
  const top = 31 - Math.clz32(divisor);
  let left = value << length;
  for (let bit = 31 - Math.clz32(left || 1); left !== 0 && bit >= top; bit = 31 - Math.clz32(left || 1))
    left ^= divisor << (bit - top);
  return left;
}

function drawFormat(set: Put, size: number, mask: number): void {
  const data = (LEVEL_M << 3) | mask;
  const bits = ((data << 10) | rest(data, 10, 0x537)) ^ 0x5412;
  const on = (index: number) => ((bits >>> index) & 1) === 1;
  for (let index = 0; index < 15; index++) {
    // Around the corner at the top left, past the line of the pattern
    if (index < 8) set(8, index < 6 ? index : index + 1, on(index));
    else set(index === 8 ? 7 : 14 - index, 8, on(index));
    // Again, one half at each of the other corners
    if (index < 8) set(size - 1 - index, 8, on(index));
    else set(8, size - 15 + index, on(index));
  }
  set(8, size - 8, true);
}

/** Where the data goes: up and down in columns two wide, from the right. */
function pathOf(fixed: Grid): [number, number][] {
  const size = fixed.length;
  const places: [number, number][] = [];
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = up ? size - 1 - step : step;
      for (const x of [right, right - 1]) if (!fixed[y]?.[x]) places.push([x, y]);
    }
    up = !up;
  }
  return places;
}

/** Data and correction, the blocks interleaved. */
function codewords(bytes: readonly number[], version: number): number[] {
  const index = version - 1;
  const room = dataIn(index);
  const bits = [...bitsOf(4, 4), ...bitsOf(bytes.length, version < 10 ? 8 : 16)];
  for (const byte of bytes) bits.push(...bitsOf(byte, 8));
  bits.push(...new Array<boolean>(Math.min(4, room * 8 - bits.length)).fill(false));
  while (bits.length % 8 > 0) bits.push(false);
  const data = Array.from({ length: bits.length / 8 }, (_, word) =>
    bits.slice(word * 8, word * 8 + 8).reduce((value, on) => value * 2 + Number(on), 0),
  );
  for (let filler = 0xec; data.length < room; filler ^= 0xec ^ 0x11) data.push(filler);

  const count = at(BLOCKS, index);
  const short = Math.floor(room / count);
  const longer = room % count;
  const generator = generatorOf(at(CORRECTION, index));
  const blocks: number[][] = [];
  for (let block = 0, from = 0; block < count; block++) {
    // The longer ones come last
    const length = short + (block >= count - longer ? 1 : 0);
    blocks.push(data.slice(from, from + length));
    from += length;
  }
  const corrections = blocks.map((block) => correctionOf(block, generator));
  const mixed = (lists: readonly number[][]) =>
    Array.from({ length: Math.max(...lists.map(({ length }) => length)) }, (_, place) =>
      lists.flatMap((list) => list[place] ?? []),
    ).flat();
  return [...mixed(blocks), ...mixed(corrections)];
}

/** In the field of 256 numbers that the correction calculates in. */
function times(one: number, other: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((other >>> bit) & 1) * one;
  }
  return product;
}

function generatorOf(degree: number): number[] {
  const result = [...new Array<number>(degree - 1).fill(0), 1];
  let root = 1;
  for (let round = 0; round < degree; round++) {
    for (let index = 0; index < degree; index++)
      result[index] = times(at(result, index), root) ^ at(result, index + 1);
    root = times(root, 2);
  }
  return result;
}

function correctionOf(data: readonly number[], generator: readonly number[]): number[] {
  const left = generator.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ (left.shift() ?? 0);
    left.push(0);
    generator.forEach((one, index) => {
      left[index] = at(left, index) ^ times(one, factor);
    });
  }
  return left;
}

/** How hard it is for a camera, as the standard counts it. */
function penaltyOf(dark: Grid): number {
  const size = dark.length;
  const columns = dark.map((_, x) => dark.map((row) => row[x] ?? false));
  let penalty = 0;
  for (const line of [...dark, ...columns]) {
    const text = line.map(Number).join("");
    for (const run of text.match(/0{5,}|1{5,}/g) ?? []) penalty += run.length - 2;
    // Looks like one of the three corners
    penalty += 40 * [...text.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let y = 0; y + 1 < size; y++)
    for (let x = 0; x + 1 < size; x++) {
      const one = dark[y]?.[x];
      if (one === dark[y]?.[x + 1] && one === dark[y + 1]?.[x] && one === dark[y + 1]?.[x + 1]) penalty += 3;
    }
  const share = (dark.flat().filter(Boolean).length * 100) / size ** 2;
  return penalty + 10 * Math.floor(Math.abs(share - 50) / 5);
}
