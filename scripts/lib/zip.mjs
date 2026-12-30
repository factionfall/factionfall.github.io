// Writes a ZIP file without a package: for places that want one, such as itch.io. No folders of their own, no dates, so the same
// files always give the same archive.
import { crc32, deflateRawSync } from "node:zlib";

/** 1980-01-01, the first day there is in this format. */
const DATE = 0x21;
const UTF8 = 0x800;

// files: [{ path, data }], paths with "/"
export function zip(files) {
  const parts = [];
  const list = [];
  let at = 0;
  for (const { path, data } of files) {
    const name = Buffer.from(path);
    const packed = deflateRawSync(data, { level: 9 });
    const smaller = packed.length < data.length;
    const body = smaller ? packed : data;
    // Needed version, flags, method, time, date, checksum, both sizes, length of the name, nothing extra
    const facts = Buffer.alloc(26);
    facts.writeUInt16LE(20, 0);
    facts.writeUInt16LE(UTF8, 2);
    facts.writeUInt16LE(smaller ? 8 : 0, 4);
    facts.writeUInt16LE(DATE, 8);
    facts.writeUInt32LE(crc32(data), 10);
    facts.writeUInt32LE(body.length, 14);
    facts.writeUInt32LE(data.length, 18);
    facts.writeUInt16LE(name.length, 22);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), facts, name, body);
    // The same again for the list at the end, with the place of the file
    const more = Buffer.alloc(14);
    more.writeUInt32LE(at, 10);
    list.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), facts, more, name);
    at += 4 + facts.length + name.length + body.length;
  }
  const length = list.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1");
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, ...list, end]);
}
