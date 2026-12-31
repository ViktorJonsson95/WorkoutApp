import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cardioV1to3,
  names,
  recordSets,
  sequence,
  locate,
  nextPlan,
} from "../src/plan.ts";
test("Passlängder", () =>
  [580, 580, 580, 300].forEach((n, p) => {
    assert.equal(
      sequence(p).reduce((a, s) => a + s.seconds, 0),
      n,
    );
    assert.equal(locate(p, n), undefined);
  }));
test("Uppvärmningen varierar men loggas som ett enda set", () => {
  const routines = new Set<string>();
  for (const p of [0, 1, 2]) {
    const moves = [0, 20, 40].map(time => {
      const now = locate(p, time)!;
      assert.equal(now.left, 20);
      assert.equal(now.canRest, false);
      assert.ok(now.step.warmupMove && names[now.step.warmupMove]);
      return now.step.warmupMove;
    });
    assert.equal(new Set(moves).size, 3);
    routines.add(moves.join());
    assert.equal(recordSets(p, 43)[0].workSeconds, 43);
    const sets = recordSets(p, 60);
    assert.equal(sets.length, 1);
    assert.equal(sets[0].exerciseId, 0);
    assert.equal(sets[0].workSeconds, 60);
    assert.equal(sets[0].sides, undefined);
  }
  assert.equal(routines.size, 3);
});
test("Sidbyte och utfall", () => {
  assert.equal(locate(0, 200)?.step.label, "Höger");
  assert.equal(locate(0, 240)?.step.id, 4);
});
test("Rotation", () => {
  assert.equal(nextPlan(2, true, false), 0);
  assert.equal(nextPlan(1, false, false), 1);
  assert.equal(nextPlan(1, true, true), 1);
});
test("Vanlig vila visar nästa övning enbart som förhandsinformation", () => {
  const now = locate(0, 105)!;
  assert.equal(now.step.rest, true);
  assert.equal(now.left, 15);
  assert.equal(now.canRest, false);
  assert.equal(now.next?.id, 2);
});
test("Avsluta armhävningar efter 15 sekunder och vila 25 + 20 sekunder", () => {
  const push = locate(0, 135)!;
  assert.equal(push.canRest, true);
  const rest = (t: number) => locate(0, t, push.recovery)!;
  assert.equal(rest(135).left, 45);
  assert.equal(rest(135).step.rest, true);
  assert.equal(rest(135).canRest, false);
  assert.equal(rest(135).index, rest(160).index);
  assert.equal(rest(160).left, 20);
  assert.equal(rest(180).step.id, 3);
  assert.equal(rest(180).canRest, true);
  assert.equal(rest(315).step.id, 2);
});
test("Tidig vila täcker båda sidorna vid rodd", () => {
  const target = locate(0, 190)!.recovery;
  assert.equal(locate(0, 190, target)?.left, 50);
  assert.equal(locate(0, 210, target)?.step.rest, true);
  assert.equal(locate(0, 240, target)?.step.id, 4);
  assert.equal(locate(0, 210, target)?.next?.id, 4);
});
test("Sista setet avslutar passet direkt utan vila", () => {
  for (const p of [0, 1, 2]) {
    const rests = sequence(p).filter(step => step.rest);
    assert.equal(rests.length, 8);
    for (let i = 0; i < rests.length; i++) {
      const now = locate(p, 100 + 60 * i)!;
      assert.equal(now.step.id, now.next?.id);
      assert.equal(now.left, 20);
    }
    assert.equal(locate(p, 540)?.canRest, false);
    assert.equal(locate(p, 579)?.left, 1);
    assert.equal(locate(p, 579)?.next, undefined);
    assert.equal(locate(p, 580), undefined);
  }
  assert.equal(locate(0, 560)?.step.label, "Höger");
});
test("Knappen visas bara under arbetsset", () => {
  assert.equal(locate(0, 10)?.canRest, false);
  assert.equal(locate(3, 10)?.canRest, false);
  assert.equal(locate(2, 70)?.canRest, true);
});
test("Armhävningar lagras som tre individuella set även vid tidig vila", () => {
  const rests = [135, 320].map((at) => ({
    at,
    recovery: locate(0, at)!.recovery,
  }));
  const saved = JSON.parse(
    JSON.stringify(recordSets(0, 580, rests)),
  ) as ReturnType<typeof recordSets>;
  const push = saved.filter((s) => s.exerciseId === 2);
  assert.deepEqual(
    push.map((s) => [s.setNumber, s.plannedSeconds, s.workSeconds, s.status]),
    [
      [1, 40, 15, "earlyRest"],
      [2, 40, 20, "earlyRest"],
      [3, 40, 40, "completed"],
    ],
  );
});
test("Avbrott räknar bara påbörjade set och exkluderar vila", () => {
  assert.equal(recordSets(0, 120).length, 2);
  const last = recordSets(0, 133).at(-1)!;
  assert.equal(last.workSeconds, 13);
  assert.equal(last.status, "aborted");
  assert.equal(
    recordSets(0, 151, [{ at: 135, recovery: locate(0, 120)!.recovery }]).at(-1)?.workSeconds,
    15,
  );
  assert.equal(
    recordSets(0, 120, [{ at: 120, recovery: locate(0, 120)!.recovery }]).at(-1)?.workSeconds,
    0,
  );
});
test("Rodd sparar båda sidor i ett set", () => {
  for (const at of [190, 210]) {
    const row = recordSets(0, 580, [
      { at, recovery: locate(0, at)!.recovery },
    ]).filter((s) => s.exerciseId === 3);
    assert.equal(row.length, 3);
    assert.equal(row[0].workSeconds, at - 180);
    assert.deepEqual(
      row[0].sides?.map((s) => s.workSeconds),
      at === 190 ? [10, 0] : [20, 10],
    );
  }
});
test("Alla pass loggar arbete inklusive uppvärmning utan intervallvilan", () => {
  for (const p of [0, 1, 2, 3]) {
    const sets = recordSets(p, p === 3 ? 300 : 580);
    assert.equal(
      sets.reduce((n, s) => n + s.workSeconds, 0),
      p === 3 ? 300 : 420,
    );
    assert.ok(sets.every((s) => s.status === "completed"));
  }
});
test("Kondition v4 har tre nya intervaller med egna logg-ID:n", () => {
  const sets = recordSets(2, 580).slice(1);
  assert.deepEqual(
    sets.map((s) => s.exerciseId),
    [8, 9, 10, 23, 12, 24, 25, 15, 16],
  );
  const positions = [3, 5, 6];
  assert.deepEqual(
    positions.map((i) => names[cardioV1to3[i]]),
    ["Sidosteg", "Skridskosteg", "Hälduttar"],
  );
  assert.deepEqual(
    positions.map((i) => sets[i].exerciseName),
    ["Knälyft med armdrag", "Snabba fötter", "Framåtspark med slag"],
  );
  for (const i of positions) {
    const start = 60 * (i + 1);
    assert.equal(locate(2, start - 1)?.next?.id, sets[i].exerciseId);
    assert.equal(locate(2, start)?.step.seconds, 40);
    assert.equal(locate(2, start + 40)?.step.rest, true);
  }
});

import {
  cardioPlan,
  rotation,
  nextCardio,
  moves,
  floorMoves,
} from "../src/cardio.ts";
test("Alla nya övningar har instruktion och en komplett bild", () => {
  for (const [name, tip, pose] of moves) {
    assert.ok(tip.length > 0);
    assert.equal(pose.length, 20);
    assert.ok(rotation.includes(names.indexOf(name)));
  }
  assert.equal(new Set(rotation).size, 35);
  assert.ok([11, 13, 14].every((id) => !rotation.includes(id)));
});
test("Hela rotationen utan överlapp mellan intilliggande pass", () => {
  const counts = new Map<number, number>();
  for (let n = 0; n < rotation.length; n++) {
    const order = cardioPlan(n);
    assert.equal(new Set(order).size, 9);
    assert.ok(order.every((id) => !cardioPlan(n + 1).includes(id)));
    assert.equal(locate(2, 580, undefined, order), undefined);
    const sets = recordSets(2, 580, [], order).slice(1);
    assert.deepEqual(
      sets.map((s) => s.exerciseId),
      order,
    );
    assert.equal(sets.length, 9);
    let floor = false;
    order.forEach((id, i) => {
      if (floor) assert.ok(floorMoves.has(id));
      floor = floorMoves.has(id);
      assert.equal(sets[i].plannedSeconds, 40);
      assert.equal(locate(2, (i + 1) * 60, undefined, order)?.step.id, id);
      if (i > 0)
        assert.equal(
          locate(2, (i + 1) * 60 - 5, undefined, order)?.next?.id,
          id,
        );
      counts.set(id, (counts.get(id) ?? 0) + 1);
    });
  }
  assert.ok([...counts.values()].every((count) => count === 9));
});
test("Endast slutförda nya konditionspass flyttar urvalet", () => {
  const log = [
    { version: 4, p: 2, complete: true },
    { version: 5, p: 2, complete: false },
    { version: 5, p: 0, complete: true },
  ];
  assert.deepEqual(nextCardio(log), cardioPlan(0));
  log.push({ version: 5, p: 2, complete: true });
  assert.deepEqual(nextCardio(log), cardioPlan(1));
});
test("Utfall byter sida och tidig vila loggas på rätt övning", () => {
  const order = cardioPlan(0),
    start = 60 * (order.indexOf(44) + 1);
  assert.equal(locate(2, start + 20, undefined, order)?.step.label, "Höger");
  const at = start + 25,
    recovery = locate(2, at, undefined, order)!.recovery;
  assert.equal(locate(2, at, recovery, order)?.left, 35);
  const set = recordSets(2, 580, [{ at, recovery }], order).find(
    (s) => s.exerciseId === 44,
  )!;
  assert.deepEqual(
    set.sides?.map((s) => s.workSeconds),
    [20, 5],
  );
});

test("Bål: fem minuter med sex byten och två separata sidoplankor", () => {
  const steps = sequence(4);
  assert.deepEqual(steps.filter(s => s.rest).map(s => s.seconds), Array(6).fill(5));
  assert.equal(locate(4, 100)?.step.label, "Vänster");
  assert.equal(locate(4, 130)?.next?.label, "Höger");
  assert.equal(locate(4, 135)?.step.label, "Höger");
  assert.equal(locate(4, 299)?.left, 1);
  assert.equal(locate(4, 300), undefined);
  const sets = recordSets(4, 300);
  assert.deepEqual(sets.map(s => s.exerciseName), [
    "Dead bug", "Planka", "Sidoplanka", "Sidoplanka", "Höftlyft", "Bird dog", "Cykelcrunch",
  ]);
  assert.deepEqual(sets.map(s => s.workSeconds), [45, 45, 30, 30, 45, 45, 30]);
  assert.equal(sets[3].sides?.[0].side, "Höger");
  assert.equal(recordSets(4, 145).at(-1)?.workSeconds, 10);
  const recovery = locate(4, 110)!.recovery;
  assert.equal(locate(4, 110, recovery)?.left, 25);
  assert.equal(recordSets(4, 300, [{ at: 110, recovery }])[2].workSeconds, 10);
});
