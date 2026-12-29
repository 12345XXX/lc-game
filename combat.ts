import type { State } from "./race.ts";
import { fleet } from "./garage.ts";

export const combatState = () => ({
  skillHeld: false,
  active: 0,
  cooldown: 0,
  kick: 0,
  stagger: 0,
  immunity: 0,
  impact: 0,
  side: 0,
  loss: 0,
  hit: "",
  feedback: 0,
  bumpLock: 0,
});
// Both prediction and server contacts use the same 60 Hz thrust arc.
export function altitude(s: State) {
  const spec = fleet[s.car];
  if (!s.active || !spec.flight) return 0;
  // Half-cosine ramps for takeoff and landing with a sustained cruise.
  const ramp = Math.min(1, s.active / 36, (spec.duration - s.active) / 36);
  return spec.flight.height * 0.5 * (1 - Math.cos(Math.PI * ramp));
}
export function notifyHit(s: State, text: string) {
  s.hit = text;
  s.feedback = 42;
}
export function jolt(s: State, side: number, loss: number, power: number) {
  const before = s.v;
  s.v = Math.sign(before) * Math.max(0, Math.abs(before) - loss);
  s.loss = Math.round(Math.abs(before - s.v) * 3.6);
  s.side = side;
  s.impact = Math.min(1, power);
  s.bumpLock = 15;
}
export function updateSkill(s: State, pressed: boolean, turn: number) {
  const tap = pressed && !s.skillHeld;
  s.skillHeld = pressed;
  for (const key of [
    "active",
    "cooldown",
    "immunity",
    "stagger",
    "feedback",
    "bumpLock",
  ] as const)
    if (s[key]) s[key]--;
  s.impact = Math.max(0, s.impact - 1 / 15);
  if (!tap || s.cooldown || s.resetTimer || s.v < 0) return;
  const spec = fleet[s.car];
  s.active = spec.duration;
  s.cooldown = spec.cooldown * 60;
  s.loss = 0;
  notifyHit(s, spec.skill);
  switch (spec.kind) {
    case "dragon":
    case "flight":
      if (spec.kind === "dragon") {
        s.stagger = s.contact = s.impact = s.yaw = s.slip = 0;
        s.tanks = Math.min(2, s.tanks + 1);
        if (s.tanks === 2) s.charge = 0;
      }
      s.v = Math.min(
        s.rush ? Infinity : s.boost ? spec.flight.nitro : spec.flight.cap,
        s.v + spec.flight.launch,
      );
      s.slide = s.clean = s.kick = 0;
      break;
    case "pulse":
      s.v = Math.min(s.rush ? Infinity : 62, s.v + 4);
      break;
    case "guard":
      s.stagger = 0;
      s.kick = 0;
      break;
    case "ram":
      s.v = Math.min(s.rush ? Infinity : 62, s.v + 10);
      break;
    case "dash":
      s.kick = 15 * (turn || -Math.sign(s.lane) || 1);
      break;
    case "drain":
      if (s.tanks < 2) {
        s.charge += 45;
        if (s.charge >= 100) {
          s.tanks++;
          s.charge = s.tanks === 2 ? 0 : s.charge - 100;
          s.filled = 0.6;
        }
      }
      break;
    case "frost":
      s.stagger = 0;
      break;
  }
}
type Driver = { grid: number; s: State };
function shield(s: State) {
  return s.active > 0 && fleet[s.car].kind === "guard";
}
function strike(a: Driver, b: Driver, d: number, x: number) {
  const s = a.s,
    t = b.s,
    spec = fleet[s.car];
  if (!s.active || t.immunity || altitude(t) > 1.6) return;
  const cast = s.active === spec.duration;
  const range = Math.hypot(d, x);
  let shove = 0,
    loss = 0,
    slow = 0;
  switch (spec.kind) {
    case "pulse":
      if (!cast || range > 6) return;
      shove = 14;
      loss = 5;
      break;
    case "ram":
      if (d < 0 || d > 3.5 || Math.abs(x) > 2.2) return;
      shove = 11;
      loss = 9;
      break;
    case "dash":
      if (Math.abs(d) > 2.8 || Math.abs(x) > 2.5 || x * s.kick <= 0) return;
      shove = 17;
      loss = 4;
      break;
    case "drain":
      if (!cast || range > 9) return;
      shove = 4;
      loss = 4;
      slow = 36;
      break;
    case "frost":
      if (!cast || d > 0 || d < -13 || Math.abs(x) > 3.5) return;
      shove = 3;
      loss = 6;
      slow = 54;
      break;
    default:
      return;
  }
  if (shield(t)) {
    notifyHit(t, "护盾格挡");
    notifyHit(s, "被护盾挡下");
    return;
  }
  const dir = Math.sign(x) || -Math.sign(t.lane) || (a.grid < b.grid ? 1 : -1);
  t.kick = dir * shove;
  t.immunity = 78;
  t.stagger = slow;
  t.boost = t.spray = 0;
  jolt(t, -dir, loss, 0.95);
  notifyHit(t, "P" + a.grid + " · " + spec.skill);
  notifyHit(s, "命中 P" + b.grid);
}
// Shortest signed distance on a loop, including a rival one lap behind.
function gap(a: State, b: State, length: number) {
  const diff = b.d - a.d;
  return diff - Math.round(diff / length) * length;
}
function bump(a: Driver, b: Driver, length: number) {
  const s = a.s,
    t = b.s,
    d = gap(s, t, length),
    x = t.lane - s.lane;
  const across = 2.2 - Math.abs(x),
    along = 3.1 - Math.abs(d);
  if (across <= 0 || along <= 0 || Math.abs(altitude(s) - altitude(t)) > 1.6)
    return;
  const dir = Math.sign(x) || (a.grid < b.grid ? 1 : -1);
  const lateral = across < along;
  const rear = d >= 0 ? s : t,
    front = d >= 0 ? t : s;
  const closing = lateral
    ? dir * (s.v * Math.sin(s.yaw) + s.kick - t.v * Math.sin(t.yaw) - t.kick)
    : rear.v - front.v;
  if (lateral) {
    // Redistribute the correction if one kart is pinned against a barrier.
    const left = dir > 0 ? s : t,
      right = dir > 0 ? t : s;
    left.lane = Math.max(
      -9,
      Math.min(
        6.8,
        left.lane - across * (shield(left) ? 0.1 : shield(right) ? 0.9 : 0.5),
      ),
    );
    right.lane = left.lane + 2.2;
  } else {
    // Never grant race progress or a lap from the overlap correction.
    rear.d = Math.max(-18, rear.d - along);
  }
  if (closing <= 0) return;
  // Resolve the normal component even during the sound/impact debounce.
  // Use a low restitution bumper and higher effective mass under a shield.
  const relative = t.v - s.v;
  const fresh = closing > 0.35 && !s.bumpLock && !t.bumpLock;
  const inv = (car: State) => (shield(car) ? 0.18 : 1);
  const impulse = (closing * (fresh ? 1.28 : 1)) / (inv(s) + inv(t));
  for (const [p, other, side] of [
    [a, b, dir],
    [b, a, -dir],
  ] as const) {
    const car = p.s;
    const dv = impulse * inv(car);
    const before = car.v;
    if (lateral) {
      car.kick -= side * dv;
      // Tangential friction can only reduce relative sliding speed.
      car.v +=
        (car === s ? 1 : -1) *
        Math.sign(relative) *
        Math.min(
          (Math.abs(relative) * inv(car)) / (inv(s) + inv(t)),
          dv * 0.35,
        );
    } else {
      car.v = Math.min(
        car.rush ? Infinity : Math.max(62, before),
        Math.max(-8, before + (car === rear ? -dv : dv)),
      );
    }
    if (!fresh) continue;
    jolt(car, side, 0, Math.min(1, 0.24 + closing * 0.06));
    car.loss = Math.round(
      Math.max(0, Math.abs(before) - Math.abs(car.v)) * 3.6,
    );
    notifyHit(
      car,
      shield(car)
        ? "护盾缓冲"
        : (lateral ? "侧撞 " : car === rear ? "追尾 " : "被追尾 ") +
            "P" +
            other.grid,
    );
  }
}
export function resolveKarts(drivers: Driver[], length: number) {
  // Dragon phase ignores both skills and solid contacts, including the ramps.
  const live = drivers.filter(
    ({ s }) =>
      !s.resetTimer &&
      s.d < 3 * length &&
      !(s.active && fleet[s.car].kind === "dragon"),
  );
  for (const a of live)
    for (const b of live)
      if (a !== b) strike(a, b, gap(a.s, b.s, length), b.s.lane - a.s.lane);
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) bump(live[i], live[j], length);
}
