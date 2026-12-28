import { WebSocket } from "ws";
import assert from "node:assert/strict";
const url = "ws://127.0.0.1:5173/race";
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
let launched = false;
a.on("message", (raw) => {
  const m = JSON.parse(raw);
  if (m.code) send(b, { code: m.code, car: 1 });
  if (!launched && m.players?.length === 2) {
    launched = true;
    send(a, { start: true });
    send(a, { gas: true, seq: 1 });
  }
  if (m.tick === 60 && m.started) send(b, { gas: true, seq: 1 });
  if (m.started && m.players.every((p) => p.time)) {
    console.log(
      m.players.map((p) => ({ car: p.car, time: p.time / 60, d: p.s.d })),
    );
    assert.equal(m.players[0].car, 0);
    assert.equal(m.players[1].car, 1);
    assert(m.players[0].time < m.players[1].time);
    clearTimeout(timeout);
    a.close();
    b.close();
  }
});
send(a, { car: 0 });
