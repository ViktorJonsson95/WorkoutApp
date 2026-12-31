import { test } from "node:test";
import assert from "node:assert/strict";
import { corePose, push, squat, jack, type Point } from "../src/motion.ts";
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function close(a: number, b: number) {
  assert.ok(Math.abs(a - b) < 0.00001);
}
test("Armhävning – fasta kontaktpunkter, rak kropp och konstanta armlängder", () => {
  for (let i = 0; i <= 200; i++) {
    const pose = push(i / 200);
    const { ankle, hip, shoulder, elbow, wrist } = pose;
    assert.deepEqual(ankle, push(0).ankle);
    assert.deepEqual(wrist, push(0).wrist);
    close(distance(ankle, hip) + distance(hip, shoulder), 155);
    close(distance(shoulder, elbow), 33.5);
    close(distance(elbow, wrist), 33.5);
  }
  assert.ok(push(0.5).shoulder[1] > push(0).shoulder[1] + 45);
});
test("Knäböj – fast fot, konstant benlängd och sänkt höft", () => {
  for (let i = 0; i <= 200; i++) {
    const { ankle, knee, hip } = squat(i / 200);
    assert.deepEqual(ankle, squat(0).ankle);
    close(distance(ankle, knee), 47);
    close(distance(hip, knee), 48);
  }
  assert.ok(squat(0.5).hip[1] > squat(0).hip[1] + 45);
});
test("Step jacks – växlar fot och har alltid markkontakt", () => {
  for (let i = 0; i <= 200; i++) {
    const { left, right } = jack(i / 200);
    close(Math.max(left.ankle[1], right.ankle[1]), 192);
  }
  assert.ok(jack(0.25).right.ankle[0] > jack(0).right.ankle[0]);
  assert.ok(jack(0.75).left.ankle[0] < jack(0).left.ankle[0]);
  assert.deepEqual(jack(0), jack(1));
});

import {
  row,
  lunge,
  deadlift,
  pike,
  pullup,
  durations,
} from "../src/motion.ts";
import { plans } from "../src/plan.ts";
test("Alla styrkeövningar har en loop", () => {
  for (const id of [...plans[0], ...plans[1]]) assert.ok(durations[id] > 0);
  for (const f of [row, lunge, deadlift, pike, pullup])
    assert.deepEqual(f(0), f(1));
});
test("Rodd har stabil rygg och marklyft har raka armar och fast fot", () => {
  for (let i = 0; i <= 200; i++) {
    const r = row(i / 200),
      d = deadlift(i / 200);
    assert.deepEqual(r.shoulder, row(0).shoulder);
    close(distance(r.shoulder, r.elbow), 33);
    close(distance(r.elbow, r.wrist), 31);
    assert.deepEqual(d.ankle, deadlift(0).ankle);
    close(distance(d.shoulder, d.wrist), 64);
    assert.ok(d.wrist[1] + 33 < 202);
  }
  assert.ok(row(0.5).wrist[1] < row(0).wrist[1] - 40);
  assert.ok(deadlift(0.5).hip[0] < deadlift(0).hip[0] - 20);
});
test("Utfall växlar ben och lämnar främre foten i golvet", () => {
  for (let i = 0; i <= 200; i++) {
    const b = lunge(i / 200);
    assert.deepEqual(b.ankle, lunge(0).ankle);
    close(distance(b.hip, b.rear.knee), 47.5);
    close(distance(b.rear.knee, b.rear.ankle), 47.5);
  }
  assert.notEqual(lunge(0.25).nearBack, lunge(0.75).nearBack);
});
test("Pike push-ups och pull-ups håller händerna på plats", () => {
  for (let i = 0; i <= 200; i++) {
    const b = pike(i / 200),
      p = pullup(i / 200);
    assert.deepEqual(b.wrist, pike(0).wrist);
    assert.deepEqual(b.ankle, pike(0).ankle);
    close(distance(b.elbow, b.shoulder), 33.5);
    close(distance(b.elbow, b.wrist), 33.5);
    assert.ok(b.elbow[1] < b.wrist[1]);
    for (const side of ["left", "right"] as const) {
      const a = p[side];
      assert.deepEqual(a.wrist, pullup(0)[side].wrist);
      close(distance(a.elbow, a.wrist), 33);
      close(distance(a.elbow, a.shoulder), 33);
    }
  }
  assert.ok(pullup(0.5).y - 15 < 72);
});

import {
  hold,
  hipFlexor,
  figureFour,
  latReach,
  wallArms,
  stretchCue,
} from "../src/motion.ts";
import { locate } from "../src/plan.ts";
test("Stretching har sex loopar och behåller fem minuter", () => {
  const unique = new Set(plans[3]);
  assert.equal(unique.size, 6);
  for (const id of unique) assert.ok(durations[id] > 0);
  assert.equal(locate(3, 300), undefined);
  close(hold(0), hold(1));
  close(hold(0.3), 1);
  close(hold(0.7), 1);
  for (const f of [figureFour, hipFlexor, latReach])
    assert.deepEqual(f(0), f(1));
});
test("Instruktion och spegling växlar tillsammans för båda sidor", () => {
  for (const [time, id, right] of [
    [45, 18, false],
    [75, 18, true],
    [105, 19, false],
    [135, 19, true],
    [165, 20, false],
  ] as const) {
    const { step } = locate(3, time)!;
    assert.equal(step.id, id);
    const cue = stretchCue(id, step.label, "Bröststretch");
    assert.equal(cue.right, right);
    if (id !== 20) assert.ok(cue.tip.includes(right ? "höger" : "vänster"));
  }
});
test("Stödpunkter ligger kvar under stretchningen", () => {
  for (let i = 0; i <= 100; i++) {
    const t = i / 100,
      h = hipFlexor(t),
      f = figureFour(t),
      l = latReach(t);
    assert.deepEqual(h.rearKnee, hipFlexor(0).rearKnee);
    assert.deepEqual(h.ankle, hipFlexor(0).ankle);
    close(distance(h.hip, h.knee), 47.5);
    assert.deepEqual(l.wrist, latReach(0).wrist);
    assert.deepEqual(l.ankle, latReach(0).ankle);
    close(distance(l.hip, l.shoulder), 61.5);
    assert.deepEqual(f.hip, figureFour(0).hip);
    close(distance(f.knee, f.hip), 48);
    for (const sign of [-1, 1]) {
      const { shoulder, elbow, wrist } = wallArms(t, sign);
      close(distance(shoulder, elbow), 32);
      close(distance(elbow, wrist), 31);
    }
  }
});

test("Bålövningarnas rörelser loopar och behåller stödpunkterna", () => {
  for (const id of [52, 53, 54, 55]) {
    assert.deepEqual(corePose(id, 0), corePose(id, 1));
    for (let i = 0; i <= 100; i++) {
      const pose = corePose(id, i / 100);
      close(distance(pose.hip, pose.shoulder), 58);
      if (id === 54) {
        close(distance(pose.hip, pose.front.knee), 46);
        assert.deepEqual(pose.front.ankle, [188, 124]);
      }
      if (id === 55) {
        assert.equal(Math.max(pose.front.wrist[1], pose.back.wrist[1]), 129);
        assert.equal(Math.max(pose.front.knee[1], pose.back.knee[1]), 123);
      }
    }
  }
  assert.equal(stretchCue(53, "Höger", "").right, true);
});
