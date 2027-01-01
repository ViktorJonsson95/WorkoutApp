import { moves } from "./cardio.ts";
export const titles = ["Styrka A", "Styrka B", "Kondition", "Stretching", "Bål"];
export const names = [
  "Uppvärmning",
  "Goblet squat",
  "Armhävningar",
  "Kettlebell row",
  "Utfall bakåt",
  "Rumänska marklyft",
  "Pike push-ups",
  "Pull-ups",
  "Höga knän",
  "Step jacks",
  "Skuggboxning",
  "Sidosteg",
  "Stående cross crunch",
  "Skridskosteg",
  "Hälduttar",
  "Stående bergsklättrare",
  "Knäböj med sträck",
  "Pancake",
  "Figure 4",
  "Höftböjarstretch",
  "Bröststretch",
  "Latstretch",
  "Wall angels",
  "Knälyft med armdrag",
  "Snabba fötter",
  "Framåtspark med slag",
  ...moves.map((m) => m[0]),
  "Dead bug", "Sidoplanka", "Höftlyft", "Bird dog",
];
// Keep the original exercise IDs and schedule for historical exports.
export const cardioV1to3 = [8, 9, 10, 11, 12, 13, 14, 15, 16];
export const plans = [
  [1, 2, 3, 4, 2, 3, 1, 2, 3],
  [5, 6, 7, 5, 6, 7, 5, 6, 7],
  [8, 9, 10, 23, 12, 24, 25, 15, 16],
  [17, 18, 18, 19, 19, 20, 21, 22],
  [52, 35, 53, 53, 54, 55, 49],
];
// Use existing animations, but keep the warm-up as exercise 0 in the log.
export const warmups = [
  [29, 26, 36, 16],
  [26, 29, 37, 36],
  [40, 33, 26, 9],
];
export type Step = {
  warmupMove?: number;
  id: number;
  seconds: number;
  label: string;
  rest?: boolean;
};
export function sequence(p: number, order = plans[p]): Step[] {
  if (p === 4)
    return order.flatMap((id, i) => [
      ...(i ? [{ id, seconds: 5, label: "Byt position", rest: true }] : []),
      {
        id,
        seconds: [45, 45, 30, 30, 45, 45, 30][i],
        label: id === 53 ? (i === 2 ? "Vänster" : "Höger") : "Arbete",
      },
    ]);
  if (p === 3)
    return order.map((id, i) => ({
      id,
      seconds: [45, 30, 30, 30, 30, 45, 45, 45][i],
      label:
        ["", "Vänster", "Höger", "Vänster", "Höger", "", "", ""][i] ||
        "Stretching",
    }));
  return [
    ...warmups[p].map((warmupMove, i) => ({
      id: 0, warmupMove, seconds: 20, label: `Uppvärmning · ${i + 1}/${warmups[p].length}`,
    })),
    ...order.flatMap((id, i) => [
      ...(i > 0 ? [{ id, seconds: 20, label: "Vila", rest: true }] : []),
      ...(id === 3 || id === 44
        ? ["Vänster", "Höger"].map((label) => ({ id, seconds: 20, label }))
        : [{ id, seconds: 40, label: id === 4 ? "Växla ben" : "Arbete" }]),
    ]),
  ];
}
export function locate(
  p: number,
  time: number,
  restIndex?: number,
  order = plans[p],
) {
  let remaining = time;
  const steps = sequence(p, order);
  for (const [index, step] of steps.entries()) {
    if (remaining < step.seconds) {
      // A set can span two sides. Early rest lasts through its scheduled recovery.
      const recovery =
        p === 3 || !step.id || step.rest
          ? -1
          : steps.findIndex((s, i) => i > index && s.rest);
      const current = recovery >= 0 && recovery === restIndex ? recovery : index;
      const duration = steps
        .slice(index, current + 1)
        .reduce((n, s) => n + s.seconds, 0);
      return {
        step: steps[current],
        index: current,
        left: Math.ceil(duration - remaining),
        next: steps[current + 1],
        canRest: recovery >= 0 && current === index,
        recovery,
      };
    }
    remaining -= step.seconds;
  }
}
export function nextPlan(p: number, complete: boolean, extra: boolean) {
  return complete && !extra ? (p + 1) % 3 : p;
}

export type EarlyRest = { at: number; recovery: number };
export type SetResult = {
  exerciseId: number;
  exerciseName: string;
  setNumber: number;
  plannedSeconds: number;
  workSeconds: number;
  status: "completed" | "earlyRest" | "aborted";
  sides?: { side: string; plannedSeconds: number; workSeconds: number }[];
};

// All timestamps use the workout clock, which stops while paused.
export function recordSets(
  plan: number,
  elapsed: number,
  rests: EarlyRest[] = [],
  order = plans[plan],
): SetResult[] {
  const steps = sequence(plan, order);
  const results: SetResult[] = [];
  const counts = new Map<number, number>();
  let start = 0;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.rest) {
      start += step.seconds;
      continue;
    }
    const parts = [step];
    // Consecutive sides form one set before the next recovery.
    if (step.id === 0) {
      while (steps[i + 1]?.id === 0) parts.push(steps[++i]);
    } else if (plan !== 3) {
      while (steps[i + 1] && !steps[i + 1].rest) parts.push(steps[++i]);
    }
    const plannedSeconds = parts.reduce((sum, s) => sum + s.seconds, 0);
    const rest = rests.find(
      (r) =>
        r.recovery === i + 1 &&
        r.at >= start &&
        r.at < start + plannedSeconds &&
        r.at <= elapsed,
    );
    if (start >= elapsed && !rest) break;
    const workSeconds = Math.min(plannedSeconds, (rest?.at ?? elapsed) - start);
    const setNumber = (counts.get(step.id) ?? 0) + 1;
    counts.set(step.id, setNumber);
    const result: SetResult = {
      exerciseId: step.id,
      exerciseName: names[step.id],
      setNumber,
      plannedSeconds,
      workSeconds,
      status: rest
        ? "earlyRest"
        : workSeconds === plannedSeconds
          ? "completed"
          : "aborted",
    };
    if (
      (step.id !== 0 && parts.length > 1) ||
      step.label === "Vänster" ||
      step.label === "Höger"
    ) {
      let remaining = workSeconds;
      result.sides = parts.map((part) => {
        const used = Math.min(remaining, part.seconds);
        remaining -= used;
        return {
          side: part.label,
          plannedSeconds: part.seconds,
          workSeconds: used,
        };
      });
    }
    results.push(result);
    start += plannedSeconds;
  }
  return results;
}
