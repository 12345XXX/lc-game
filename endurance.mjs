import { create, blank, step, finish } from "./race.ts";
import { WebSocket } from "ws";
import assert from "node:assert/strict";
function expectedTicks(slot, car) {
  const state = create(slot, car);
  let ticks = 0;
  while (state.d < finish && ticks < 26000) {
    step(state, { ...blank(), gas: true });
    ticks++;
  }
  return ticks;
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
    assert.equal(m.players[0].time, expectedTicks(0, 0));
    assert(Math.abs(m.players[1].time - 60 - expectedTicks(1, 1)) < 15);
    assert(m.players[1].time < m.players[0].time);
    send(a, { rematch: true });
    send(b, { rematch: true });
  }
});
send(a, { car: 0 });
