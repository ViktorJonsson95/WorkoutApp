import { along, offset, joint, lunge, type Point } from "./motion.ts";
export const pulse = (t: number) => Math.sin(Math.PI * t) ** 2;
const ramp = (t: number, a: number, b: number) =>
  pulse(0.5 * Math.max(0, Math.min(1, (t - a) / (b - a))));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
function arc(t: number, a: number, b: number) {
  return pulse(Math.max(0, Math.min(1, (t - a) / (b - a))));
}
export function sideMove(id: number, t: number) {
  const phase = (t * 2) % 1,
    p = pulse(phase),
    sign = t % 1 < 0.5 ? 1 : -1;
  const hinge = id === 36,
    quick = id === 24,
    kick = id === 25;
  const low = id === 39,
    twist = id === 44;
  const b = lunge((twist ? t : phase) * 0.5);
  const lift = twist ? arc(t, 0.58, 1) : 0;
  const depth = twist ? arc(t, 0, 0.58) : p;
  const reverse = twist ? lunge(Math.min(t / 0.58, 1) * 0.5) : b;
  let hip: Point = [109, 98 + 3 * p];
  let angle = 0.06;
  if (quick) {
    hip = [106, 110 + p * 2];
    angle = 0.24;
  }
  if (hinge) {
    hip = [103, 111];
    angle = 0.55;
  }
  if (low || twist) {
    hip = reverse.hip;
    angle = low ? 0.12 + 0.98 * depth : 0.08 + 0.23 * lift;
  }
  const shoulder = along(hip, 59, angle);
  function half(s: number) {
    const moving = (twist ? 1 : sign) === s;
    const step = moving ? p : 0,
      opposite = moving ? 0 : p;
    let knee = along(hip, 47, Math.PI - (0.08 + 1.56 * step));
    let ankle = along(knee, 47, Math.PI + 0.08 + 0.18 * step);
    let toe = 0;
    if (quick || hinge) {
      ankle = [111 - (hinge ? 48 : 4) * step, 192 - (quick ? 11 : 8) * step];
      knee = joint(hip, ankle, 47.5, -1);
      toe = hinge ? 0.48 * step : 0;
    }

    if (kick) {
      knee = along(hip, 47, Math.PI - 0.08 - 1.42 * step);
      ankle = along(
        knee,
        47,
        Math.PI + 0.08 - 1.32 * (moving ? arc(phase, 0.16, 0.84) : 0),
      );
      toe = -0.52 * step;
    }
    if (low || twist) {
      const fixed = moving ? reverse.rear : reverse;
      knee = fixed.knee;
      ankle = fixed.ankle;
      toe = moving ? reverse.heel : 0;
      if (twist && moving && t >= 0.58) {
        knee = along(
          hip,
          47.5,
          Math.atan2(fixed.knee[0] - hip[0], hip[1] - fixed.knee[1]) -
            1.73 * lift,
        );
        ankle = along(
          knee,
          47.5,
          Math.PI +
            Math.asin((fixed.knee[0] - fixed.ankle[0]) / 47.5) +
            0.29 * lift,
        );
      }
    }
    let elbow = along(
      shoulder,
      32,
      Math.PI - 0.15 - 0.94 * opposite + 0.86 * step,
    );
    let wrist = along(elbow, 30, 1.52 - 1.03 * opposite + 0.5 * step);
    if (id === 15 || id === 29) {
      const up = id === 15 ? opposite : p;
      elbow = offset(shoulder, 18 - 10 * up, 25 - 54 * up);
      wrist = offset(elbow, 13 - 10 * up, -27 - 3 * up);
    }
    if (id === 23 || twist) {
      const down = twist ? lift : p;
      elbow = offset(shoulder, 13 + 9 * down, -26 + 49 * down);
      wrist = offset(elbow, 1 + 17 * down, -30 + 42 * down);
    }
    if (kick || id === 40) {
      elbow = offset(shoulder, 12 + 20 * opposite, 27 - 27 * opposite);
      wrist = offset(elbow, 6 + 25 * opposite, -29 + 29 * opposite);
    }
    if (hinge) {
      elbow = offset(shoulder, -28, 14);
      wrist = along(elbow, 31, 2.77 + 1.6 * p);
    }
    if (low) {
      elbow = along(shoulder, 32, 0.16 + 2.86 * depth);
      wrist = along(elbow, 31, 0.1 + 3.09 * depth);
    }
    return { hip, knee, ankle, toe, shoulder, elbow, wrist };
  }
  return { hip, angle, shoulder, near: half(1), far: half(-1) };
}

export function squatReach(id: number, t: number) {
  const p = pulse(t);
  const toe = id === 16 ? 0 : 0.46 * (1 - p) ** 4;
  const ankle: Point = [112, 192 - 8 * (1 - p) ** 4 * Number(id !== 16)];
  const knee = along(ankle, 47, 0.06 + 0.57 * p);
  const hip = along(knee, 48, -0.1 - 1.48 * p);
  const angle = 0.04 + (id === 16 ? 0.48 : 1.23) * p;
  const shoulder = along(hip, 59, angle);
  const swing = id === 51 ? ramp(t, 0.07, 0.45) - ramp(t, 0.57, 0.99) : p;
  const elbow = along(shoulder, 32, 0.12 + (id === 16 ? 2 : 2.86) * swing);
  const wrist = along(elbow, 31, 0.06 + (id === 16 ? 1.31 : 3.18) * swing);
  return { hip, ankle, knee, angle, shoulder, elbow, wrist, toe };
}

// Front view projects knees toward the camera during squats and crunches.
export function upright(id: number, t: number) {
  const cycle = t % 1,
    phase = (cycle * 2) % 1,
    sign = cycle < 0.5 ? 1 : -1;
  const p = pulse(phase);
  const double = id === 50,
    triple = id === 41;
  const cross = id === 12 || id === 42;
  const hit = id === 10 || id === 47 || id === 48;
  const combo = id === 47 ? phase : cycle;
  const punches = id === 47 || id === 48;
  const low = punches ? ramp(combo, 0.4, 0.5) - ramp(combo, 0.9, 1) : 0;
  const beat = punches ? (combo % 0.5) * 10 : cycle * 2;
  const strike = beat < 4 ? pulse(beat) : 0;
  const hand = Math.floor(beat) % 2 === 0 ? 1 : -1;
  const swing = double ? pulse(phase * 2) : p;
  const reach = triple ? pulse(phase * 3) : id === 42 ? arc(phase, 0.54, 1) : p;
  const walk = id === 30 || id === 38;
  const bow = [27, 30, 31, 46].includes(id);
  const travel = walk ? ramp(phase, 0, 0.65) : 0;
  const dip = bow ? arc(phase, walk ? 0.54 : 0.14, walk ? 1 : 0.86) : 0;
  let stride = [26, 27, 31, 34, 50].includes(id) ? swing * 48 : 0;
  let drop = 0,
    shift = sign * stride * 0.48,
    tilt = 0;
  if (id === 34) drop = 42 * arc(phase, 0.12, 0.88);
  if (bow) {
    drop = 51 * dip;
    tilt = sign * 0.33 * dip;
  }
  if (id === 33) shift = -sign * 24 * p;
  if (id === 46) {
    shift = -sign * 15 * p;
    tilt = -sign * 0.17 * dip;
  }
  if (walk) {
    shift = sign * (travel - 0.5) * 68;
    drop +=
      id === 38
        ? 19 * (1 - arc(phase, 0.66, 1))
        : 4 * Math.sin(phase * Math.PI * 5) ** 2;
  }
  if (id === 37) {
    tilt = sign * 0.4 * p;
    drop = 21 * p;
  }
  if (id === 47) {
    stride = low * 43;
    shift = sign * stride * 0.5;
  }
  if (punches) drop = 39 * low;
  if (id === 42) drop = 41 * arc(phase, 0, 0.54);
  if (cross || triple || id === 32) {
    tilt = sign * 0.28 * reach;
    shift = -sign * 9 * reach;
  }
  const cx = 120 + shift,
    y = 99 + drop + stride * 0.07;
  const height =
    55 - 23 * dip - (10 * drop) / 55 - (cross || id === 32 ? reach * 10 : 0);
  const x = cx + Math.sin(tilt) * height,
    top = y - height * Math.cos(tilt);
  function half(s: number) {
    const step = sign === s,
      hip: Point = [cx + s * 10, y];
    let ankle: Point = [
      120 +
        s *
          (id === 48 || id === 10 || id === 42 || id === 32 || id === 37
            ? 28
            : 13) +
        (step ? stride * s : 0),
      192 -
        (step ? 7 * pulse(2 * (double ? phase * 2 : phase)) : 0) *
          Number(stride > 0),
    ];
    if (walk) {
      // Move feet in turn. Both land before the reach.
      const lead = step
        ? ramp(phase, 0, 0.21) + ramp(phase, 0.42, 0.63)
        : ramp(phase, 0.21, 0.42) + ramp(phase, 0.63, 0.82);
      ankle = [120 + s * 14 + sign * (lead - 1) * 34, 192 - 8 * pulse(lead)];
    }
    let knee: Point = [
      (hip[0] + ankle[0]) / 2 + s * (3 + drop * 0.34),
      y + (93 - drop) * 0.49 - drop * 0.22,
    ];
    if ((cross || triple || id === 32) && step) {
      knee = offset(
        knee,
        s * (id === 32 ? 7 : -13) * reach,
        -(id === 32 ? 51 : 60) * reach,
      );
      ankle = offset(
        ankle,
        -s * (id === 32 ? -17 : 10) * reach,
        -(id === 32 ? 107 : 60) * reach,
      );
    }
    if (id === 33 || id === 46) {
      const up = step ? p : 0;
      ankle = offset(ankle, s * 5 * up, -72 * up);
      knee = offset(knee, -s * 4 * up, -5 * up);
      if (id === 46 && step) knee = offset(knee, -s * 12 * dip, 0);
    }
    const shoulder: Point = [x + s * 17, top + s * tilt * 12];
    let elbow = offset(shoulder, s * 10, 28),
      wrist = offset(elbow, s * 4, 28);
    if (id === 33) {
      elbow = offset(shoulder, s * (19 - 7 * p), 16 - 43 * p);
      wrist = offset(elbow, -s * 5, -29);
    }
    if (hit) {
      const pow = hand === s ? strike : 0;
      elbow = offset(shoulder, s * (9 - 37 * pow), 26 - 26 * pow);
      wrist = offset(shoulder, s * (-4 - 52 * pow), -4 + 4 * pow);
    }
    if (id === 26 || double) {
      const amount = step && (!double || phase >= 0.5) ? swing : 0;
      elbow = offset(shoulder, s * (10 - 39 * amount), 28 - 30 * amount);
      wrist = offset(shoulder, s * (16 - 73 * amount), 54 - 60 * amount);
    }
    if (cross || id === 32) {
      const crunch = step ? 0 : reach;
      elbow = offset(
        shoulder,
        s * (24 - 49 * crunch),
        (cross ? 18 : 0) + crunch * (cross ? 16 : 13),
      );
      wrist = cross
        ? offset(shoulder, -s * 8, -13 + 7 * crunch)
        : offset(shoulder, s * (55 - 103 * crunch), 27 * crunch);
    }
    if (triple || id === 37) {
      const down = triple ? reach : p;
      const lean =
        sign *
        (triple
          ? ramp(phase, 0, 0.12) - ramp(phase, 0.88, 1)
          : Math.sin(phase * Math.PI));
      elbow = offset(shoulder, lean * (-16 + 37 * down), -25 + 51 * down);
      wrist = offset(
        shoulder,
        lean * (-28 + 66 * down) - s * 10,
        -53 + 96 * down,
      );
    }
    if (id === 46) {
      // The arm on the lifted heel's side reaches across to the planted shoe.
      if (step) {
        const relaxed = along(shoulder, 62, s * 2.8);
        wrist = [mix(relaxed[0], 120 - s * 13, dip), mix(relaxed[1], 187, dip)];
        elbow = [(shoulder[0] + wrist[0]) / 2, (shoulder[1] + wrist[1]) / 2];
      } else {
        const angle = s * (2.8 - 1.72 * p);
        elbow = along(shoulder, 31, angle);
        wrist = along(elbow, 31, angle);
      }
    } else if (bow) {
      const sweep = id === 31 ? 1 - dip : 0;
      const freeArm = step && id === 30;
      elbow = offset(shoulder, s * 8 + sign * 13 * dip, 28 - 55 * sweep);
      wrist = offset(shoulder, s * 9 + sign * 24 * dip, 56 - 112 * sweep);
      if (freeArm) {
        const angle = s * (2.98 - 2.14 * dip);
        elbow = along(shoulder, 29, angle);
        wrist = along(elbow, 29, angle);
      }
      if (id === 31) {
        elbow = offset(shoulder, s * (7 + 24 * pulse(sweep)), 28 - 55 * sweep);
        wrist = offset(
          shoulder,
          s * (10 + 49 * pulse(sweep)),
          56 - 112 * sweep,
        );
      }
      if (!freeArm && dip > 0) {
        const target = step ? ankle : [120 + sign * (id === 30 ? 48 : 54), 192];
        wrist = [
          mix(wrist[0], target[0] - s * 6, dip),
          mix(wrist[1], 189, dip),
        ];
        elbow = [(wrist[0] + shoulder[0]) / 2, (wrist[1] + shoulder[1]) / 2];
      }
    }
    if (id === 34) {
      elbow = offset(shoulder, 10 * s, 28);
      wrist = offset(shoulder, -s * 15, 12);
    }
    if (id === 38) {
      const drive =
        sign * s * Math.sin(phase * Math.PI * 8) * (1 - ramp(phase, 0.58, 0.7));
      const up = arc(phase, 0.66, 1);
      elbow = offset(shoulder, s * 11, 25 - 54 * up);
      wrist = offset(shoulder, s * (8 + drive * 18), 12 + drive * 24 - 68 * up);
    }
    return { hip, knee, ankle, shoulder, elbow, wrist };
  }
  return { cx, y, x, top, height, tilt, left: half(-1), right: half(1) };
}

export function floorMove(id: number, t: number) {
  const still = id === 35;
  const climbers = id === 45;
  const clock = climbers ? 8 : 6;
  const u = t * clock,
    edge = Math.min(u, clock - u);
  const fold = still ? 1 : ramp(edge, 0, 1.42);
  const out = still ? 1 : ramp(edge, 1.42, 2.52);
  const stand = id === 43 ? (1 - fold) ** 5 : 0;
  const hip: Point = [
    mix(132, 101, fold) + 7 * out,
    98 - 7 * stand + 44 * fold + 5 * out,
  ];
  const angle =
    0.04 + 1.25 * fold - 0.055 * out + (still ? 0.021 * pulse(t) : 0);
  const shoulder = along(hip, 59, angle);
  const target: Point = [164, 192];
  const finalAngle = Math.atan2(
    target[0] - shoulder[0],
    shoulder[1] - target[1],
  );
  const angleToFloor = finalAngle < 0 ? finalAngle + 2 * Math.PI : finalAngle;
  const wrist: Point =
    fold === 1
      ? target
      : along(shoulder, 62 + 4.4 * fold, mix(0.22, angleToFloor, fold));
  const elbow = joint(shoulder, wrist, 33.5, 1);
  function half(s: number) {
    const step = still
      ? 1
      : ramp(edge, s < 0 ? 1.42 : 1.99, s < 0 ? 1.99 : 2.56);
    const beat = (u - 2.6) / 0.7;
    const kneeDrive =
      climbers &&
      beat >= 0 &&
      beat < 4 &&
      Math.floor(beat) % 2 === (s < 0 ? 0 : 1)
        ? pulse(beat)
        : 0;
    const ankle: Point = [
      131 - step * 113 + 74 * kneeDrive,
      192 -
        7 * stand -
        13 * step -
        16 * Math.sin(step * Math.PI) -
        15 * kneeDrive,
    ];
    const knee = joint(hip, ankle, 47.5, -1);
    if (step === 1 && out === 1 && kneeDrive === 0) {
      knee[0] = (hip[0] + ankle[0]) / 2;
      knee[1] = (hip[1] + ankle[1]) / 2;
    }
    return { hip, knee, ankle, toe: 0.39 * stand + 1.1 * step };
  }
  return {
    hip,
    angle,
    shoulder,
    elbow,
    wrist,
    near: half(1),
    far: half(-1),
    fold,
  };
}
export function bicycle(t: number) {
  const spin = Math.cos(t * 2 * Math.PI);
  const hip: Point = [110, 180],
    angle = -1.24 + 0.12 * Math.abs(spin);
  const shoulder = along(hip, 59, angle);
  function half(s: number) {
    const p = (1 + spin * s) / 2;
    const knee = along(hip, 47, 1.38 - 1.96 * p);
    const ankle = along(
      knee,
      47,
      1.53 + 0.22 * p + 0.23 * Math.sin(t * 2 * Math.PI) * s,
    );
    const elbow = offset(shoulder, 3 + 22 * (1 - p), -29 + 12 * (1 - p));
    const wrist = offset(shoulder, -19, -13);
    return { hip, knee, ankle, shoulder, elbow, wrist };
  }
  return { hip, angle, shoulder, near: half(1), far: half(-1) };
}
