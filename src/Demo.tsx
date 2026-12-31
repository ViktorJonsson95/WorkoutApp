import {
  upright,
  sideMove,
  squatReach,
  bicycle,
  floorMove,
} from "./cardioMotion";
import { rotation } from "./cardio";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import {
  corePose,
  hold,
  hipFlexor,
  figureFour,
  latReach,
  wallArms,
  row,
  deadlift,
  pike,
  pullup,
  lunge,
  durations,
  jack,
  offset,
  push,
  squat,
  type Point,
} from "./motion";
import { names } from "./plan";
const skin = "#cd7951",
  dark = "#93462f",
  ink = "#142f30",
  green = "#147559",
  lime = "#d2fa78";
const line = (a: Point, b: Point, width: number, color: string) => (
  <line
    x1={a[0]}
    y1={a[1]}
    x2={b[0]}
    y2={b[1]}
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
  />
);
const between = (a: Point, b: Point, t: number): Point => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
];
const at = (point: Point, angle = 0) =>
  "translate(" + point.join(" ") + ") rotate(" + (angle * 180) / Math.PI + ")";
type Leg = { hip: Point; knee: Point; ankle: Point };
type Arm = { shoulder: Point; elbow: Point; wrist: Point };
function lowerLeg({ knee, ankle }: Leg, far = false) {
  const color = far ? dark : skin;
  return (
    <g>
      {line(knee, ankle, 10, color)}
      {line(between(knee, ankle, 0.17), between(knee, ankle, 0.42), 13, color)}
      {line(between(knee, ankle, 0.78), ankle, 11, "#f8f6df")}
    </g>
  );
}
function thigh({ hip, knee }: Leg, far = false, foreshortened = false) {
  const color = far ? dark : skin;
  const length = Math.hypot(hip[0] - knee[0], hip[1] - knee[1]);
  const hem = foreshortened
    ? Math.min(0.58, Math.max(0.05, 1 - 14 / length))
    : 0.58;
  return (
    <g>
      {line(hip, knee, 14, color)}
      {line(hip, between(hip, knee, hem), 21, far ? "#0c2326" : ink)}
      {line(
        between(hip, knee, hem - 0.02),
        between(hip, knee, hem + 0.03),
        16,
        far ? "#234b43" : "#326359",
      )}
      {foreshortened && <circle cx={knee[0]} cy={knee[1]} r="7" fill={color} />}
    </g>
  );
}
function leg(b: Leg, far = false) {
  return (
    <g>
      {lowerLeg(b, far)}
      {thigh(b, far)}
    </g>
  );
}
function shoe(pt: Point, angle = 0, sign = 1) {
  return (
    <g transform={at(pt, angle) + " scale(" + sign + " 1)"}>
      <path d="M-6 -3 Q-2 0 5 -4 L12 1 Q21 2 20 9 H-7Z" fill={ink} />
      <path d="M-7 7H20V10H-7Z" fill="#fffdf3" />
      <path d="M3 4L7 0H11L7 4Z" fill={lime} />
    </g>
  );
}
function arm({ shoulder, elbow, wrist }: Arm, far = false) {
  const color = far ? dark : skin;
  return (
    <g>
      {line(shoulder, elbow, 12, color)}
      {line(elbow, wrist, 10, color)}
      {line(elbow, between(elbow, wrist, 0.32), 11, color)}
      {line(
        shoulder,
        between(shoulder, elbow, 0.32),
        16,
        far ? "#105441" : green,
      )}
      {line(between(elbow, wrist, 0.78), between(elbow, wrist, 0.85), 11, ink)}
    </g>
  );
}
function head(point: Point, angle = 0, front = false) {
  return (
    <g transform={at(point, angle)}>
      <path d="M-6 2V-16H5V2" fill={dark} />
      <rect x="-10" y="-35" width="21" height="25" rx="9" fill={skin} />
      {!front && <path d="M10 -25L14 -19L9 -18Z" fill={skin} />}
      <path
        d={
          front
            ? "M-10 -20Q-17 -41 2 -38Q16 -39 10 -20L7 -30Q1 -27 -8 -29Z"
            : "M-9 -16Q-17 -39 0 -37Q8 -40 13 -33L10 -29L2 -29L0 -20L-5 -19L-5 -15Z"
        }
        fill={ink}
      />
      {!front && <circle cx="-2" cy="-21" r="3" fill={skin} />}
      <circle cx={front ? 4 : 8} cy="-23" r="1.1" fill={ink} />
      {front && <circle cx="-4" cy="-23" r="1.1" fill={ink} />}
    </g>
  );
}
function trunk(hip: Point, shoulder: Point, angle: number) {
  return (
    <g transform={at(shoulder, angle)}>
      <path
        d="M-14 3Q-13 -10 3 -8Q18 -8 16 13L12 36L14 56H-15L-12 30Z"
        fill={green}
      />
      <path d="M-13 6L-5 24L-7 53H-15L-12 30Z" fill="#105740" />
      <path d="M-15 48H14V61H-15Z" fill={ink} />
      <path d="M-14 44H13V47H-14Z" fill={lime} />
      <circle
        cx="0"
        cy={Math.hypot(hip[0] - shoulder[0], hip[1] - shoulder[1])}
        r="12"
        fill={ink}
      />
    </g>
  );
}
function sideView(id: number, t: number) {
  const isPush = id === 2;
  const b = isPush ? push(t) : squat(t);
  const { hip, shoulder, angle, ankle } = b;
  const hand = isPush ? push(t).wrist : offset(shoulder, 23, 11);
  const arms = {
    shoulder,
    elbow: isPush ? push(t).elbow : offset(shoulder, 9, 33),
    wrist: hand,
  };
  const floor = isPush ? 121 : 202;
  const shift = isPush ? "translate(5 -2)" : "translate(10 -2)";
  return (
    <>
      <ellipse
        cx="120"
        cy={floor}
        rx={isPush ? 105 : 65}
        ry="4"
        fill="#123a3020"
      />
      <g transform={shift}>
        {leg(b, true)}
        {shoe(ankle, isPush ? 1.12 : 0)}
        {arm(arms, true)}
      </g>
      {leg(b)}
      {shoe(ankle, isPush ? 1.12 : 0)}
      {head(shoulder, isPush ? angle : angle * 0.53)}
      {trunk(hip, shoulder, angle)}
      {!isPush && (
        <g transform={at(hand)}>
          <rect
            x="-2"
            y="-9"
            width="19"
            height="20"
            rx="7"
            stroke={ink}
            strokeWidth="5"
            fill="none"
          />
          <rect x="-6" y="4" width="27" height="23" rx="10" fill={ink} />
          <path d="M3 19L7 12H10L6 19ZM9 19L13 12H16L12 19Z" fill={lime} />
        </g>
      )}
      {arm(arms)}
      {isPush ? (
        <g transform={at(hand)}>
          <path d="M-5 1L4 0L9 5L18 7L19 10H-6Z" fill={skin} />
        </g>
      ) : (
        line(hand, offset(hand, 3, -4), 11, skin)
      )}
    </>
  );
}
function frontView(t: number) {
  const { cx, y, left, right } = jack(t);
  return (
    <>
      <ellipse cx="120" cy="203" rx="81" ry="4" fill="#123a3020" />
      {leg(left)}
      {leg(right)}
      {shoe(left.ankle, 0, -0.7)}
      {shoe(right.ankle, 0, 0.7)}
      <g transform={at([cx, y])}>
        <rect x="-20" y="-10" width="40" height="18" rx="7" fill={ink} />
        <path d="M-20 -61Q0 -68 20 -61V-36L17 -8H-17L-20 -36Z" fill={green} />
        <path d="M-17 -15H17V-12H-17Z" fill={lime} />
        <path d="M5 -45L9 -52H12L8 -45ZM10 -45L14 -52H17L13 -45Z" fill={lime} />
      </g>
      {head([cx, y - 60], 0, true)}
      {[left, right].map((a, i) => (
        <g key={i}>
          {arm(a)}
          {line(a.wrist, between(a.elbow, a.wrist, 1.22), 9, skin)}
        </g>
      ))}
    </>
  );
}
function bell(wrist: Point) {
  return (
    <g transform={at(wrist)}>
      <rect
        x="-10"
        y="-2"
        width="20"
        height="19"
        rx="8"
        fill="none"
        stroke={ink}
        strokeWidth="5"
      />
      <rect x="-14" y="10" width="28" height="23" rx="10" fill={ink} />
      <path d="M-6 26L-2 19H1L-3 26ZM0 26L4 19H7L3 26Z" fill={lime} />
      {line([-2, 0], [3, 0], 10, skin)}
    </g>
  );
}
function strength(id: number, t: number) {
  const step = id === 4 ? lunge(t) : undefined;
  const b = step ?? (id === 3 ? row(t) : id === 5 ? deadlift(t) : pike(t));
  const { hip, shoulder, angle, wrist } = b;
  const ground = id === 6 ? 191 : 202;
  const rear = step?.rear ?? b;
  const backAngle = step?.heel ?? 0;
  const isNear = step?.nearBack;
  const near = isNear ? rear : b,
    far = isNear ? b : rear;
  const toe = id === 6 ? 0.36 : 0;
  const support: Arm = {
    shoulder,
    elbow: offset(shoulder, 7, 30),
    wrist: offset(shoulder, -28, 43),
  };
  return (
    <>
      <ellipse cx="120" cy={ground} rx="90" ry="4" fill="#123a3020" />
      <g transform={id === 4 ? "translate(4 -1)" : "translate(9 -2)"}>
        {leg(far, true)}
        {shoe(far.ankle, isNear ? 0 : backAngle + toe)}
        {arm(id === 3 ? support : b, true)}
        {id === 3 && line(support.wrist, offset(support.wrist, -8, 2), 9, dark)}
      </g>
      {leg(near)}
      {shoe(near.ankle, isNear ? backAngle : toe)}
      {head(shoulder, id === 4 ? angle * 0.5 : id === 6 ? 2.68 : angle)}
      {trunk(hip, shoulder, angle)}
      {arm(b)}
      {id === 6 ? (
        <path
          transform={at(wrist)}
          d="M-5 1L4 0L9 5L18 7L19 10H-6Z"
          fill={skin}
        />
      ) : id === 4 ? (
        line(wrist, offset(wrist, -4, -4), 11, skin)
      ) : (
        bell(wrist)
      )}
    </>
  );
}
function barView(t: number) {
  const { left, right, y } = pullup(t);
  return (
    <>
      {leg(left)}
      {leg(right)}
      {shoe(left.ankle, 0, -0.7)}
      {shoe(right.ankle, 0, 0.7)}
      <g transform={at([120, y])}>
        <rect x="-20" y="44" width="40" height="18" rx="7" fill={ink} />
        <path d="M-20 -6Q0 -13 20 -6V19L17 47H-17L-20 19Z" fill={green} />
        <path d="M-17 40H17V43H-17Z" fill={lime} />
        <path d="M5 10L9 3H12L8 10ZM10 10L14 3H17L13 10Z" fill={lime} />
      </g>
      {head([120, y - 5], 0, true)}
      {arm(left)}
      {arm(right)}
      {line([49, 72], [191, 72], 7, ink)}
      {[left, right].map(({ wrist }, i) => (
        <g key={i}>
          {line(offset(wrist, -2, -1), offset(wrist, 2, -1), 11, skin)}
        </g>
      ))}
    </>
  );
}

const mat = (y: number) => (
  <rect x="14" y={y} width="212" height="5" rx="2.5" fill="#6ba68d" />
);
function kneeling(t: number) {
  const b = hipFlexor(t);
  const rear = {
    hip: b.hip,
    knee: b.rearKnee,
    ankle: offset(b.rearKnee, -47, 0),
  };
  return (
    <>
      {mat(202)}
      {leg(b, true)}
      {shoe(b.ankle)}
      <g transform="translate(6 -2)">{arm(b, true)}</g>
      {leg(rear)}
      {shoe(rear.ankle, Math.PI)}
      {head(b.shoulder)}
      {trunk(b.hip, b.shoulder, 0.05)}
      {arm(b)}
      {line(b.wrist, offset(b.wrist, 10, 0), 9, skin)}
    </>
  );
}
function lying(t: number) {
  const b = figureFour(t);
  const cross = {
    hip: b.hip,
    knee: offset(b.knee, 35, 27),
    ankle: between(b.knee, b.hip, 0.22),
  };
  return (
    <>
      {mat(176)}
      {leg(b, true)}
      {shoe(b.ankle, -0.65)}
      {head(b.shoulder, -Math.PI / 2)}
      {trunk(b.hip, b.shoulder, -Math.PI / 2)}
      {arm(b)}
      {line(b.wrist, offset(b.wrist, 5, -4), 10, skin)}
      {leg(cross)}
      {shoe(cross.ankle, -2.78)}
    </>
  );
}
function tableStretch(t: number) {
  const b = latReach(t);
  return (
    <>
      {mat(202)}
      <rect x="178" y="106" width="9" height="96" fill="#647f68" />
      <rect x="161" y="101" width="65" height="9" rx="3" fill="#405f4c" />
      <g transform="translate(8 -2)">
        {leg(b, true)}
        {shoe(b.ankle)}
        {arm(b, true)}
      </g>
      {leg(b)}
      {shoe(b.ankle)}
      {trunk(b.hip, b.shoulder, b.angle)}
      {head(b.shoulder, b.angle + 0.92)}
      {arm(b)}
      {line(b.wrist, offset(b.wrist, 13, 1), 8, skin)}
    </>
  );
}
function frontalStretch(id: number, t: number) {
  const seated = id === 17,
    wall = id === 22;
  const p = hold(t),
    lean = seated ? p : 0;
  const y = seated ? 153 : 109;
  const top = y - 55 + lean * 30;
  return (
    <>
      {wall && (
        <g>
          <rect x="31" y="-17" width="178" height="225" rx="5" fill="#b9d6c1" />
          <path
            d="M31 195H209M74 -17V195M166 -17V195"
            stroke="#99bca3"
            strokeWidth="2"
          />
        </g>
      )}
      {mat(seated ? 194 : 212)}
      {[-1, 1].map((s) => {
        const hip: Point = [120 + s * 10, y];
        const knee: Point = seated
          ? [120 + s * 52, y + 15]
          : [120 + s * 14, y + 46];
        const ankle: Point = seated
          ? [120 + s * 94, y + 30]
          : [120 + s * 18, y + 93];
        return (
          <g key={s}>
            {leg({ hip, knee, ankle })}
            {shoe(ankle, seated ? -s * 1.35 : 0, s * 0.77)}
          </g>
        );
      })}
      <g
        transform={
          "translate(120 " + y + ") scale(1 " + (1 - lean * 0.55) + ")"
        }
      >
        <rect x="-20" y="-10" width="40" height="18" rx="7" fill={ink} />
        <path d="M-20 -61Q0 -68 20 -61V-36L17 -8H-17L-20 -36Z" fill={green} />
        <path d="M-17 -15H17V-12H-17Z" fill={lime} />
        <path d="M5 -45L9 -52H12L8 -45ZM10 -45L14 -52H17L13 -45Z" fill={lime} />
      </g>
      {[-1, 1].map((s) => {
        const shoulder: Point = [120 + s * 17, top];
        const elbow: Point = seated
          ? [120 + s * (26 - 7 * p), top + 30]
          : [120 + s * (29 + 20 * p), top + 23 * (1 - p)];
        const wrist: Point = seated
          ? [120 + s * (15 - 4 * p), top + 57 + 6 * p]
          : [120 + s * (32 + 48 * p), top + 42 * (1 - p)];
        const a = wall ? wallArms(t, s) : { shoulder, elbow, wrist };
        return (
          <g key={s}>
            {arm(a)}
            {line(a.wrist, between(a.elbow, a.wrist, 1.31), 9, skin)}
          </g>
        );
      })}
      {head([120, top - 5 + lean * 20], 0, true)}
      {seated && (
        <ellipse
          cx="120"
          cy={top - 34 + lean * 26}
          rx="11"
          ry={4 + 7 * lean}
          fill={ink}
        />
      )}
    </>
  );
}
function stretching(id: number, t: number) {
  if (id === 18) return lying(t);
  if (id === 19) return kneeling(t);
  if (id === 21) return tableStretch(t);
  return frontalStretch(id, t);
}

function cardioView(id: number, t: number) {
  if (id === 49) {
    const b = bicycle(t);
    return (
      <>
        {mat(195)}
        {leg(b.far, true)}
        {shoe(b.far.ankle, -0.4)}
        {arm(b.far, true)}
        {head(b.shoulder, -0.84)}
        {trunk(b.hip, b.shoulder, b.angle)}
        {leg(b.near)}
        {shoe(b.near.ankle, -0.4)}
        {arm(b.near)}
        {line(b.near.wrist, offset(b.near.wrist, -4, -1), 10, skin)}
      </>
    );
  }
  if ([35, 43, 45].includes(id)) {
    const b = floorMove(id, t);
    return (
      <>
        {mat(202)}
        <g transform="translate(6 -2)">
          {leg(b.far, true)}
          {shoe(b.far.ankle, b.far.toe)}
          {arm(b, true)}
        </g>
        {leg(b.near)}
        {shoe(b.near.ankle, b.near.toe)}
        {head(b.shoulder, b.angle)}
        {trunk(b.hip, b.shoulder, b.angle)}
        {arm(b)}
        {line(
          b.wrist,
          offset(b.wrist, 12 * b.fold, 6 * b.fold - 6 * (1 - b.fold)),
          9,
          skin,
        )}
        {id === 35 && (
          <g opacity={0.45 + 0.45 * Math.cos(2 * Math.PI * t)}>
            <path
              d="M102 112q8 -8 16 0t16 0"
              fill="none"
              stroke={green}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        )}
      </>
    );
  }
  if ([8, 15, 16, 23, 24, 25, 28, 29, 36, 39, 40, 44, 51].includes(id)) {
    const b = [16, 28, 51].includes(id) ? null : sideMove(id, t);
    const body = b ?? squatReach(id, t);
    const near = "near" in body ? body.near : body,
      far = "far" in body ? body.far : body;
    return (
      <>
        <ellipse cx="120" cy="203" rx="98" ry="4" fill="#123a3020" />
        <g transform="translate(7 -2)">
          {leg(far, true)}
          {shoe(far.ankle, far.toe)}
          {arm(far, true)}
          {line(far.wrist, between(far.elbow, far.wrist, 1.19), 10, dark)}
        </g>
        {leg(near)}
        {shoe(near.ankle, near.toe)}
        {head(body.shoulder, body.angle * 0.7)}
        {trunk(body.hip, body.shoulder, body.angle)}
        {arm(near)}
        {line(near.wrist, between(near.elbow, near.wrist, 1.19), 10, skin)}
      </>
    );
  }
  const { cx, y, x, top, height, tilt, left, right } = upright(id, t);
  const forwardKnee = [12, 32, 41].includes(id);
  const legs = [left, right];
  const inFront = (b: Leg) => forwardKnee && b.ankle[1] < 175;
  function drawLeg(b: Leg, i: number) {
    const lifted = inFront(b);
    return (
      <g key={i}>
        {lifted ? (
          <>
            {thigh(b, false, true)}
            {lowerLeg(b)}
            <circle cx={b.knee[0]} cy={b.knee[1]} r="7" fill={skin} />
          </>
        ) : id === 46 || id === 30 ? (
          lowerLeg(b)
        ) : (
          leg(b)
        )}
        {shoe(b.ankle, 0, i === 0 ? -0.75 : 0.75)}
      </g>
    );
  }
  return (
    <>
      <ellipse cx="120" cy="203" rx="103" ry="4" fill="#123a3020" />
      {legs.map((b, i) => (inFront(b) ? null : drawLeg(b, i)))}
      <g transform={at([cx, y], tilt) + " scale(1 " + height / 55 + ")"}>
        <rect x="-20" y="-10" width="40" height="18" rx="7" fill={ink} />
        <path d="M-20 -61Q0 -68 20 -61V-36L17 -8H-17L-20 -36Z" fill={green} />
        <path d="M-17 -15H17V-12H-17Z" fill={lime} />
        <path d="M5 -45L9 -52H12L8 -45ZM10 -45L14 -52H17L13 -45Z" fill={lime} />
      </g>
      {/* Draw the raised shin over the thigh, but keep the reaching hand in front. */}
      {forwardKnee && legs.map((b, i) => (inFront(b) ? drawLeg(b, i) : null))}
      {(id === 46 || id === 30) && (
        <g>
          {thigh(left, false, true)}
          {thigh(right, false, true)}
        </g>
      )}
      {head([x, top - 5], tilt, true)}
      {[left, right].map((a, i) => (
        <g key={i}>
          {arm(a)}
          {line(a.wrist, between(a.elbow, a.wrist, 1.18), 11, skin)}
        </g>
      ))}
    </>
  );
}

function coreView(id: number, t: number) {
  const { hip, shoulder, angle, front, back } = corePose(id, t);
  const foot = id === 52 ? -1.15 : id === 55 ? 0.48 : 0;
  return (
    <g>
      {mat(134)}
      {leg(back, true)}
      {shoe(back.ankle, foot)}
      {arm(back, true)}
      {head(shoulder, id === 55 ? -1.95 : angle, id === 53)}
      {trunk(hip, shoulder, angle)}
      {leg(front)}
      {shoe(front.ankle, foot)}
      {arm(front)}
    </g>
  );
}

export function Frame({ id, t }: { id: number; t: number }) {
  if (id >= 52 && id <= 55)
    return (
      <svg viewBox="0 14 244 136" role="img" aria-label={names[id]}>
        {coreView(id, t)}
      </svg>
    );
  return (
    <svg
      viewBox={
        id === 30
          ? "-12 -36 264 254"
          : id === 49
            ? "0 82 240 130"
            : id === 35
              ? "0 80 240 140"
              : rotation.includes(id)
                ? "0 -36 240 254"
                : id === 17
                  ? "0 47 240 173"
                  : id === 18
                    ? "-15 52 224 150"
                    : id === 19
                      ? "0 26 240 185"
                      : id === 22
                        ? "0 -22 240 247"
                        : id === 20
                          ? "0 0 240 225"
                          : id === 7
                            ? "0 28 240 274"
                            : id === 6
                              ? "0 55 240 150"
                              : id === 3
                                ? "0 46 240 170"
                                : id === 2
                                  ? "0 12 240 124"
                                  : id === 9
                                    ? "0 -32 240 248"
                                    : "0 0 240 216"
      }
      role="img"
      aria-label={names[id]}
    >
      {rotation.includes(id) && id !== 9
        ? cardioView(id, t)
        : id >= 17 && id <= 22
          ? stretching(id, t)
          : id === 9
            ? frontView(t)
            : id === 7
              ? barView(t)
              : id >= 3 && id <= 6
                ? strength(id, t)
                : sideView(id, t)}
    </svg>
  );
}
function Film({ id, playing }: { id: number; playing: boolean }) {
  const elapsed = useRef(0);
  const [phase, setPhase] = useState(
    id >= 17 &&
      id <= 22 &&
      matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.5
      : 0,
  );
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(),
      frame = 0;
    function tick(now: number) {
      if (now - last >= 1000 / 32) {
        elapsed.current += Math.min(now - last, 80);
        last = now;
        setPhase((elapsed.current % durations[id]) / durations[id]);
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, id]);
  return <Frame id={id} t={phase} />;
}
export function Demo({
  id,
  active = true,
  right = false,
}: {
  id: number;
  active?: boolean;
  right?: boolean;
}) {
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const label = paused ? "Spela animation" : "Pausa animation";
  return (
    <div ref={ref} className={right ? "demo mirror" : "demo"}>
      <Film key={id} id={id} playing={active && visible && !paused} />
      {active && (
        <button
          type="button"
          className="filmControl"
          aria-label={label + " · " + names[id]}
          title={label}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      )}
    </div>
  );
}
