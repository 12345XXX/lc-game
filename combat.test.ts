import test from "node:test";
import assert from "node:assert/strict";
import { blank, create, step, L } from "./race.ts";
import { altitude, resolveKarts } from "./combat.ts";
import { fleet } from "./garage.ts";
import { InputBuffer } from "./controls.ts";
const gas = { ...blank(), gas: true };
function car(grid: number, id = 0, d = 80, lane = 0, v = 30) {
  return { grid, s: { ...create(grid - 1, id), d, lane, v } };
}
test("同一速度下沿墙滑行、斜撞和正面大角度撞击的摩擦与回弹", () => {
  for (const sign of [-1, 1]) {
    const results = [0, 0.12, 0.55].map((angle) => {
      const s = {
        ...create(),
        d: 80,
        lane: sign * 9,
        v: 30,
        yaw: angle * sign,
      };
      step(s, gas);
      return s;
    });
    const [free, glance, crash] = results;
    assert(free.v >= 30 && glance.v < free.v && crash.v < glance.v);
    assert(sign * crash.kick < sign * glance.kick && sign * crash.kick < 0);
    assert(crash.impact > glance.impact && crash.loss > glance.loss);
  }
});
test("同场追尾传递速度，侧撞分开，已分离时不重复扣速", () => {
  const a = car(1, 0, 80, 0, 39),
    b = car(2, 0, 83, 0, 23);
  resolveKarts([a, b], L);
  assert(a.s.v < b.s.v && b.s.v > 23 && b.s.d === 83 && a.s.d < 80);
  assert(a.s.hit.includes("P2") && b.s.hit.includes("P1"));
  const c = car(1, 0, 40, 7),
    d = car(2, 0, 40, 9);
  c.s.yaw = 0.25;
  resolveKarts([c, d], L);
  assert(c.s.kick < 0 && d.s.kick > 0 && c.s.lane <= 6.8 && d.s.lane <= 9);
  const speed = c.s.v;
  resolveKarts([c, d], L);
  assert.equal(c.s.v, speed);
});
test("跨起点接触，完赛和复位车辆不阻挡", () => {
  const a = car(1, 0, L - 1, 0, 38),
    b = car(2, 0, 1);
  resolveKarts([a, b], L);
  assert(a.s.impact > 0);
  for (const finished of [true, false]) {
    const c = car(1, 0, 3 * L - 2, 0, 38),
      d = car(2, 0, finished ? 3 * L : 3 * L - 1);
    if (!finished) d.s.resetTimer = 0.3;
    resolveKarts([c, d], L);
    assert.equal(c.s.impact, 0);
  }
});
test("车型技能独立，击打有距离、方向、护盾与受击保护", () => {
  for (const [id, offset, x] of [
    [0, 4, 0],
    [2, 3.4, 0],
    [3, 0, 2.4],
    [4, 7, 0],
    [5, -10, 0],
  ]) {
    const a = car(1, id),
      b = car(2, 1, 80 + offset, x),
      far = car(3, 0, 110);
    step(a.s, { ...gas, skill: true, turn: 1 });
    step(b.s, gas);
    step(far.s, gas);
    resolveKarts([a, b, far], L);
    assert(b.s.v < 30 && b.s.immunity > 0, fleet[id].name);
    assert.equal(far.s.impact, 0);
    assert(a.s.hit.includes("P2"));
    const speed = b.s.v;
    resolveKarts([a, b, far], L);
    assert.equal(b.s.v, speed);
    if (id === 4) assert.equal(a.s.charge, 45);
    if (id === 5) assert(b.s.stagger > 0);
  }
  const a = car(1),
    b = car(2, 1, 84);
  for (const p of [a, b]) step(p.s, { ...gas, skill: true });
  resolveKarts([a, b], L);
  assert.equal(b.s.impact, 0);
  assert.equal(b.s.hit, "护盾格挡");
});
test("轻点技能不丢输入，长按、复位不能刷新冷却", () => {
  const q = new InputBuffer();
  q.change({ ...gas, skill: true });
  q.change(gas);
  const s = create();
  step(s, q.next());
  assert(s.active);
  step(s, q.next());
  const before = s.cooldown;
  step(s, { ...gas, reset: true, skill: true });
  assert.equal(s.active, 0);
  assert.equal(s.cooldown, before - 1);
  for (let n = 0; n < 600; n++) step(s, { ...gas, skill: true });
  assert.equal(s.cooldown, 0);
  assert.equal(s.active, 0);
  step(s, gas);
  step(s, { ...gas, skill: true });
  assert(s.active);
});

import { enqueue, stepGrid } from "./grid.ts";
test("服务器只接收技能按键，无法指定冷却、伤害、车型或目标", () => {
  const p = { input: blank(), ack: 0, pending: [] };
  const msg = { seq: 1, skill: true, car: 4, cooldown: 0, loss: 80, turn: 7 };
  enqueue(p, msg, true);
  enqueue(p, msg, true);
  assert.deepEqual(p.pending, [{ ...blank(), skill: true, seq: 1 }]);
});
test("八车混跑三圈时进度有限，过线冻结，分段之和等于总时间", () => {
  const drivers = Array.from({ length: 8 }, (_, i) => ({
    grid: i + 1,
    s: create(i, i),
    time: 0,
    laps: [],
    input: { ...gas },
  }));
  let hits = 0;
  for (let tick = 1; tick <= 26000 && !drivers.every((p) => p.time); tick++) {
    for (const p of drivers) p.input.skill = tick % 600 === p.grid * 19;
    stepGrid(drivers, tick, 0);
    for (const p of drivers) {
      assert(Math.abs(p.s.lane) <= 9.000001 && Number.isFinite(p.s.d));
      if (!p.time && p.s.bumpLock === 15 && p.s.hit.includes("P")) hits++;
    }
  }
  assert(hits > 0);
  for (const p of drivers) {
    assert(p.time > 0);
    assert.equal(p.laps.length, 3);
    assert.equal(
      p.laps.reduce((a, b) => a + b, 0),
      p.time,
    );
  }
});
test("Roadster 飞行 216 步，可转向，不能漂移刷气或复位刷新", () => {
  const s = car(1, 6).s;
  const input = { ...gas, skill: true, drift: true, turn: 1 };
  step(s, input);
  assert.equal(s.active, 216);
  assert.equal(altitude(s), 0);
  for (let i = 0; i < 108; i++) step(s, input);
  assert.equal(altitude(s), 4.2);
  assert(s.lane > 0 && s.lane <= 9 && s.charge === 0 && !s.slide);
  const copy = { ...s };
  step(copy, { ...gas, reset: true });
  assert.equal(altitude(copy), 0);
  assert(copy.cooldown > 0);
  for (let i = 0; i < 108; i++) step(s, gas);
  assert.equal(altitude(s), 0);
  assert.equal(s.cooldown, 264);
});
test("腾飞越过地面车与震地，同高度相撞，着陆后恢复追尾", () => {
  const a = car(1, 6, 80, 0, 46),
    b = car(2, 0, 82, 0, 30);
  a.s.active = 72;
  b.s.active = fleet[0].duration;
  resolveKarts([a, b], L);
  assert.equal(a.s.v, 46);
  assert.equal(a.s.d, 80);
  assert.equal(a.s.immunity, 0);
  const peer = car(3, 6, 82);
  peer.s.active = 72;
  resolveKarts([a, peer], L);
  assert(a.s.v < 46 && peer.s.v > 30);
  const landing = car(1, 6, 80, 0, 46);
  landing.s.active = 12;
  b.s.active = 0;
  resolveKarts([landing, b], L);
  assert(landing.s.v < 46 && b.s.v > 30);
});
test("Roadster 经典极速、腾飞提速、空中氮气和落地惯性", () => {
  const s = car(1, 6, 0, 0, 0).s;
  for (let i = 0; i < 150; i++) step(s, gas);
  assert.equal(s.v, 45);
  step(s, { ...gas, skill: true });
  assert(s.v >= 61);
  for (let i = 0; i < 30; i++) step(s, gas);
  assert.equal(s.v, 68);
  assert(altitude(s) > 1.6);
  s.tanks = 1;
  step(s, { ...gas, boost: true });
  for (let i = 0; i < 18; i++) step(s, gas);
  assert.equal(s.v, 75);
  assert.equal(s.tanks, 0);
  while (s.active > 1) step(s, gas);
  const beforeLanding = s.v;
  step(s, gas);
  assert(beforeLanding > 68 && Math.abs(beforeLanding - s.v - 14 / 60) < 1e-8);
  assert.equal(altitude(s), 0);
});

test("金龙起飞至最后一步免疫技能与碰撞，落地恢复接触", () => {
  for (const active of [300, 150, 1, 0]) {
    const a = car(1, 7, 80, 0, 52),
      b = car(2, 0, 82);
    a.s.active = active;
    b.s.active = fleet[0].duration;
    resolveKarts([a, b], L);
    if (active) {
      assert.equal(a.s.v, 52);
      assert.equal(a.s.immunity, 0);
      assert.equal(b.s.v, 30);
    } else assert(a.s.v < 52);
  }
});
test("龙腾解除受击、回中、赠氮气、满速飞行并保留复位冷却", () => {
  const s = car(1, 7, 0, 8, 49).s;
  s.stagger = 20;
  step(s, { ...gas, skill: true });
  assert.equal(s.active, 300);
  assert.equal(s.stagger, 0);
  assert.equal(s.tanks, 1);
  for (let i = 0; i < 80; i++) step(s, gas);
  assert(Math.abs(s.lane) < 0.5 && !s.contact);
  assert.equal(s.v, 88.4);
  assert.equal(altitude(s), 5.46);
  step(s, { ...gas, boost: true });
  for (let i = 0; i < 32; i++) step(s, gas);
  assert.equal(s.v, 97.5);
  assert.equal(s.tanks, 0);
  const copy = { ...s };
  step(copy, { ...gas, reset: true });
  assert.equal(copy.active, 0);
  assert(copy.cooldown > 0);
  while (s.active) step(s, gas);
  assert.equal(s.cooldown, 120);
});
