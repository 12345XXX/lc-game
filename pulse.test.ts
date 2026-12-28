import test from "node:test";
import assert from "node:assert/strict";
import { free, Match, visible, waypoint, move } from "./pulse/game.ts";
test("遮挡阻止双方命中，移动沿墙滑动", () => {
  const m = new Match();
  m.player = { x: 0, z: -4 };
  m.bots.length = 1;
  const b = m.bots[0];
  Object.assign(b, { x: 0, z: 4, fire: 0 });
  m.shield = 0;
  assert(!visible(m.player, b));
  m.tick(new Set(), true);
  assert.equal(m.hp, 100);
  assert.equal(b.hp, 3);
  for (let i = 0; i < 50; i++) move(m.player, 0.02, 0.1);
  assert(m.player.z < -1.6 && m.player.x > 0.9);
});
test("绕行多组掩体", () => {
  for (const z of [-8, 0, 8]) {
    const p = { x: -27, z },
      goal = { x: 27, z };
    for (let i = 0; i < 1600; i++) {
      const t = waypoint(p, goal),
        k = Math.min(1, 0.05 / Math.hypot(t.x - p.x, t.z - p.z));
      move(p, (t.x - p.x) * k, (t.z - p.z) * k);
      assert(free(p));
    }
    assert.deepEqual(p, goal);
  }
});
test("护盾、标记、换弹、计时结束", () => {
  const m = new Match();
  m.bots.length = 1;
  m.bots[0].fire = 0;
  for (let i = 0; i < 100; i++) m.tick(new Set(), true);
  assert.equal(m.hp, 100);
  assert.equal(m.score, 1);
  m.load();
  for (let i = 0; i < 75; i++) m.tick(new Set(), false);
  assert.equal(m.ammo, 16);
  while (m.time) m.tick(new Set(), false);
  const before = JSON.stringify(m);
  m.tick(new Set(["KeyW"]), true);
  assert.equal(JSON.stringify(m), before);
});

test("三档巡逻持续整局，玩家贴墙移动不穿模", () => {
  for (let level = 0; level < 3; level++) {
    const m = new Match(level);
    let prev = m.bots.map((b) => ({ ...b }));
    for (let t = 0; t < 2701; t++) {
      m.tick(
        new Set(["KeyW", "KeyD", ...(t % 360 < 31 ? ["ArrowLeft"] : [])]),
        false,
      );
      assert(free(m.player));
      for (const b of m.bots) assert(free(b));
      if (t % 180 === 179) {
        m.bots.forEach((b, i) => {
          if (!b.seen && !prev[i].seen)
            assert(Math.hypot(b.x - prev[i].x, b.z - prev[i].z) > 0.01);
        });
        prev = m.bots.map((b) => ({ ...b }));
      }
    }
    assert.equal(m.time, 0);
    assert(m.lost > 0);
  }
});
test("射线选择最近机器人，俯仰可脱靶，空仓自动装填", () => {
  const m = new Match();
  m.bots.length = 2;
  Object.assign(m.bots[1], { x: -13, z: 0 });
  m.shoot();
  assert.deepEqual(
    m.bots.map((b) => b.hp),
    [3, 2],
  );
  m.pitch = 1;
  m.cool = 0;
  m.ammo = 1;
  m.shoot();
  assert.equal(m.hits, 1);
  assert(m.reload > 0);
  for (let i = 0; i < 72; i++) m.tick(new Set(), false);
  assert.equal(m.ammo, 16);
});
