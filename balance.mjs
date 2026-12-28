import { fleet } from "./garage.ts";
import { create, blank, step, finish, L, corners } from "./race.ts";
export function run(car, mode) {
  const s = create(0, car);
  let tick = 0,
    walls = 0,
    boosts = 0,
    prev = false;
  const laps = [];
  const turns = [0, 1, 2].flatMap((l) =>
    corners.slice(0, 12).map((c) => ({ ...c, d: c.d + L * l })),
  );
  while (s.d < finish && tick < 30000) {
    const i = { ...blank(), gas: true };
    if (mode !== "idle") {
      const next = turns[0];
      const delta = next ? next.d - s.d : Infinity;
      if (delta <= 32 && delta >= -21) {
        i.turn = next.dir;
        i.drift = mode === "drift";
      } else {
        i.turn =
          Math.abs(s.lane + s.yaw * 5) > 1.65
            ? -Math.sign(s.lane + s.yaw * 5)
            : 0;
        if (delta < -21) turns.shift();
        if (s.shots && s.gasHeld) i.gas = false;
        if (delta > 188 && s.tanks && !s.boost) {
          i.boost = true;
          boosts++;
        }
      }
    }
    step(s, i);
    tick++;
    if (s.contact && !prev) walls++;
    prev = !!s.contact;
    if (s.d >= (laps.length + 1) * L) laps.push(tick);
  }
  return { time: +(tick / 60).toFixed(2), walls, boosts };
}
for (const mode of ["idle", "steer", "drift"])
  console.table(
    fleet.map((v, id) => ({ mode, car: v.name, ...run(id, mode) })),
  );
