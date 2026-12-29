import {
  altitude,
  combatState,
  jolt,
  notifyHit,
  updateSkill,
} from "./combat.ts";
import { carIndex, fleet } from "./garage.ts";
import { tracks, trackIndex } from "./tracks.ts";
export const { L, finish, heading, point, corners } = tracks[0];
export const dt = 1 / 60;
export const blank = () => ({
  gas: false,
  brake: false,
  turn: 0,
  drift: false,
  boost: false,
  reset: false,
  skill: false,
});
export const create = (slot = 0, car = 0, track = 0, rush = false) => ({
  rush,
  ...combatState(),
  car: carIndex(car),
  track: trackIndex(track),
  shortcut: false,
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
  const { heading, finish, L, cut } = tracks[s.track];
  if (s.d >= finish) return;
  // A room rule, applied identically to client prediction and server input.
  if (s.rush && (!i.gas || i.brake)) i = { ...i, gas: true, brake: false };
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
      ...combatState(),
      cooldown: s.cooldown,
      skillHeld: !!i.skill,
      lane: 0,
      shortcut: false,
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
  updateSkill(s, !!i.skill, i.turn);
  if (s.resetTimer > 0) return;
  const flying = !!spec.flight && s.active > 0;
  const dragon = spec.kind === "dragon";
  const phased = dragon && flying;
  const clear = phased || (flying && altitude(s) > 1.6);
  const nitroCap = dragon ? 78 : 60;
  const sprayCap = (chain: number) => jetCap(chain) * (dragon ? 1.3 : 1);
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
    !flying &&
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
  if ((s.rush || tapGas) && !i.brake && s.shots > 0 && !s.contact) {
    s.shots--;
    s.cutWindow = 0;
    s.window = s.shots ? 0.64 : 0;
    s.chain++;
    s.chainTime = 0.8;
    s.flash = 0.29;
    s.spray = 0.72;
    // Each tap should be perceptible even if the prior exhaust hasn't faded.
    s.v = Math.min(
      s.rush
        ? Infinity
        : Math.max(s.v, s.boost ? nitroCap + 2 : sprayCap(s.chain)),
      s.v + (s.chain > 1 ? 5.4 : 3.6),
    );
  }
  const cap = flying
    ? s.boost
      ? spec.flight.nitro
      : spec.flight.cap
    : s.boost
      ? nitroCap
      : s.active && spec.kind === "ram"
        ? 54
        : s.spray
          ? sprayCap(s.chain)
          : spec.speed;
  if (s.stagger) s.v = Math.max(-8, s.v - dt * 18);
  if (s.rush) {
    // Acceleration tapers above rated speed but never reaches a speed limiter.
    const excess = Math.max(0, s.v - spec.speed);
    const thrust = s.v < spec.speed ? spec.acceleration : 4 / (1 + excess / 9);
    const extra = flying
      ? spec.flight.thrust + (s.boost ? (dragon ? 13 : 10) : 0)
      : s.boost
        ? 10
        : s.spray || (s.active && spec.kind === "ram")
          ? 5
          : 0;
    s.v += dt * (thrust + extra / (1 + excess / 24));
  } else if (i.brake) s.v = Math.max(-8, s.v - dt * 31);
  else if (!i.gas) s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - dt * 9);
  else if (s.v > cap) s.v = Math.max(cap, s.v - 14 * dt);
  else
    s.v = Math.min(
      cap,
      s.v +
        dt *
          (flying || s.boost || s.spray
            ? dragon
              ? 48.1
              : 37
            : spec.acceleration),
    );
  const a = heading(s.d - 2),
    b = heading(s.d + 4);
  const bend = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 6;
  // Roadster downforce limits outward slip as turbo speeds rise.
  const bendSpeed = spec.flight && s.v > 68 ? 68 + (s.v - 68) * 0.2 : s.v;
  const push =
    clamp((bend * bendSpeed * 0.4) / spec.grip, 0.69) *
    (phased ? 0 : flying ? 0.23 : s.active && spec.kind === "frost" ? 0.48 : 1);
  // Short re-entries need less lateral travel. Let a committed drift
  // compensate for some outward push only when steering into the bend.
  const steering = drift
    ? s.linked
      ? 0.19
      : 0.25 + Math.max(0, push * i.turn) * 0.55
    : (s.rush || spec.flight) && push * i.turn > 0
      ? 0.235 + 0.65 * Math.max(0, Math.abs(push) - 0.18)
      : 0.235;
  let target = s.cutLock ? 0 : clamp(steering * i.turn - push, 0.77);
  // Follow the road in track coordinates. Releasing steering recenters the dragon.
  if (phased && !i.turn) target = clamp(-s.lane * 0.065, 0.19);
  // Keep short mobile taps controllable as straight-line speed climbs.
  if (spec.flight && s.v > 55 && !drift) target *= 55 / s.v;
  // Vector the thrusters toward the road before touchdown.
  if (clear && Math.abs(s.lane) > 5) {
    const side = Math.sign(s.lane);
    target = side * Math.min(side * target, (7 - Math.abs(s.lane)) * 0.17);
  }
  // Ease outward yaw near a barrier only while linking jets.
  if ((s.shots || s.spray || s.linked) && s.lane * target > 0)
    target *= 1 - 0.75 * Math.min(1, Math.max(0, (Math.abs(s.lane) - 4) / 3));
  const response = spec.flight ? Math.min(18, Math.max(9, s.v / 7)) : 9;
  s.yaw +=
    (target - s.yaw) *
    (1 - Math.exp(-dt * (s.cutLock ? 24 : drift ? 6.5 : response)));
  const slip = drift ? i.turn * (s.linked ? 0.32 : 0.5) : 0;
  s.slip += (slip - s.slip) * (1 - Math.exp(-dt * (s.cutLock ? 25 : 8)));
  s.lane += (s.v * Math.sin(s.yaw) + s.kick) * dt;

  const delta = cut ? (s.d % L) - cut.d : Infinity;
  // The inside of the first bend is shorter. Stay beyond the marked divider.
  s.shortcut =
    !!cut && Math.abs(delta) < 42 && s.lane * cut.dir >= 5 && !s.contact;
  const arc = s.shortcut ? Math.max(0.68, 1 - Math.max(0, bend * s.lane)) : 1;
  const advance = (s.v * Math.cos(s.yaw) * dt) / arc;
  if (
    !clear &&
    cut &&
    delta < -27 &&
    delta + advance >= -27 &&
    Math.abs(s.lane * cut.dir - 3.6) < 1.45
  ) {
    s.v *= 0.52;
    s.spray = s.boost = s.clean = 0;
    breakChain(s);
    s.lane = cut.dir * 1.95;
    s.yaw = 0;
  }
  s.d = Math.max(-18, s.d + advance);
  if (clear) s.lane = clamp(s.lane, 9);
  if (!clear && Math.abs(s.lane) >= 9) {
    const side = Math.sign(s.lane);
    s.lane = side * 9;
    // Resolve velocity in the local rail frame. Per-unit-mass normal impulse
    // removes inward speed and restitution adds rebound. Coulomb friction
    // cannot reverse the tangential velocity or slow parallel motion.
    const normal = side * (s.v * Math.sin(s.yaw) + s.kick);
    if (normal > 1e-6) {
      const guard = s.active && spec.kind === "guard";
      const restitution = normal > 2 ? 0.38 : 0;
      const impulse = normal * (1 + restitution);
      const tangent = s.v * Math.cos(s.yaw);
      const loss =
        Math.abs(s.v) -
        Math.max(0, Math.abs(tangent) - (guard ? 0.14 : 0.78) * impulse);
      if (s.contact !== side && normal > 0.4) {
        jolt(s, side, loss, normal / 9);
        notifyHit(s, guard ? "护盾缓冲" : side > 0 ? "右侧护栏" : "左侧护栏");
      } else s.v = Math.sign(s.v) * Math.max(0, Math.abs(s.v) - loss);
      s.yaw = 0;
      s.kick = -side * normal * restitution;
      if (spec.kind === "ram" || spec.kind === "dash") s.active = 0;
      breakChain(s);
      s.boost = s.spray = s.window = s.clean = 0;
      s.contact = side;
    } else s.contact = 0;
  } else if (clear || Math.abs(s.lane) < 8.8) s.contact = 0;
  s.kick *= 0.91;
  if (Math.abs(s.kick) < 0.04) s.kick = 0;
}
