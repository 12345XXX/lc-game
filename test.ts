import test from "node:test";
import assert from "node:assert/strict";
import { create, step, point, L, finish, blank, corners } from "./race.ts";
test("赛道闭环，经过冠捷、太阳宫南街和西坝河东路", () => {
  assert(L > 2390 && L < 2410);
  for (const [d, x, z] of [
    [0, -551, 715],
    [60, -514, 668],
    [500, -212, 519],
    [1050, 125, 933],
    [2200, -494, 833],
    [L, -551, 715],
  ]) {
    const p = point(d);
    assert(Math.hypot(p.x - x, p.z - z) < 2);
  }
});
test("漂移集气满一瓶，继续累积，最多两瓶，按 Ctrl 逐次消耗", () => {
  const s = { ...create(), d: 330, v: 38 };
  const gas = { ...blank(), gas: true };
  for (let n = 0; n < 100; n++) step(s, { ...gas, turn: 1, drift: true });
  assert.equal(s.tanks, 1);
  assert(s.charge > 0);
  for (let n = 0; n < 170; n++)
    step(s, { ...gas, turn: n % 20 < 10 ? 1 : -1, drift: true });
  assert.equal(s.tanks, 2);
  for (let n = 0; n < 180; n++) step(s, { ...gas, boost: true });
  assert.equal(s.tanks, 1);
  assert.equal(s.boost, 0);
  step(s, gas);
  step(s, { ...gas, boost: true });
  assert.equal(s.tanks, 0);
  assert(s.boost > 2);
});
test("错过出弯窗口或不松油门不会自动喷射", () => {
  const s = { ...create(), d: 330, v: 38 };
  for (let n = 0; n < 50; n++)
    step(s, { ...blank(), gas: true, turn: 1, drift: true });
  for (let n = 0; n < 50; n++) step(s, { ...blank(), gas: true });
  assert(!s.spray && !s.window);
  step(s, blank());
  step(s, { ...blank(), gas: true, boost: true });
  assert(!s.spray && !s.boost);
});
test("八个发车位都能完赛，车辆不穿越护栏，完赛状态冻结", () => {
  for (let j = 0; j < 8; j++) {
    const s = create(j);
    for (let n = 0; n < 24000 && s.d < finish; n++) {
      step(s, { ...blank(), gas: true });
      assert(Math.abs(s.lane) <= 9);
    }
    assert(s.d >= finish);
    const old = { ...s };
    step(s, blank());
    assert.deepEqual(s, old);
  }
});
test("两侧赛道边缘连续，穿过末弯和起点不会掉头或跳位", () => {
  for (const lane of [-9, 9]) {
    let prev = point(0, lane);
    for (let d = 0.1; d < L + 0.1; d += 0.1) {
      const next = point(d, lane);
      assert(
        Math.hypot(next.x - prev.x, next.z - prev.z) < 0.2,
        "位置突变 " + d,
      );
      assert(Math.cos(next.angle - prev.angle) > 0.999, "方向突变 " + d);
      prev = next;
    }
  }
});
test("高速入弯持续漂移 1.5 秒仍能留在路内", () => {
  for (const d of [330, 1071]) {
    const s = { ...create(), d, v: 38 };
    for (let n = 0; n < 90; n++) {
      step(s, { ...blank(), gas: true, turn: 1, drift: true });
      assert.equal(s.contact, 0);
    }
    assert(s.v > 37 && s.charge > 45);
  }
});
test("反打短暂回中不打断漂移，松键触发小喷并平滑回正", () => {
  const s = { ...create(), d: 330, v: 38 };
  const i = { ...blank(), gas: true, turn: 1, drift: true };
  for (let n = 0; n < 40; n++) step(s, i);
  for (let n = 0; n < 5; n++) step(s, { ...i, turn: 0 });
  assert(s.slide > 0.7 && !s.spray);
  step(s, { ...i, turn: -1 });
  const before = s.slip;
  step(s, { ...blank(), gas: true });
  assert(s.window > 0 && !s.spray && Math.abs(s.slip - before) < 0.08);
  step(s, blank());
  step(s, { ...blank(), gas: true });
  assert(s.spray > 0 && !s.window);
});
test("贴墙会限速并中断集气，反向转向能脱离", () => {
  const s = { ...create(), v: 38 };
  const i = { ...blank(), gas: true, turn: 1, drift: true };
  for (let n = 0; n < 120 && !s.contact; n++) step(s, i);
  assert.equal(s.contact, 1);
  for (let n = 0; n < 65; n++) step(s, i);
  assert(s.v >= 13 && s.v < 18);
  const stored = s.charge;
  for (let n = 0; n < 30; n++) step(s, i);
  assert.equal(stored, s.charge);
  for (let n = 0; n < 18; n++) step(s, { ...i, turn: -1 });
  assert.equal(s.contact, 0);
  assert(s.lane < 8.5);
});

test("首圈主动过弯明显快于一直按油门，新增路段双向切换", () => {
  function lap(steer: boolean) {
    const s = create();
    for (let n = 0; n < 10000; n++) {
      const next = corners.find((v) => v.d > s.d - 26);
      const drift = steer && !!next && Math.abs(next.d - s.d) < 29;
      const turn = drift
        ? next.dir
        : steer && Math.abs(s.lane) > 2
          ? -Math.sign(s.lane)
          : 0;
      step(s, { ...blank(), gas: true, turn, drift });
      if (s.d >= L) return n / 60;
    }
    throw Error("未完赛");
  }
  const active = lap(true),
    auto = lap(false);
  console.log({ active, auto });
  assert(active < auto * 0.8);
  assert(corners.filter((v) => v.dir < 0).length >= 4);
});
test("倒车与复位不增加赛程或补气", () => {
  const s = { ...create(), d: 120, lane: 6, tanks: 1 };
  for (let n = 0; n < 60; n++) step(s, { ...blank(), brake: true });
  assert(s.d < 120);
  const pos = s.d;
  step(s, { ...blank(), reset: true });
  assert.equal(s.d, pos);
  assert.equal(s.v, 0);
  assert.equal(s.lane, 0);
  assert.equal(s.tanks, 1);
});

test("狂飙强制给油、禁止刹车，超过常规极速和氮气上限仍能提速", () => {
  for (const car of [0, 2, 6]) {
    const s = create(0, car, 0, true);
    const brake = { ...blank(), brake: true };
    for (let n = 0; n < 240; n++) step(s, brake);
    assert(s.gasHeld && s.v > 40);
    s.v = 85;
    s.d = 15;
    step(s, { ...brake, skill: true });
    assert(s.v > 85);
    const prev = s.v;
    step(s, blank());
    assert(s.v > prev);
    step(s, { ...brake, reset: true });
    assert.equal(s.v, 0);
    for (let n = 0; n < 60; n++) step(s, brake);
    assert(s.rush && s.v > 0);
  }
  const classic = create();
  step(classic, { ...blank(), brake: true });
  assert(classic.v < 0);
});
test("狂飙漂移出弯自动小喷，氮气能继续提速，撞墙仍掉速", () => {
  const s = { ...create(0, 0, 0, true), v: 70 };
  for (let n = 0; n < 16; n++) step(s, { ...blank(), turn: 1, drift: true });
  const v = s.v;
  step(s, blank());
  assert(s.v > v + 3 && s.spray > 0 && !s.shots);
  s.tanks = 1;
  step(s, { ...blank(), boost: true });
  assert(s.boost > 0 && !s.tanks);
  s.lane = 9;
  s.yaw = 0.44;
  const fast = s.v;
  step(s, blank());
  assert(s.v < fast && s.contact);
});
