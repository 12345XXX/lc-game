import { lanAddress } from "./pulse/lan.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { free, staging, Match, visible, waypoint, move } from "./pulse/game.ts";
test("遮挡阻止双方命中，移动沿墙滑动", () => {
  const m = new Match();
  m.yaw = Math.PI;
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
  m.player = { x: -13, z: -13 };
  m.yaw = Math.PI;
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
    m.deploy();
    let prev = m.bots.map((b) => ({ ...b }));
    for (let t = 0; t < 2701; t++) {
      m.tick(
        new Set([
          "KeyF",
          "KeyW",
          "KeyD",
          ...(t % 360 < 31 ? ["ArrowLeft"] : []),
        ]),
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
  m.player = { x: -13, z: -13 };
  m.yaw = Math.PI;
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

test("四个出生位可走出大厅，安全区禁止发射且不可从街道退回", () => {
  for (let i = 0; i < 4; i++) {
    const m = new Match(1, i);
    assert(staging(m.player));
    m.tick(new Set(), true);
    assert.equal(m.shots, 0);
    for (let j = 0; j < 150; j++) m.tick(new Set(["KeyW"]), false);
    assert(!staging(m.player));
    assert.equal(m.hp, 100);
    assert(m.shield > 1.7);
    for (let j = 0; j < 30; j++) m.tick(new Set(["KeyS"]), false);
    assert(!staging(m.player));
  }
});
test("合作共用机器人，最后一次命中只得一分；重启返回原楼内出生位", () => {
  const a = new Match(),
    b = new Match(1, 1);
  b.bots = a.bots;
  a.bots.length = 1;
  a.deploy();
  b.deploy();
  const bot = a.bots[0];
  Object.assign(bot, { x: a.player.x, z: 10, hp: 1 });
  b.player = { ...a.player };
  a.shoot();
  b.shoot();
  assert.equal(a.score + b.score, 1);
  Object.assign(bot, { wait: 0, hp: 3, fire: 0 });
  b.shield = 0;
  b.hp = 1;
  a.tickBots([a, b]);
  assert.equal(b.lost, 1);
  assert.deepEqual(b.player, b.spawn());
  assert.equal(a.hp, 100);
});
test("局域网启动需明确本机网卡，开发模式仍独立", () => {
  const list = ["192.168.3.22", "10.0.1.10", "203.0.113.1"];
  assert.equal(lanAddress(undefined, list.slice(1)), list[1]);
  assert.equal(lanAddress(list[0], list), list[0]);
  for (const value of [undefined, "0.0.0.0", "192.168.1.1", list[2]])
    assert.throws(() => lanAddress(value, list));
});
