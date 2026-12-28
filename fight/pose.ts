import { stats, type Player } from "./game.ts";
const unit = (x: number) => Math.max(0, Math.min(1, x));
function ease(x: number) {
  const u = unit(x);
  return u * u * (3 - 2 * u);
}
// Separate the anticipation, strike and recovery. Only the simulation decides contacts.
const volleys = [
  [16],
  [10, 15, 20, 25, 30, 38],
  [8, 22, 36],
  [12],
  [7, 12, 30, 35],
  [10, 24, 38],
  [6, 24],
  [9],
  [7],
];
export function pose(p: Player, tick: number) {
  const { move: m, t, id } = p,
    [s, n] = stats(m);
  const beats =
    m === 16
      ? volleys[id]
      : m === 13 && id === 1
        ? [7, 13, 19]
        : m === 14 && id === 4
          ? [14]
          : [s];
  const attacking = m >= 0 && m < 18;
  const heavy = m >= 12 || m % 4 >= 2;
  const kick =
    m >= 0 &&
    ((m < 12 && m % 2 === 1) ||
      (m === 12 && (id === 2 || id === 4)) ||
      (m === 14 && (id === 1 || id === 4)) ||
      (m === 16 && id === 4));
  let ext = 0,
    wind = 0,
    arc = 0;
  if (attacking)
    for (const hit of beats) {
      const h = t - hit,
        span = beats.length > 1 ? 2 : Math.min(n - 1, 5);
      ext = Math.max(
        ext,
        ease(1 + h / (heavy ? 4 : 2.5)) *
          (1 - ease((h - span) / (beats.length > 1 ? 4 : heavy ? 11 : 6))),
      );
      wind = Math.max(
        wind,
        ease(1 + h / (heavy ? 10 : 4)) * (1 - ease((h + 4) / 4)),
      );
      arc = Math.max(arc, ease((h + 2) / 2) * (1 - ease(h / 6)));
    }
  const hurt = p.stun && !p.guard ? ease(p.stun / 16) : 0;
  const gait = p.walk && !p.y ? Math.sin(0.29 * tick) * p.walk * p.dir : 0;
  const crouch = p.low || (m === 14 && id === 1);
  const breath = Math.sin(tick * 0.068 + id);
  const landing = 18 * ease(p.land / 4);
  const lean =
    (p.guard
      ? -13
      : p.walk
        ? p.walk * p.dir > 0
          ? 14
          : -9
        : Math.sin(0.052 * tick + id) * 4) -
    hurt * (p.flash > 0 ? 34 : 18) -
    wind * 21 +
    (p.dash ? 15 : 0);
  const hip =
    -102 +
    (crouch ? 49 : landing) +
    breath * 3 +
    wind * 10 +
    Math.abs(gait) * 8 +
    (p.y ? 7 : 0);
  const bx = lean + ext * (kick ? -23 : m === 15 ? 7 : heavy ? 29 : 19);
  const by = hip - 63 + (crouch ? 19 : 0) + hurt * 11 + (kick ? ext * 7 : 0);
  const fallen = p.down ? ease((35 - p.down) / 11) * ease(p.down / 10) : 0;
  return {
    bx,
    by,
    hip,
    lean,
    arc,
    wind,
    ext,
    kick,
    hurt,
    run: gait,
    fallen,
    heavy,
  };
}
