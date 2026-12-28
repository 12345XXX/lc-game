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
