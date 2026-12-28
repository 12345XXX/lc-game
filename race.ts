import { carIndex, fleet } from "./garage.ts";
// East and south in metres from 116.445 E, 39.975 N. OSM contributors, ODbL.
const turns = [
  [-551, 715, 0],
  [-315, 418, 57],
  // Closed race extension south of the station. Two switchbacks and an S.
  [125, 845, 58],
  [125, 1000, 56],
  [-132, 1000, 48],
  [-132, 898, 46],
  [0, 898, 48],
  [0, 768, 56],
  [-140, 789, 42],
  [-232, 902, 45],
  [-350, 894, 38],
  [-418, 823, 39],
  [-578, 844, 54],
  [-584, 770, 17],
  [-568, 736, 10],
];
const lerp = (a: number[], b: number[], t: number) =>
  a.map((x, i) => x + (b[i] - x) * t);
function toward(a: number[], b: number[]) {
  return lerp(a, b, a[2] / Math.hypot(b[0] - a[0], b[1] - a[1]));
}
// Adjacent corner cutbacks must leave a forward segment between the curves.
for (let i = 0; i < turns.length; i++) {
  const [x, z, r] = turns[i],
    [u, v, q] = turns[(i + 1) % turns.length];
  if (r + q >= Math.hypot(x - u, z - v))
    throw new Error("Overlapping turns at " + i);
}
const path: number[][] = [];
turns.forEach((p, i) => {
  const a = toward(p, turns[(i + turns.length - 1) % turns.length]),
    b = toward(p, turns[(i + 1) % turns.length]);
  for (let j = 0; j <= p[2]; j++) {
    const t = j / (p[2] || 1);
    path.push(lerp(lerp(a, p, t), lerp(p, b, t), t));
  }
});
let length = 0;
const segments = path.map(([x, z], i) => {
  const [u, v] = path[(i + 1) % path.length],
    size = Math.hypot(u - x, v - z),
    start = length;
  length += size;
  return { x, z, start, size, angle: Math.atan2(v - z, u - x) };
});
export const L = length,
  finish = 3 * L,
  dt = 1 / 60;
function center(d: number) {
  const s = ((d % L) + L) % L;
  let lo = 0,
    hi = segments.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].start <= s) lo = mid;
    else hi = mid;
  }
  const { x, z, start, angle } = segments[lo];
  return {
    x: x + Math.cos(angle) * (s - start),
    z: z + Math.sin(angle) * (s - start),
  };
}
export function heading(d: number, span = 1.6) {
  const a = center(d - span),
    b = center(d + span);
  return Math.atan2(b.z - a.z, b.x - a.x);
}
export function point(d: number, lane = 0) {
  const { x, z } = center(d),
    angle = heading(d);
  return {
    x: x - lane * Math.sin(angle),
    z: z + lane * Math.cos(angle),
    angle,
  };
}
export const blank = () => ({
  gas: false,
  brake: false,
  turn: 0,
  drift: false,
  boost: false,
  reset: false,
});
export const create = (slot = 0, car = 0) => ({
  car: carIndex(car),
  d: -Math.floor(slot / 2) * 5,
  lane: slot % 2 ? 2 : -2,
  v: 0,
  yaw: 0,
  slide: 0,
  neutral: 0,
  slip: 0,
  contact: 0,
  charge: 0,
  spray: 0,
  boost: 0,
  held: false,
  gasHeld: false,
  resetHeld: false,
  tanks: 0,
  window: 0,
  clean: 0,
  filled: 0,
  resetTimer: 0,
  driftHeld: false,
  direction: 0,
  lastDirection: 0,
  linked: false,
  shots: 0,
  chain: 0,
  chainTime: 0,
  cutTime: 0,
  cutLock: 0,
  cutWindow: 0,
  flash: 0,
});
export type State = ReturnType<typeof create>;
export type Input = ReturnType<typeof blank>;
const jetCap = (chain: number) => 49 + Math.min(5, Math.max(0, chain - 1) * 2);
const clamp = (v: number, n: number) => Math.max(-n, Math.min(n, v));
function breakChain(s: State) {
  s.shots =
    s.window =
    s.chain =
    s.chainTime =
    s.cutWindow =
    s.flash =
    s.cutTime =
    s.cutLock =
      0;
  s.linked = false;
  s.lastDirection = s.direction = 0;
}

function bank(s: State) {
  s.shots = Math.min(2, s.shots + 1);
  s.window = 0.68;
  s.lastDirection = s.direction;
  s.cutWindow = s.linked ? 0 : 0.34;
}

export function step(s: State, i: Input) {
  if (s.d >= finish) return;
  const spec = fleet[s.car];
  const tapShift = i.drift && !s.driftHeld;
  s.driftHeld = i.drift;
  const tapGas = i.gas && !s.gasHeld;
  const tapBoost = i.boost && !s.held;
  const reset = i.reset && !s.resetHeld;
  s.gasHeld = i.gas;
  s.held = i.boost;
  s.resetHeld = i.reset;
  if (reset && s.resetTimer <= 0) {
    breakChain(s);
    Object.assign(s, {
      lane: 0,
      v: 0,
      slip: 0,
      yaw: 0,
      contact: 0,
      slide: 0,
      clean: 0,
      spray: 0,
      boost: 0,
      window: 0,
      resetTimer: 0.85,
    });
  }
  for (const key of [
    "spray",
    "boost",
    "filled",
    "window",
    "resetTimer",
    "cutWindow",
    "chainTime",
    "cutLock",
    "cutTime",
    "flash",
  ] as const)
    s[key] = Math.max(0, s[key] - dt);
  if (s.resetTimer > 0) return;
  s.neutral = i.turn === 0 ? s.neutral + dt : 0;
  if (!s.window) s.shots = 0;
  if (!s.chainTime) s.chain = 0;
  // A fresh opposite Shift tap after the initial slide arrests yaw.
  // Holding Shift and changing direction is ordinary countersteering.
  if (
    tapShift &&
    i.gas &&
    !i.brake &&
    s.cutWindow &&
    i.turn === -s.lastDirection &&
    s.v > 10 &&
    !s.contact
  ) {
    s.cutLock = 0.17;
    s.cutTime = 0.5;
    s.cutWindow = 0;
  }
  const drift =
    !s.cutLock &&
    !i.brake &&
    i.drift &&
    s.v > 10 &&
    (i.turn !== 0 || (s.slide > 0 && s.neutral < 0.13));
  if (i.brake) breakChain(s);
  if (tapBoost && s.tanks > 0 && !s.boost && s.v >= 0) {
    s.tanks--;
    s.boost = 2.65;
  }
  if (drift) {
    if (!s.slide) {
      s.direction = i.turn;
      s.linked =
        !i.gas && i.turn === s.lastDirection && !!(s.shots || s.chainTime);
      if (!s.linked && i.turn !== s.lastDirection) {
        s.chain = s.chainTime = s.shots = s.window = 0;
      }
    }
    if (!s.direction && i.turn) s.direction = i.turn;
    s.slide += dt;
    if (!s.contact && i.turn) {
      s.clean += dt;
      const speed = Math.min(1.2, s.v / 38);
      const angle = Math.min(1, Math.abs(s.slip) / 0.36);
      if (s.tanks < 2) {
        s.charge += dt * speed * (24 + 44 * angle) * spec.charge;
        if (s.charge >= 100) {
          s.tanks++;
          s.charge = s.tanks === 2 ? 0 : s.charge - 100;
          s.filled = 0.85;
        }
      }
    }
  } else {
    if (
      !i.brake &&
      !s.contact &&
      s.clean + 1e-8 >= (s.linked ? 5 * dt : 0.25)
    ) {
      if (!s.linked) {
        s.shots = 0;
        s.chain = 0;
        s.chainTime = 0;
      }
      bank(s);
    }
    s.slide = s.clean = 0;
    s.linked = false;
  }
  if (tapGas && !i.brake && s.shots > 0 && !s.contact) {
    s.shots--;
    s.cutWindow = 0;
    s.window = s.shots ? 0.64 : 0;
    s.chain++;
    s.chainTime = 0.8;
    s.flash = 0.29;
    s.spray = 0.72;
    // Each tap should be perceptible even if the prior exhaust hasn't faded.
    s.v = Math.min(
      s.boost ? 62 : Math.max(s.v, jetCap(s.chain)),
      s.v + (s.chain > 1 ? 5.4 : 3.6),
    );
  }
  const cap = s.boost ? 60 : s.spray ? jetCap(s.chain) : spec.speed;
  if (i.brake) s.v = Math.max(-8, s.v - dt * 31);
  else if (!i.gas) s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - dt * 9);
  else if (s.v > cap) s.v = Math.max(cap, s.v - 14 * dt);
  else
    s.v = Math.min(
      cap,
      s.v + dt * (s.boost || s.spray ? 37 : spec.acceleration),
    );
  const a = heading(s.d - 2),
    b = heading(s.d + 4);
  const bend = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 6;
  const push = clamp((bend * s.v * 0.4) / spec.grip, 0.69);
  // Short re-entries need less lateral travel. Let a committed drift
  // compensate for some outward push only when steering into the bend.
  const steering = drift
    ? s.linked
      ? 0.19
      : 0.25 + Math.max(0, push * i.turn) * 0.55
    : 0.235;
  const target = s.cutLock ? 0 : clamp(steering * i.turn - push, 0.77);
  s.yaw +=
    (target - s.yaw) * (1 - Math.exp(-dt * (s.cutLock ? 24 : drift ? 6.5 : 9)));
  const slip = drift ? i.turn * (s.linked ? 0.32 : 0.5) : 0;
  s.slip += (slip - s.slip) * (1 - Math.exp(-dt * (s.cutLock ? 25 : 8)));
  s.lane += s.v * Math.sin(s.yaw) * dt;
  s.d = Math.max(-18, s.d + s.v * Math.cos(s.yaw) * dt);
  if (Math.abs(s.lane) >= 9) {
    const side = Math.sign(s.lane);
    s.lane = side * 9;
    if (s.contact !== side) {
      s.v *= 1 - Math.min(0.42, Math.abs(s.yaw) * 0.83);
      breakChain(s);
      s.boost = s.spray = s.window = s.clean = 0;
    }
    s.contact = side;
    if (side * s.yaw * s.v > 0) s.yaw = 0;
    // Scraping trades speed for stability. A sustained scrape cannot accelerate.
    if (s.v > 14) s.v = Math.max(14, s.v - 30 * dt);
  } else if (Math.abs(s.lane) < 8.8) s.contact = 0;
}
export const corners = turns.slice(1).map(([x, z], i) => {
  let best = Infinity,
    d = 0;
  for (const seg of segments) {
    const dist = Math.hypot(seg.x - x, seg.z - z);
    if (dist < best) {
      d = seg.start;
      best = dist;
    }
  }
  const a = heading(d - 24),
    b = heading(d + 24);
  return { d, dir: Math.sign(Math.sin(b - a)), index: i + 1 };
});
