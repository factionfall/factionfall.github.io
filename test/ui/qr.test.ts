// The codes were read once by the decoder of macOS, in all sizes. Here they only have to stay as they were then.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { qrCode } from "../../src/ui/qr.ts";

const LINK = "http://192.168.0.2:4180/#enter=k7mq-";
const print = (text: string) => {
  const code = qrCode(text) ?? assert.fail("too long");
  const rows = code.map((row) => row.map((on) => (on ? "#" : ".")).join("")).join("\n");
  return `${code.length} ${createHash("sha256").update(rows).digest("hex").slice(0, 16)}`;
};

test("codes are as they were when a camera has read them", () => {
  assert.deepEqual(
    [1, 60, 120, 213].map((length) => print(LINK.repeat(6).slice(0, length))),
    ["21 576aa0d4f321153f", "33 b9bcc52cde858d2e", "45 e574868abf23436b", "57 f85209a82e4815d7"],
  );
});

test("a code has room for 213 letters, and special ones take more than one", () => {
  assert.equal(qrCode("x".repeat(213))?.length, 57);
  assert.equal(qrCode("x".repeat(214)), null);
  assert.equal(qrCode("ä".repeat(107)), null);
});
