import assert from "node:assert/strict";
import { test } from "node:test";
import { withoutUnused } from "../../scripts/lib/unused-methods.mjs";

const one = (code, outside = "") => withoutUnused([code], outside)[0];

test("a method nobody mentions goes, and what only it mentions goes with it", () => {
  const code = "class A { a() { this.b(); } b() {} c() {} }\nnew A().c();";
  assert.equal(one(code).replace(/\s+/g, " "), "class A { c() {} } new A().c();");
});

test("a method stays if another module, our code or a text mentions it", () => {
  const code = "class A { a() {} b() {} c() {} }";
  const [left] = withoutUnused([code, "x.a(); y['b']();"], "thing.c()");
  assert.equal(left, code);
});

test("what a method that stays mentions stays as well", () => {
  const code = "class A { a() { this.b(); } b() { this.d; } get d() { return 1; } }";
  assert.equal(one(code, "x.a()"), code);
});

test("what JavaScript calls by itself stays, and so do computed names", () => {
  const code = "class A { constructor() {} toString() {} valueOf() {} *[Symbol.iterator]() {} }";
  assert.equal(one(code), code);
});
