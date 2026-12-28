import test from "node:test";
import assert from "node:assert/strict";
import {
  match,
  step,
  roster,
  cpu,
  LEFT,
  RIGHT,
  DOWN,
  UP,
  J,
  K,
  U,
  I,
  A,
  S,
  D,
  SUPER,
  ROLL,
  THROW,
  SPECIAL,
  type Game,
} from "./fight/game.ts";
function duel(id = 0, d = 105) {
  const g = match([id], [1], true);
  g.p[1].x = g.p[0].x + d;
  return g;
}
function advance(g: Game, n: number, k = 0, r = 0) {
  for (let i = 0; i < n; i++) step(g, [k, r]);
}
test("九人站蹲跳拳腿及五个专属槽均可从按键触发", () => {
  assert.equal(roster.length, 9);
  for (const [id, r] of roster.entries()) {
    assert.equal(new Set(r.moves).size, 5);
    const keys = [0, DOWN, UP]
      .flatMap((stance) => [J, K, U, I].map((key) => key | stance))
      .concat([SPECIAL, A, S, D, SUPER]);
    keys.forEach((key, i) => {
      const g = duel(id);
      step(g, [key, 0]);
      assert.equal(g.p[0].move, i, r.name + " " + i);
      advance(g, 120);
      assert.equal(g.p[0].move, -1);
      if (i === 16) assert.ok(g.p[1].hp < 1000, r.name + " 贴身大招不应全空");
    });
  }
});
test("相对方向搓招、上升技、双键大招与过期输入", () => {
  for (const side of [1, -1]) {
    const f = side === 1 ? RIGHT : LEFT,
      b = side === 1 ? LEFT : RIGHT;
    for (const [m, cmd] of [
      [13, [DOWN, DOWN | f, f | J]],
      [14, [DOWN, DOWN | b, b | K]],
      [15, [f, DOWN, DOWN | f | U]],
      [16, [DOWN, DOWN | f, f | U | I]],
    ] as const) {
      const g = duel(0, side * 230);
      for (const k of cmd) step(g, [k, 0]);
      assert.equal(g.p[0].move, m);
    }
  }
  const g = duel();
  step(g, [DOWN, 0]);
  step(g, [DOWN | RIGHT, 0]);
  advance(g, 15);
  step(g, [RIGHT | J, 0]);
  assert.equal(g.p[0].move, 0);
});
test("格挡单次攻击只消耗一次硬直，低踢破站防，普通投可拆", () => {
  const g = duel();
  advance(g, 30, U, RIGHT);
  assert.equal(g.p[1].hp, 1000);
  assert.equal(g.serial, 1);
  const h = duel();
  advance(h, 12, K | DOWN, RIGHT);
  assert.ok(h.p[1].hp < 1000);
  const j = duel(0, 80);
  advance(j, 20, THROW, THROW);
  assert.equal(j.serial, 0);
});
test("轻拳命中停顿接受重拳预输入，重拳命中取消到必杀", () => {
  const g = duel();
  advance(g, 4, J);
  assert.ok(g.freeze);
  advance(g, 4, U);
  assert.equal(g.p[0].move, 2);
  advance(g, 9);
  assert.ok(g.p[0].hit);
  advance(g, 7, A);
  assert.equal(g.p[0].move, 13);
});
test("火箭锁点后可防、可滚、可走出，发射前可打断", () => {
  for (const k of [0, RIGHT, ROLL, LEFT]) {
    const g = duel(0, 350);
    advance(g, 23, SUPER);
    assert.equal(g.p[0].lock, g.p[1].x);
    advance(g, 21, 0, k === LEFT ? LEFT : 0);
    advance(g, 20, 0, k);
    assert.equal(g.p[1].hp, k === 0 ? 810 : k === RIGHT ? 985 : 1000);
  }
  const g = duel(0, 85);
  advance(g, 65, SUPER, J);
  assert.equal(g.p[1].hp, 1000);
});
test("防反、不可防投、气槽不足", () => {
  const g = duel(5);
  advance(g, 12, S, J);
  assert.ok(g.p[1].hp < 1000);
  assert.equal(g.p[0].hp, 1000);
  const h = duel(3, 78);
  advance(h, 18, A, RIGHT | DOWN);
  assert.ok(h.p[1].hp < 1000);
  const j = duel();
  j.training = false;
  j.p[0].energy = 199;
  step(j, [SUPER, 0]);
  assert.equal(j.p[0].move, -1);
});
test("队伍轮换保留气槽、胜者回复、同时淘汰平局", () => {
  const g = match([0, 1], [2, 3]);
  g.pause = 0;
  g.p[0].hp = 710;
  g.p[1].hp = 0;
  g.p[1].energy = 89;
  advance(g, 81);
  assert.equal(g.p[0].hp, 810);
  assert.equal(g.p[1].id, 3);
  assert.equal(g.p[1].energy, 89);
  g.pause = 0;
  g.time = 1;
  g.p[1].hp = 810;
  advance(g, 81);
  assert.equal(g.winner, 0);
  const h = match([0], [2]);
  h.pause = 0;
  h.time = 1;
  advance(h, 81);
  assert.equal(h.winner, 2);
});
test("同队伍和同输入回放逐帧一致，能完整结算", () => {
  const a = match([0, 6, 7], [8, 3, 5]),
    b = structuredClone(a);
  while (a.winner < 0 && a.tick < 26000) {
    const inputs = [cpu(a, 0), cpu(a, 1)];
    step(a, inputs);
    step(b, inputs);
    assert.deepEqual(a, b);
  }
  assert.ok(a.winner >= 0);
});

import { pose } from "./fight/pose.ts";
test("重拳先蓄力，命中时完全伸展，结束前回到架势", () => {
  const p = duel().p[0];
  p.move = 2;
  p.end = 28;
  function at(t: number) {
    return pose({ ...p, t }, t);
  }
  assert.ok(at(6).wind > 0.55);
  assert.equal(at(10).ext, 1);
  assert.ok(at(23).ext < 0.2);
  assert.ok(at(10).bx - at(6).bx > 30);
});
test("格挡、轻拳、重拳、击倒区分停顿，连续重击不累积卡顿", () => {
  const holds = [
    [U, RIGHT],
    [J, 0],
    [U, 0],
    [I | DOWN, 0],
  ].map(([k, b]) => {
    const g = duel();
    for (let i = 0; i < 15 && !g.serial; i++) step(g, [k, b]);
    return g.freeze;
  });
  assert.deepEqual(holds, [2, 3, 5, 8]);
  const g = duel(1);
  advance(g, 1, SUPER);
  while (g.serial < 2 && g.tick < 50) step(g, [0, 0]);
  assert.equal(g.serial, 2);
  assert.equal(g.freeze, 2);
});
test("同帧直拳可相杀，交换左右不改变结果", () => {
  for (const d of [-111, 111]) {
    const g = duel(1, d);
    advance(g, 4, J, J);
    assert.equal(g.serial, 2);
    assert.deepEqual(
      g.p.map((p) => p.hp),
      [954, 954],
    );
  }
});
test("贴身突进保持距离，翻滚能越过对手，角落不越界", () => {
  for (const [id, k] of [
    [1, SUPER],
    [3, SUPER],
    [3, A],
    [4, A],
    [1, S],
    [0, U],
  ]) {
    const g = duel(id, 83);
    g.p[1].x = 1216;
    g.p[0].x = 1133;
    for (let i = 0; i < 60; i++) {
      step(g, [i === 0 ? k : 0, 0]);
      assert.ok(g.p[1].x - g.p[0].x >= 103.999);
      assert.ok(g.p[1].x <= 1216);
    }
  }
  const h = duel();
  advance(h, 27, ROLL);
  assert.ok(h.p[0].x > h.p[1].x);
});

test("九人全组合换边后逐帧对称，同角色镜像平局", () => {
  for (let a = 0; a < roster.length; a++) {
    for (let b = a; b < roster.length; b++) {
      const left = match([a], [b]), right = match([b], [a]);
      while (left.winner < 0 && left.tick < 6600) {
        for (const g of [left, right]) step(g, [cpu(g, 0), cpu(g, 1)]);
        for (const [i, p] of left.p.entries()) {
          const q = right.p[1 - i];
          const label = `${a} vs ${b} @ ${left.tick}`;
          assert.ok(Math.abs(p.x + q.x - 1280) < 0.001, label);
          for (const key of ["hp", "energy", "combo", "best", "move", "stun"] as const)
            assert.equal(p[key], q[key], `${label} ${key}`);
        }
      }
      assert.ok(left.winner >= 0);
      assert.equal(right.winner, left.winner === 2 ? 2 : 1 - left.winner);
      if (a === b) assert.equal(left.winner, 2);
    }
  }
});
