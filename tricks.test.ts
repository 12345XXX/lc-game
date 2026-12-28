import { test } from "node:test";
import assert from "node:assert/strict";
import { blank, create, step, type State } from "./race.ts";

function drive(s: State, frames: number, gas = false, turn = 0, drift = false) {
  for (let i = 0; i < frames; i++) step(s, { ...blank(), gas, turn, drift });
}
function exit(dir = 1) {
  const s = { ...create(), d: dir === 1 ? 330 : 1509, v: 38, lane: -dir * 2 };
  drive(s, 75, true, dir, true);
  drive(s, 4, true, -dir);
  assert.equal(s.shots, 1);
  return s;
}
for (const dir of [1, -1]) {
  const side = dir === 1 ? "右" : "左";
  test(side + "弯：同向短漂接两次油门，只能喷两次", () => {
    const s = exit(dir);
    drive(s, 8, false, dir, true);
    drive(s, 3, false, -dir);
    assert.equal(s.shots, 2);
    drive(s, 5, true, -dir);
    assert.equal(s.chain, 1);
    assert.equal(s.shots, 1);
    drive(s, 4);
    const v = s.v;
    drive(s, 1, true);
    assert.equal(s.chain, 2);
    assert(s.v > v);
    drive(s, 2);
    drive(s, 2, true);
    assert.equal(s.chain, 2);
    assert.equal(s.shots, 0);
  });
  test(side + "弯：连喷需要重复短漂和油门边沿", () => {
    const s = exit(dir);
    for (let j = 0; j < 2; j++) {
      drive(s, 8, false, dir, true);
      drive(s, 5, true, -dir);
      assert.equal(s.chain, j + 1);
      assert.equal(s.shots, 1);
    }
    drive(s, 3);
    drive(s, 1, true);
    assert.equal(s.chain, 3);
    assert.equal(s.shots, 0);
    drive(s, 52, true);
    assert.equal(s.chain, 0);
  });
  test(side + "弯：断位加快车尾回正，保留小喷", () => {
    const cut = exit(dir);
    const normal = { ...cut };
    drive(cut, 6, true, -dir, true);
    drive(normal, 6, true, -dir);
    assert(cut.cutTime > 0);
    assert(Math.abs(cut.slip) < Math.abs(normal.slip));
    assert(Math.abs(cut.yaw) < Math.abs(normal.yaw));
    assert.equal(cut.shots, 1);
    drive(cut, 3);
    drive(cut, 2, true);
    assert.equal(cut.chain, 1);
  });
}
test("保持油门二漂或只按方向键不能额外蓄喷", () => {
  const s = exit();
  drive(s, 8, true, 1, true);
  drive(s, 4, true, -1);
  assert.equal(s.shots, 1);
  assert(!s.cutTime);
  drive(s, 2);
  drive(s, 1, true);
  assert.equal(s.shots, 0);
  drive(s, 10, false, 1);
  drive(s, 1, true);
  assert.equal(s.chain, 1);
});
test("刹车、复位、擦墙均打断蓄喷", () => {
  for (const action of ["brake", "reset", "wall"]) {
    const s = exit();
    if (action === "wall") {
      s.lane = 9;
      s.yaw = 0.22;
    }
    step(s, {
      ...blank(),
      brake: action === "brake",
      reset: action === "reset",
    });
    assert.equal(s.shots, 0);
    assert.equal(s.cutWindow, 0);
    assert.equal(s.chain, 0);
  }
});
test("短漂过短、错过反打窗口与长按 Shift 不误触发", () => {
  const s = exit();
  drive(s, 2, false, 1, true);
  drive(s, 1);
  assert.equal(s.shots, 1);
  drive(s, 24, true);
  drive(s, 4, true, -1, true);
  assert.equal(s.cutTime, 0);
  const hold = { ...create(), v: 38 };
  drive(hold, 18, true, 1, true);
  drive(hold, 9, true, -1, true);
  assert.equal(hold.cutTime, 0);
});

import { InputBuffer } from "./controls.ts";
test("两次采样间的松油回踩能触发小喷，同时按方向和 Shift 不增加一帧延迟", () => {
  const buffer = new InputBuffer();
  const s = exit();
  const gas = { ...blank(), gas: true };
  buffer.reset(gas);
  buffer.change(blank());
  buffer.change(gas);
  step(s, buffer.next());
  assert(!s.spray);
  step(s, buffer.next());
  assert(s.spray > 0);
  buffer.change({ ...gas, turn: -1 });
  buffer.change({ ...gas, turn: -1, drift: true });
  assert.deepEqual(buffer.next(), { ...gas, turn: -1, drift: true });
});
