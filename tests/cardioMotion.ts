import { test } from "node:test";
import assert from "node:assert/strict";
import { rotation } from "../src/cardio.ts";
import { durations, stretchCue, jack } from "../src/motion.ts";
import { locate } from "../src/plan.ts";
import {
  sideMove,
  squatReach,
  upright,
  floorMove,
  bicycle,
} from "../src/cardioMotion.ts";

function peaks(sample: (t: number) => number) {
  const values = Array.from({ length: 501 }, (_, i) => sample(i / 500));
  return values.filter((x, i) => x > values[i - 1] && x >= values[i + 1])
    .length;
}
test("Kombinationer har rätt antal slag, steg och knädrag", () => {
  for (const id of [47, 48]) {
    const count = peaks(
      (t) => upright(id, t).right.shoulder[0] - upright(id, t).right.wrist[0],
    );
    assert.equal(count, id === 47 ? 8 : 4);
  }
  assert.equal(
    peaks((t) => -upright(41, t).right.knee[1]),
    3,
  );
  assert.equal(
    peaks((t) => upright(50, t).right.ankle[0]),
    2,
  );
  assert.equal(
    peaks((t) => floorMove(45, 0.33 + t * 0.34).near.ankle[0]),
    2,
  );
  assert.equal(
    peaks((t) => floorMove(45, 0.33 + t * 0.34).far.ankle[0]),
    2,
  );
});
test("Vid utfall med knälyft följer bilden sidbytet i aktivt pass", () => {
  const start = (rotation.indexOf(44) + 1) * 60;
  for (const time of [start, start + 20]) {
    const step = locate(2, time, undefined, rotation.slice(0, 9))!.step;
    const cue = stretchCue(step.id, step.label, "");
    assert.equal(cue.right, time > start);
    assert.ok(cue.tip.includes(step.label.toLowerCase()));
  }
});
test("Burpees håller händerna i golvet under stegen och plankan", () => {
  for (const id of [43, 45])
    for (let i = 0; i < 200; i++) {
      const b = floorMove(id, i / 200);
      if (b.fold === 1) assert.deepEqual(b.wrist, [164, 192]);
      assert.ok(b.wrist[1] <= 192.1);
    }
});
test("Alla 35 konditionsövningar loopar med ändliga koordinater", () => {
  for (const id of rotation) {
    assert.ok(durations[id] > 0);
    const sample = (t: number) =>
      id === 9
        ? jack(t)
        : id === 49
          ? bicycle(t)
          : [35, 43, 45].includes(id)
            ? floorMove(id, t)
            : [16, 28, 51].includes(id)
              ? squatReach(id, t)
              : [8, 15, 23, 24, 25, 29, 36, 39, 40, 44].includes(id)
                ? sideMove(id, t)
                : upright(id, t);
    function flatten(x: unknown): number[] {
      return typeof x === "number"
        ? [x]
        : Object.values(x as object).flatMap(flatten);
    }
    const start = flatten(sample(0));
    for (let i = 0; i <= 100; i++) {
      const pose = flatten(sample(i / 100));
      assert.ok(pose.every(Number.isFinite));
      if (i === 100)
        assert.ok(
          pose.every((v, n) => Math.abs(v - start[n]) < 0.001),
          String(id),
        );
    }
  }
});

test("Skridskodrag når motsatt stödfot och sträcker den fria armen utåt", () => {
  for (const t of [0.25, 0.75]) {
    const pose = upright(46, t);
    const lifted = t === 0.25 ? pose.right : pose.left;
    const planted = t === 0.25 ? pose.left : pose.right;
    const direction = t === 0.25 ? -1 : 1;
    assert.equal(planted.ankle[1], 192);
    assert.ok(lifted.ankle[1] < lifted.knee[1]);
    assert.ok(Math.abs(lifted.wrist[0] - planted.ankle[0]) < 2);
    assert.ok(Math.abs(lifted.wrist[1] - planted.ankle[1]) < 7);
    assert.ok((planted.wrist[0] - planted.shoulder[0]) * direction > 45);
    assert.ok(planted.wrist[1] < planted.shoulder[1]);
  }
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    for (const side of ["left", "right"] as const)
      assert.deepEqual(upright(46, t)[side].ankle, upright(33, t)[side].ankle);
  }
});
test("Tåtouch – den fria armen pekar utåt på båda sidor och handen ryms i bilden", () => {
  for (const t of [0.385, 0.885]) {
    const pose = upright(30, t);
    const free = t < 0.5 ? pose.right : pose.left;
    const reach = t < 0.5 ? pose.left : pose.right;
    assert.ok((free.wrist[0] - free.shoulder[0]) * (t < 0.5 ? 1 : -1) > 35);
    assert.ok(free.wrist[1] < free.shoulder[1]);
    assert.ok(
      Math.hypot(
        reach.wrist[0] - free.ankle[0],
        reach.wrist[1] - free.ankle[1],
      ) < 10,
    );
  }
  for (let i = 0; i < 500; i++) {
    const pose = upright(30, i / 500);
    for (const arm of [pose.left, pose.right]) {
      const x = arm.wrist[0] + 0.18 * (arm.wrist[0] - arm.elbow[0]);
      assert.ok(x >= -12 + 5.5 && x <= 252 - 5.5, String(x));
    }
  }
});
