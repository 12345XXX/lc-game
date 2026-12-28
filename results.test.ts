import { test } from "node:test";
import assert from "node:assert/strict";
import {
  recordCrossing,
  standings,
  readResults,
  saveResult,
} from "./results.ts";

test("过线计时不受倒车重过、终点重复快照影响", () => {
  const racer = { time: 0, laps: [] };
  [0, 99, 100, 98, 101, 201, 300, 301].forEach((d, i) =>
    recordCrossing(racer, d, 100, i * 60),
  );
  assert.deepEqual(racer, { time: 360, laps: [120, 180, 60] });
});
test("完赛按时间、同一步按发车顺序，未完赛按里程", () => {
  const players = [
    [2, 300, 301],
    [1, 300, 300],
    [3, 0, 100],
    [4, 0, 150],
    [5, 290, 300],
  ].map(([id, time, d]) => ({ id, time, laps: [], s: { d } }));
  assert.deepEqual(
    standings(players).map((p) => p.id),
    [5, 1, 2, 4, 3],
  );
});
test("按赛道分开保存最佳单圈、总成绩和近期记录，存储异常仍可结算", () => {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => store.get(k),
      setItem: (k, v) => store.set(k, v),
    },
  });
  const base = {
    track: "a",
    car: 0,
    date: 1,
    rank: 1,
    field: 2,
    online: true,
    time: 300,
    laps: [100, 100, 100],
  };
  assert(saveResult(base).pb);
  for (let i = 0; i < 35; i++)
    assert(!saveResult({ ...base, time: 320, laps: [90, 110, 120] }).pb);
  const a = readResults("a");
  assert.equal(a.best.time, 300);
  assert.equal(a.fastest, 90);
  assert.equal(a.recent.length, 30);
  assert.equal(readResults("b").best, null);
  localStorage.setItem = () => {
    throw Error();
  };
  assert(!saveResult(base).saved);
  Reflect.deleteProperty(globalThis, "localStorage");
});
