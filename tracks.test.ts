import { test } from "node:test";
import assert from "node:assert/strict";
import { tracks, trackIndex } from "./tracks.ts";
import { fleet } from "./garage.ts";
import { create, step, blank } from "./race.ts";
test("七条赛道均独立封闭，缩略图不越界，非法编号回到太阳宫", () => {
  assert(tracks.length >= 7);
  assert.equal(new Set(tracks.map((t) => t.name)).size, tracks.length);
  for (const v of [-1, 7, 1.5, null, "2"]) assert.equal(trackIndex(v), 0);
  for (const t of tracks) {
    const a = t.point(0),
      b = t.point(t.L);
    assert(Math.hypot(a.x - b.x, a.z - b.z, a.angle - b.angle) < 1e-8);
    assert(t.corners.every((c, i) => !i || c.d > t.corners[i - 1].d));
    for (let d = 0; d < t.L; d += 4) {
      const [x, y] = t.dot(d);
      assert(x > 6 && x < 200 && y > 6 && y < 154);
      const p = t.point(d),
        q = t.point(d, 9);
      assert(Math.abs(Math.hypot(p.x - q.x, p.z - q.z) - 9) < 1e-6);
    }
  }
});
test("七车七图三圈均可完赛且过线冻结，每图撞墙和复位保留进度", () => {
  for (const t of tracks) {
    for (let car = 0; car < fleet.length; car++) {
      const s = create(0, car, t.id);
      const input = { ...blank(), gas: true };
      for (let i = 0; i < 28000 && s.d < t.finish; i++) step(s, input);
      assert(s.d >= t.finish, t.name);
      const d = s.d;
      step(s, input);
      assert.equal(s.d, d);
    }
    const s = {
      ...create(0, 0, t.id),
      d: t.L + 25,
      lane: 8.999,
      v: 30,
      yaw: 0.25,
    };
    step(s, { ...blank(), gas: true, turn: 1 });
    assert.equal(s.contact, 1);
    const d = s.d;
    step(s, { ...blank(), reset: true });
    assert.equal(s.lane, 0);
    assert.equal(s.d, d);
    assert.equal(s.track, t.id);
  }
});
test("各新赛道内线实际缩短路程，入口锥桶只惩罚错误走线", () => {
  for (const t of tracks.slice(1)) {
    assert.equal(t.cut.dir, 1);
    for (const lap of [0, 1, 2]) {
      function drive(lane: number, offset: number) {
        const s = {
          ...create(0, 0, t.id),
          d: t.L * lap + t.cut.d + offset,
          v: 32,
          lane,
        };
        step(s, { ...blank(), gas: true });
        return s;
      }
      const inside = drive(6, 0),
        middle = drive(0, 0);
      assert(inside.shortcut && inside.d > middle.d);
      assert(!middle.shortcut);
      assert(drive(3.6, -27.1).v < 18);
      assert(drive(6, -27.1).v > 32);
    }
  }
});
test("太阳宫第五弯以 152.5 km/h 反打接两次短漂，不擦左墙丢失三连喷", () => {
  const s = {
    ...create(),
    d: 1451.448,
    lane: -4.666,
    v: 42.367,
    yaw: -0.09117,
    slip: 0.3829,
    gasHeld: true,
    tanks: 2,
    window: 0.6633,
    direction: 1,
    lastDirection: 1,
    shots: 1,
    cutWindow: 0.3233,
  };
  function press(ticks: number, gas: boolean, turn: number, drift = false) {
    for (let n = 0; n < ticks; n++) {
      step(s, { ...blank(), gas, turn, drift });
      assert.equal(s.contact, 0);
    }
  }
  press(5, true, -1);
  press(9, false, 1, true);
  press(7, true, -1);
  press(9, false, 1, true);
  press(6, true, -1);
  press(6, false, 0);
  press(7, true, 0);
  assert.equal(s.chain, 3);
});
