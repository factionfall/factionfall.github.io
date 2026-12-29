import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, type BufferGeometry, SphereGeometry } from "three";
import { brush } from "../../src/view3d/brush.ts";

const listed = (geometry: BufferGeometry, colour = 0.4) => {
  const places = [...geometry.getAttribute("position").array];
  return {
    places,
    normals: [...geometry.getAttribute("normal").array],
    colours: places.map(() => colour),
    corners: [...(geometry.index?.array ?? [])],
  };
};

test("edges get lighter, round shapes stay as they are, and the inside of a corner gets darker", () => {
  const box = listed(new BoxGeometry(1, 1, 1).translate(0, 3, 0));
  brush(box);
  assert.ok(box.colours.every((value) => value > 0.45));

  const ball = listed(new SphereGeometry(1, 24, 16).translate(0, 3, 0));
  brush(ball);
  assert.ok(ball.colours.every((value) => Math.abs(value - 0.4) < 0.01));

  // The same box seen from inside: a room
  const room = listed(new BoxGeometry(1, 1, 1).translate(0, 3, 0));
  room.normals = room.normals.map((value) => -value);
  brush(room);
  assert.ok(room.colours.every((value) => value < 0.35));
});

test("it is darker close to the ground, and what shines stays as bright as it was", () => {
  const ball = listed(new SphereGeometry(1, 24, 16));
  brush(ball);
  const lowest = Math.min(...ball.colours);
  assert.ok(lowest < 0.32 && Math.max(...ball.colours) > 0.39);

  const lamp = listed(new BoxGeometry(1, 1, 1), 3);
  brush(lamp);
  assert.ok(lamp.colours.every((value) => value === 3));
});
