import { test } from "node:test";
import assert from "node:assert/strict";
import { carIndex, fleet } from "./garage.ts";
import { create, blank, step, corners } from "./race.ts";

test("车号仅接受车库内整数，非法输入回退柴犬", () => {
  assert(fleet.length >= 8);
  for (const value of [
    null,
    "1",
    true,
    1.5,
    -1,
    Infinity,
    NaN,
    {},
    fleet.length,
  ])
    assert.equal(carIndex(value), 0);
  for (let i = 0; i < fleet.length; i++) assert.equal(create(0, i).car, i);
});

test("车库四维属性实际影响车辆运动和氮气，复位不换车", () => {
  const gas = { ...blank(), gas: true };
  const observations = fleet.map((spec, car) => {
    const s = create(0, car);
    for (let i = 0; i < 60; i++) step(s, gas);
    assert(Math.abs(spec.acceleration - s.v) < 1e-8);
    for (let i = 0; i < 140; i++) step(s, gas);
    assert.equal(s.v, spec.speed);
    s.d = corners[0].d - 10;
    s.v = 28;
    step(s, blank());
    const yaw = s.yaw;
    step(s, { ...blank(), drift: true, turn: 1 });
    const obs = { yaw, charge: s.charge };
    step(s, { ...blank(), reset: true });
    assert.equal(s.car, car);
    return obs;
  });
  for (const [i, a] of fleet.entries())
    for (const [j, b] of fleet.entries()) {
      if (a.grip > b.grip)
        assert(Math.abs(observations[i].yaw) < Math.abs(observations[j].yaw));
      if (a.charge > b.charge)
        assert(observations[i].charge > observations[j].charge);
    }
});

import { dragonGate } from "./dragon-access.ts";
test("金龙四项属性和飞行参数均高于 Roadster 30%", () => {
  const road = fleet[6],
    dragon = fleet[7];
  for (const key of ["speed", "acceleration", "grip", "charge"])
    assert(Math.abs(dragon[key] - road[key] * 1.3) < 1e-9);
  for (const key of Object.keys(road.flight))
    assert(Math.abs(dragon.flight[key] - road.flight[key] * 1.3) < 1e-9);
});
test("金龙四位口令保留前导零，未配置拒绝，普通车不受限", () => {
  for (const pin of [undefined, "123", "abcd", "01234"]) {
    assert.match(dragonGate(pin)(7, pin, "test"), /未配置/);
  }
  const gate = dragonGate("0009");
  for (const bad of [9, "9", null, "０００９", undefined])
    assert.match(gate(7, bad, "test", 0), /错误/);
  assert.match(gate(7, "0009", "test", 59999), /过多/);
  assert.equal(gate(6, undefined, "test", 59999), "");
  assert.equal(gate(7, "0009", "other", 59999), "");
  assert.equal(gate(7, "0009", "test", 60000), "");
});
