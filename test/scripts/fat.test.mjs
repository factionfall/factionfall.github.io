import assert from "node:assert/strict";
import { test } from "node:test";
import { fatBinary } from "../../scripts/lib/fat.mjs";

function slice(processor, length) {
  const content = Buffer.alloc(length, processor);
  content.writeUInt32LE(0xfeedfacf, 0);
  content.writeUInt32LE(processor, 4);
  content.writeUInt32LE(3, 8);
  return content;
}

test("both programs are in the file, each where the head says", () => {
  const both = [slice(7, 20_000), slice(12, 500)];
  const file = fatBinary(both);
  assert.equal(file.readUInt32BE(0), 0xcafebabe);
  assert.equal(file.readUInt32BE(4), 2);
  both.forEach((one, index) => {
    const at = 8 + index * 20;
    const offset = file.readUInt32BE(at + 8);
    assert.equal(file.readUInt32BE(at), one.readUInt32LE(4));
    assert.equal(offset % 16_384, 0);
    assert.deepEqual(file.subarray(offset, offset + file.readUInt32BE(at + 12)), one);
  });
});

test("anything else is refused", () =>
  assert.throws(() => fatBinary([Buffer.from("#!/bin/sh, long enough")])));
