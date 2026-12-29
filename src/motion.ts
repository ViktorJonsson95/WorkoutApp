export type Point = [number, number];
export const offset = ([x, y]: Point, dx: number, dy: number): Point => [
  x + dx,
  y + dy,
];
// Angle measured clockwise from vertical.
export const along = (origin: Point, length: number, angle: number) =>
  offset(origin, length * Math.sin(angle), -length * Math.cos(angle));
const ease = (t: number) => (1 - Math.cos(2 * Math.PI * t)) / 2;
export const durations: Record<number, number> = {
  1: 3500,
  2: 2900,
  3: 2800,
  4: 5600,
  5: 3600,
  6: 3200,
  7: 3600,
  9: 3200,
  8: 1800,
  10: 1500,
  12: 2600,
  15: 1900,
  16: 2600,
  23: 2200,
  24: 950,
  25: 2600,
  26: 2400,
  27: 4100,
  28: 2900,
  29: 2100,
  30: 4600,
  31: 4400,
  32: 3200,
  33: 2200,
  34: 3800,
  35: 4400,
  36: 2700,
  37: 3500,
  38: 4200,
  39: 4500,
  40: 2000,
  41: 5200,
  42: 5100,
  43: 5300,
  44: 3100,
  45: 7800,
  46: 3900,
  47: 12000,
  48: 5900,
  49: 2600,
  50: 4100,
  51: 2500,
  17: 8000,
  18: 8500,
  19: 8000,
  20: 7500,
  21: 8500,
  22: 5800,
};
export function push(t: number) {
  const depth = ease(t);
  const ankle: Point = [24, 99],
    wrist: Point = [169, 111];
  const angle = 1.214 + depth * 0.345;
  const shoulder = along(ankle, 155, angle);
  const knee = along(ankle, 47, angle),
    hip = along(ankle, 96, angle);
  // Intersection of the upper-arm and forearm circles, folding toward the feet.
  const dx = wrist[0] - shoulder[0],
    dy = wrist[1] - shoulder[1];
  const k = Math.sqrt(33.5 ** 2 / (dx * dx + dy * dy) - 0.25);
  const elbow = offset(shoulder, dx / 2 - dy * k, dy / 2 + dx * k);
  return { ankle, knee, hip, shoulder, elbow, wrist, angle };
}
export function squat(t: number) {
  const depth = ease(t);
  const ankle: Point = [115, 192];
  const knee = along(ankle, 47, 0.06 + 0.57 * depth);
  const hip = along(knee, 48, -0.1 - 1.48 * depth);
  const angle = 0.05 + 0.45 * depth;
  const shoulder = along(hip, 59, angle);
  return { ankle, knee, hip, angle, shoulder };
}
export function jack(t: number) {
  const progress = ease(t * 2),
    side = t % 1 < 0.5 ? 1 : -1;
  const cx = 120 + side * progress * 14;
  const y = 100 + progress * 3 + 2 * Math.sin(4 * Math.PI * t) ** 2;
  function half(sign: number) {
    const step = side === sign;
    const hip: Point = [cx + sign * 10, y];
    const shoulder: Point = [cx + sign * 17, y - 55];
    const ankle: Point = [
      120 + sign * (12 + (step ? progress * 40 : 0)),
      192 - (step ? Math.sin(4 * Math.PI * t) ** 2 * 7 : 0),
    ];
    const knee: Point = [
      (hip[0] + ankle[0]) / 2 + sign * 2,
      (hip[1] + ankle[1]) / 2,
    ];
    const elbow = along(shoulder, 31, sign * (2.94 - 2.37 * progress));
    const wrist = along(elbow, 31, sign * (3 - 2.99 * progress));
    return { hip, shoulder, knee, ankle, elbow, wrist };
  }
  return { cx, y, left: half(-1), right: half(1) };
}

// Solve a two-link chain from the two fixed endpoints.
export function joint(a: Point, b: Point, len: number, sign: number): Point {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const k = sign * Math.sqrt(Math.max(0, (len * len) / (x * x + y * y) - 0.25));
  return offset(a, x / 2 - y * k, y / 2 + x * k);
}
export function row(t: number) {
  const ankle: Point = [94, 192],
    knee = along(ankle, 47, 0.31),
    hip = along(knee, 48, -0.77);
  const angle = 1.19,
    shoulder = along(hip, 59, angle);
  const elbow = along(shoulder, 33, Math.PI + 2.03 * ease(t));
  const wrist = along(elbow, 31, Math.PI - 0.14 * ease(t));
  return { hip, ankle, knee, shoulder, angle, elbow, wrist };
}
export function deadlift(t: number) {
  const depth = ease(t);
  const ankle: Point = [104, 192],
    knee = along(ankle, 47, 0.035 + 0.06 * depth);
  const hip = along(knee, 48, -0.06 - 0.6 * depth);
  const angle = 0.04 + 1.23 * depth,
    shoulder = along(hip, 59, angle);
  const wrist = along(shoulder, 64, Math.PI - 0.28 * (1 - depth));
  const elbow = offset(
    shoulder,
    (wrist[0] - shoulder[0]) / 2,
    (wrist[1] - shoulder[1]) / 2,
  );
  return { hip, ankle, knee, shoulder, angle, elbow, wrist };
}
export function lunge(t: number) {
  const phase = (t * 2) % 1;
  const progress = Math.min(phase, 1 - phase) * 2;
  const stride = ease(Math.min(1, progress / 0.58) / 2);
  const depth = ease(Math.max(0, (progress - 0.18) / 0.82) / 2);
  const ankle: Point = [150, 192];
  const knee = along(ankle, 47, 0.055 + 0.09 * depth);
  const hip = along(knee, 48, -0.1 - 0.34 * stride - 1.1 * depth);
  const rearAnkle: Point = [
    150 - 97 * stride,
    192 - 12 * stride - 12 * Math.sin(stride * Math.PI),
  ];
  const rear = { hip, knee: joint(hip, rearAnkle, 47.5, -1), ankle: rearAnkle };
  const angle = 0.05 + 0.17 * depth,
    shoulder = along(hip, 59, angle);
  const elbow = offset(shoulder, 12, 30),
    wrist = offset(shoulder, 22, 1);
  return {
    hip,
    knee,
    ankle,
    rear,
    nearBack: t % 1 >= 0.5,
    angle,
    shoulder,
    elbow,
    wrist,
    heel: stride * 0.96,
  };
}
export function pike(t: number) {
  const depth = ease(t);
  const ankle: Point = [37, 175],
    wrist: Point = [150, 181];
  const hip = along(ankle, 95, 0.36 + 0.6 * depth),
    knee = along(ankle, 47, 0.36 + 0.6 * depth);
  const angle = 2.31 - 0.28 * depth,
    shoulder = along(hip, 59, angle);
  const elbow = joint(shoulder, wrist, 33.5, 1);
  return { hip, knee, ankle, angle, shoulder, elbow, wrist };
}
export function pullup(t: number) {
  const height = ease(t);
  const y = 134 - 58 * height;
  function half(sign: number) {
    const shoulder: Point = [120 + 17 * sign, y],
      wrist: Point = [120 + 36 * sign, 72];
    const elbow = joint(shoulder, wrist, 33, sign);
    const hip: Point = [120 + sign * 10, y + 55],
      knee = offset(hip, sign * 2, 45),
      ankle = offset(knee, -sign * 3, 45);
    return { hip, knee, ankle, shoulder, wrist, elbow };
  }
  return { y, left: half(-1), right: half(1) };
}

// Pause in the stretched position before easing back.
export function hold(t: number) {
  return ease(Math.min(1, Math.min(t, 1 - t) / 0.29) / 2);
}
export function hipFlexor(t: number) {
  const rearKnee: Point = [94, 191];
  const hip = along(rearKnee, 48, 0.03 + 0.32 * hold(t));
  const ankle: Point = [158, 192];
  const knee = joint(hip, ankle, 47.5, -1);
  const shoulder = along(hip, 59, 0.05);
  const wrist = offset(knee, -10, -6);
  const elbow = joint(shoulder, wrist, 34, 1);
  return { rearKnee, hip, ankle, knee, shoulder, wrist, elbow };
}
export function figureFour(t: number) {
  const hip: Point = [113, 162];
  const knee = along(hip, 48, -0.04 - 0.51 * hold(t));
  const ankle = along(knee, 47, 1.2 + 0.4 * hold(t));
  const shoulder: Point = [54, 162];
  const wrist = offset(knee, 2, 14);
  const elbow = joint(shoulder, wrist, 34, 1);
  return { hip, knee, ankle, shoulder, wrist, elbow };
}
export function latReach(t: number) {
  const p = hold(t);
  const ankle: Point = [84, 192],
    wrist: Point = [177, 96];
  const hip: Point = [76 - 21 * p, 99 + 3 * p];
  const knee = joint(hip, ankle, 47.5, -1);
  const shoulder = joint(hip, wrist, 61.5, -1);
  const angle = Math.atan2(shoulder[0] - hip[0], hip[1] - shoulder[1]);
  return {
    ankle,
    hip,
    knee,
    shoulder,
    angle,
    wrist,
    elbow: offset(
      shoulder,
      (wrist[0] - shoulder[0]) / 2,
      (wrist[1] - shoulder[1]) / 2,
    ),
  };
}
export function wallArms(t: number, side: number) {
  const progress = ease(t);
  const shoulder: Point = [120 + side * 17, 54];
  const elbow = along(shoulder, 32, side * (2.08 - 1.42 * progress));
  const wrist = along(elbow, 31, side * (0.04 - 0.3 * progress));
  return { shoulder, elbow, wrist };
}

export function stretchCue(id: number, label: string, tip: string) {
  const side = label.toLowerCase();
  const right = (id === 18 || id === 19 || id === 44) && label === "Höger";
  if (id === 44)
    return {
      right,
      tip:
        "Kliv bak med " +
        side +
        " ben. Lyft sedan samma knä och vrid överkroppen mot det.",
    };
  if (id === 18)
    return {
      right,
      tip: "Lägg " + side + " fotled över motsatt lår. Dra låret mot dig.",
    };
  if (id === 19)
    return {
      right,
      tip: "Ha " + side + " knä i golvet. För höften lätt framåt.",
    };
  return { right, tip };
}
