import { stepGrid } from "./grid.ts";
import { create, blank } from "./race.ts";
import { WebSocket } from "ws";
import assert from "node:assert/strict";
function expectedTicks(delay) {
  const grid = [0, 1].map((car) => ({
    grid: car + 1,
    s: create(car, car),
    input: { ...blank(), gas: true },
    time: 0,
    laps: [],
  }));
  for (let tick = 1; tick < 26000 && !grid.every((p) => p.time); tick++) {
    grid[1].input.gas = tick > delay;
    stepGrid(grid, tick, 0);
  }
  return grid.map((p) => p.time);
}
const url = `ws://127.0.0.1:${process.env.PORT || 5173}/race`;
const open = async (car) => {
  const s = new WebSocket(url);
  await new Promise((resolve, reject) => {
    s.once("open", resolve);
    s.once("error", reject);
  });
  return s;
};
const a = await open(0),
  b = await open(1);
const send = (s, m) => s.send(JSON.stringify(m));
const timeout = setTimeout(() => {
  throw Error("比赛超时");
}, 430000);
let delay;
let launched = false,
  finished = false;
a.on("message", (raw) => {
  const m = JSON.parse(raw);
  if (m.code) send(b, { code: m.code, car: 1 });
  if (!launched && m.players?.length === 2) {
    launched = true;
    send(a, { start: true });
    send(a, { gas: true, seq: 1 });
  }
  if (m.tick === 60 && m.started) send(b, { gas: true, seq: 1 });
  if (m.started && delay === undefined && m.players[1]?.ack === 1)
    delay = m.tick - Math.round((m.players[1].s.v * 60) / 15);
  if (finished && !m.started && m.players) {
    assert(
      m.players.every((p) => !p.time && !p.ready && !p.laps.length && !p.s.d),
    );
    console.log("两人回到同一大厅，计时与进度已清零");
    clearTimeout(timeout);
    a.close();
    b.close();
    return;
  }
  if (!finished && m.started && m.players.every((p) => p.time)) {
    finished = true;
    for (const p of m.players) {
      assert.equal(p.laps.length, 3);
      assert.equal(
        p.laps.reduce((sum, t) => sum + t),
        p.time,
      );
    }
    console.log(
      m.players.map((p) => ({
        car: p.car,
        time: p.time / 60,
        d: p.s.d,
        laps: p.laps,
      })),
    );
    assert.equal(m.players[0].car, 0);
    assert.equal(m.players[1].car, 1);
    assert(delay >= 60);
    assert.deepEqual(
      m.players.map((p) => p.time),
      expectedTicks(delay),
    );
    assert(m.players[1].time < m.players[0].time);
    send(a, { rematch: true });
    send(b, { rematch: true });
  }
});
send(a, { car: 0 });
