// One Mach-O file for both kinds of Mac, as `lipo` makes it: that tool exists only on a Mac, and releases are built on
// Linux. The slices stay as they are, so the signatures that Go gives them stay valid.
const THIN = 0xfeedfacf;
const FAT = 0xcafebabe;
// Pages of an Apple chip have 16 KB
const ALIGN = 14;

/** slices: contents of 64-bit Mach-O files for different processors */
export function fatBinary(slices) {
  const head = Buffer.alloc(8 + slices.length * 20);
  head.writeUInt32BE(FAT, 0);
  head.writeUInt32BE(slices.length, 4);
  const parts = [head];
  let end = head.length;
  slices.forEach((slice, index) => {
    if (slice.length < 12 || slice.readUInt32LE(0) !== THIN) throw new Error("not a 64-bit Mach-O file");
    const offset = Math.ceil(end / 2 ** ALIGN) * 2 ** ALIGN;
    const at = 8 + index * 20;
    head.writeUInt32BE(slice.readUInt32LE(4), at);
    head.writeUInt32BE(slice.readUInt32LE(8), at + 4);
    head.writeUInt32BE(offset, at + 8);
    head.writeUInt32BE(slice.length, at + 12);
    head.writeUInt32BE(ALIGN, at + 16);
    parts.push(Buffer.alloc(offset - end), slice);
    end = offset + slice.length;
  });
  return Buffer.concat(parts);
}
