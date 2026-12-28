import { Box3, Ray, Vector3 } from "three";
export type Point = { x: number; z: number };
export const covers = [
  [-20, -7, 3, 6],
  [-21, 8, 7, 2],
  [-10, 4, 3, 5],
  [-7, -10, 6, 2],
  [0, 0, 5, 2],
  [7, 10, 6, 2],
  [10, -4, 3, 5],
  [21, -8, 7, 2],
  [20, 7, 3, 6],
].map(
  ([x, z, w, d]) =>
    new Box3(
      new Vector3(x - w / 2, 0, z - d / 2),
      new Vector3(x + w / 2, 2.45, z + d / 2),
    ),
);
const walls = covers.map((b) => b.clone().expandByScalar(0.62));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const at = (p: Point) => new Vector3(p.x, 1.55, p.z);
export function free(p: Point) {
  return (
    Math.abs(p.x) <= 28.35 &&
    Math.abs(p.z) <= 16.35 &&
    !walls.some(
      (b) =>
        p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z,
    )
  );
}
function travel(a: Point, b: Point, boxes: Box3[]) {
  const start = at(a),
    dir = at(b).sub(start),
    len = dir.length(),
    ray = new Ray(start, dir.normalize()),
    hit = new Vector3();
  return !boxes.some(
    (box) => ray.intersectBox(box, hit) && hit.distanceTo(start) < len,
  );
}
export const visible = (a: Point, b: Point) => travel(a, b, covers);
const nodes = walls.flatMap((b) =>
  [b.min.x - 0.12, b.max.x + 0.12].flatMap((x) =>
    [b.min.z - 0.12, b.max.z + 0.12].map((z) => ({ x, z })),
  ),
);
const costs = nodes.map((a) =>
  nodes.map((b) => (travel(a, b, walls) ? distance(a, b) : Infinity)),
);
for (let k = 0; k < nodes.length; k++)
  for (const row of costs)
    for (let j = 0; j < nodes.length; j++)
      row[j] = Math.min(row[j], row[k] + costs[k][j]);
export function waypoint(a: Point, b: Point) {
  if (travel(a, b, walls)) return b;
  let best = Infinity,
    next = b;
  const ends = nodes.map((n) =>
    travel(n, b, walls) ? distance(n, b) : Infinity,
  );
  nodes.forEach((n, i) => {
    const d = distance(a, n);
    if (d < 0.04 || !travel(a, n, walls)) return;
    ends.forEach((e, j) => {
      const total = d + costs[i][j] + e;
      if (total < best) {
        best = total;
        next = n;
      }
    });
  });
  return next;
}
export function move(p: Point, x: number, z: number) {
  if (free({ x: p.x + x, z: p.z })) p.x += x;
  if (free({ x: p.x, z: p.z + z })) p.z += z;
}
const pads = [
  [-13, -13],
  [-13, 10],
  [15, 12],
  [24, -13],
  [-25, 0],
  [5, -14],
  [-3, 14],
  [26, 2],
].map(([x, z]) => ({ x, z }));
export const duration = 45;
export class Match {
  player = { ...pads[0] };
  yaw = Math.PI;
  pitch = 0;
  time = duration;
  hp = 100;
  shield = 2;
  ammo = 16;
  reload = 0;
  cool = 0;
  score = 0;
  lost = 0;
  shots = 0;
  hits = 0;
  bots = pads.slice(1, 5).map((p, i) => ({
    ...p,
    hp: 3,
    wait: 0,
    fire: 1 + i * 0.2,
    goal: i + 4,
    target: { ...p },
    think: 0,
    flash: 0,
    seen: false,
  }));
  level: number;
  effect: (type: string, from: Vector3, to: Vector3) => void = () => {};
  constructor(level = 1) {
    this.level = level;
  }
  load() {
    if (this.ammo < 16 && !this.reload) this.reload = 1.15;
  }
  shoot() {
    if (this.cool || this.reload || !this.ammo) return;
    this.cool = 0.14;
    this.ammo--;
    this.shots++;
    const origin = at(this.player),
      ray = new Ray(
        origin,
        new Vector3(
          -Math.sin(this.yaw) * Math.cos(this.pitch),
          Math.sin(this.pitch),
          -Math.cos(this.yaw) * Math.cos(this.pitch),
        ),
      );
    let end = ray.at(70, new Vector3()),
      victim: (typeof this.bots)[number] | undefined;
    for (const box of covers) {
      const hit = ray.intersectBox(box, new Vector3());
      if (hit && hit.distanceTo(origin) < end.distanceTo(origin)) end = hit;
    }
    for (const bot of this.bots) {
      if (bot.wait) continue;
      const hit = ray.intersectBox(
        new Box3().setFromCenterAndSize(at(bot), new Vector3(1.14, 1.48, 1.14)),
        new Vector3(),
      );
      if (hit && hit.distanceTo(origin) < end.distanceTo(origin)) {
        end = hit;
        victim = bot;
      }
    }
    if (victim) {
      this.hits++;
      victim.flash = 0.12;
      if (!--victim.hp) {
        victim.wait = 2.4;
        this.score++;
      }
    }
    this.effect(!victim ? "shot" : victim.wait ? "tag" : "hit", origin, end);
    if (!this.ammo) this.load();
  }
  tick(keys: Set<string>, fire: boolean) {
    if (!this.time) return;
    const dt = 1 / 60,
      dec = (v: number) => Math.max(0, v - dt);
    this.time = dec(this.time);
    this.shield = dec(this.shield);
    this.cool = dec(this.cool);
    if (this.reload && !(this.reload = dec(this.reload))) this.ammo = 16;
    const axis = (a: string, b: string) => +keys.has(a) - +keys.has(b);
    this.yaw += axis("ArrowLeft", "ArrowRight") * 0.042;
    this.pitch = Math.max(
      -1.35,
      Math.min(1.35, this.pitch + axis("ArrowUp", "ArrowDown") * 0.028),
    );
    const f = axis("KeyW", "KeyS"),
      r = axis("KeyD", "KeyA"),
      speed = (dt * 7) / Math.max(1, Math.hypot(f, r)),
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    const before = { ...this.player };
    move(this.player, (r * c - f * s) * speed, (-f * c - r * s) * speed);
    if (
      this.bots.some(
        (b) =>
          !b.wait &&
          distance(b, this.player) < 1.15 &&
          distance(b, this.player) < distance(b, before),
      )
    )
      this.player = before;
    if (fire) this.shoot();
    for (const [i, b] of this.bots.entries()) {
      b.flash = dec(b.flash);
      if (b.wait) {
        if (!(b.wait = dec(b.wait))) {
          const others = this.bots.filter((o) => o !== b && !o.wait);
          const rank = (p: Point) =>
            Math.min(
              distance(p, this.player),
              ...others.map((o) => distance(p, o)),
            );
          Object.assign(b, [...pads].sort((a, b) => rank(b) - rank(a))[0], {
            hp: 3,
            fire: 1,
            think: 0,
          });
        }
        continue;
      }
      const d = distance(b, this.player);
      b.seen = d < 32 && visible(b, this.player);
      b.fire = dec(b.fire);
      if (b.seen && !b.fire && !this.shield) {
        b.fire = [2.1, 1.55, 1.08][this.level];
        this.hp -= [6, 10, 14][this.level];
        this.effect("damage", at(b), at(this.player));
        if (this.hp <= 0) {
          this.lost++;
          this.hp = 100;
          const safety = (p: Point) =>
            Math.min(
              ...this.bots.filter((o) => !o.wait).map((o) => distance(p, o)),
            );
          this.player = {
            ...[...pads].sort((a, b) => safety(b) - safety(a))[0],
          };
          this.yaw = Math.atan2(this.player.x, this.player.z);
          this.pitch = 0;
          this.shield = 2.6;
          this.reload = 0;
          this.ammo = 16;
          b.seen = false;
          b.think = 0;
          continue;
        }
      }
      for (const other of this.bots) {
        if (other === b || other.wait) continue;
        const gap = distance(b, other);
        if (gap > 0 && gap < 1.65) {
          const separation = Math.min(0.05, (1.65 - gap) / 2) / gap;
          move(b, (b.x - other.x) * separation, (b.z - other.z) * separation);
        }
      }
      if (b.seen && d < 6 + i) {
        const lateral =
          Math.sin(this.time * 1.6 + i) * (0.6 + 0.48 * this.level) * dt;
        const retreat = d < 3 ? dt * 2 : 0;
        const x = (b.x - this.player.x) / Math.max(0.1, d),
          z = (b.z - this.player.z) / Math.max(0.1, d);
        move(b, x * retreat - z * lateral, z * retreat + x * lateral);
        b.think = 0;
        continue;
      }
      if (!(b.think = dec(b.think))) {
        if (distance(b, pads[b.goal]) < 0.35)
          b.goal = (b.goal + 3) % pads.length;
        const { x, z } = waypoint(b, b.seen ? this.player : pads[b.goal]);
        b.target = { x, z };
        b.think = 0.18;
      }
      const step = Math.min(
        1,
        ((2.45 + 0.5 * this.level) * dt) /
          Math.max(0.001, distance(b, b.target)),
      );
      move(b, (b.target.x - b.x) * step, (b.target.z - b.z) * step);
    }
  }
}
