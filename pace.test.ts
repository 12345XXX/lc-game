import { test } from "node:test";
import assert from "node:assert/strict";
import { create } from "./race.ts";
import { Pace } from "./pace.ts";
test("影子按车和图隔离，起步圈与飞驰圈独立，倒车不覆盖首次经过的走线", () => {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) },
  });
  const s = create();
  const p = new Pace(s, 9);
  assert.equal(p.at(5), null);
  for (let d = 1; d <= 9; d++) {
    p.record({ ...s, d, lane: 2 }, d * 5);
    if (d === 4) p.record({ ...s, d: 3, lane: -3 }, 21);
  }
  assert.equal(p.at(65).d, 13);
  assert.equal(p.at(65).lane, 2);
  for (let d = 1; d <= 9; d++) p.record({ ...s, d: d + 9 }, 45 + d * 3);
  assert.equal(p.at(84).d, 22);
  for (let d = 1; d <= 9; d++) p.record({ ...s, d: d + 18 }, 72 + d * 6);
  assert.equal(p.at(126), null);
  const next = new Pace(s, 9);
  assert.equal(next.at(15).d, 3);
  assert.equal(next.at(46).finished, true);
  for (let d = 1; d <= 9; d++) next.record({ ...s, d }, d * 6);
  assert.equal(next.at(66).d, 13);
  assert.equal(new Pace(create(0, 0, 0, true), 9).at(5), null);
  assert.equal(new Pace(create(0, 1), 9).at(5), null);
  assert.equal(new Pace(create(0, 0, 1), 9).at(5), null);
  for (const key of store.keys()) store.set(key, "{}");
  assert.equal(new Pace(s, 9).at(5), null);
  Reflect.deleteProperty(globalThis, "localStorage");
});
