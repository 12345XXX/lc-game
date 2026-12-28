import { test } from "node:test";
import assert from "node:assert/strict";
import { carIndex, fleet } from "./garage.ts";
import { create, blank, step, corners } from "./race.ts";

test("车号仅接受车库内整数，非法输入回退柴犬", () => {
  assert(fleet.length >= 6);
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
