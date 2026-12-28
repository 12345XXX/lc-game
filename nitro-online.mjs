import { WebSocket } from "ws";
import assert from "node:assert/strict";
const a = new WebSocket(`ws://127.0.0.1:${process.env.PORT || 5173}/race`);
let seq = 0,
  phase = 0;
const send = (m) => a.send(JSON.stringify(m));
const controls = (m) => send({ seq: ++seq, gas: true, ...m });
const timeout = setTimeout(() => {
  throw Error("联机氮气测试超时");
}, 23000);
a.on("open", () => send({ car: 1 }));
a.on("message", (raw) => {
  const { code, players, tick, started } = JSON.parse(raw);
  if (code) {
    send({ start: true });
    controls({});
    return;
  }
  if (!started || tick < 1) return;
  const { s } = players[0];
  if (!phase && s.d >= 329) {
    controls({ drift: true, turn: 1 });
    phase++;
  } else if (phase === 1 && s.tanks) {
    console.log("已集满", s.d, s.tanks);
    controls({ gas: false });
    controls({});
    phase++;
  } else if (phase === 2 && s.spray) {
    console.log("小喷", s.spray);
    controls({ boost: true });
    phase++;
  } else if (phase === 3 && s.boost) {
    assert.equal(s.tanks, 0);
    console.log("氮气喷射", s.boost);
    clearTimeout(timeout);
    a.close();
    phase++;
  }
});
