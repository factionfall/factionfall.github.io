import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import { zip } from "../../scripts/lib/zip.mjs";

test("every file is in the list at the end, and comes out as it went in", () => {
  const files = [
    { path: "index.html", data: Buffer.from("a".repeat(500)) },
    { path: "stories/ä.bin", data: Buffer.from([1, 2, 3]) },
  ];
  const archive = zip(files);
  const end = archive.length - 22;
  assert.equal(archive.readUInt32LE(end), 0x06054b50);
  assert.equal(archive.readUInt16LE(end + 10), files.length);
  let at = archive.readUInt32LE(end + 16);
  for (const { path, data } of files) {
    assert.equal(archive.readUInt32LE(at), 0x02014b50);
    const [method, crc, packed, whole, name, place] = [
      archive.readUInt16LE(at + 10),
      archive.readUInt32LE(at + 16),
      archive.readUInt32LE(at + 20),
      archive.readUInt32LE(at + 24),
      archive.readUInt16LE(at + 28),
      archive.readUInt32LE(at + 42),
    ];
    assert.equal(archive.toString("utf8", at + 46, at + 46 + name), path);
    assert.equal(archive.readUInt32LE(place), 0x04034b50);
    const body = archive.subarray(place + 30 + name, place + 30 + name + packed);
    const back = method === 8 ? inflateRawSync(body) : body;
    assert.deepEqual([back.length, crc32(back), back], [whole, crc, data]);
    at += 46 + name;
  }
  assert.equal(at, end);
});
