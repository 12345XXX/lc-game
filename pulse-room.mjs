import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { setTimeout as sleep } from "node:timers/promises";
const clients = [];
async function until(test) {
  for (let i = 0; i < 200; i++) {
    if (test()) return;
    await sleep(20);
  }
  assert.fail("等待房间状态超时");
}
async function join(code = "") {
  const socket = new WebSocket("ws://127.0.0.1:5193/race");
  const peer = { socket, send: (data) => socket.send(JSON.stringify(data)) };
  clients.push(peer);
  socket.on("message", (raw) => {
    const msg = JSON.parse(raw.toString());
    if ("slot" in msg) peer.slot = msg.slot;
    else peer.state = msg;
  });
  socket.once("open", () => peer.send({ mode: "pulse", code, level: 0 }));
  await until(() => peer.state);
  return peer;
}
try {
  const a = await join(),
    code = a.state.code;
  const b = await join(code),
    c = await join(code),
    d = await join(code);
  assert.deepEqual(
    [a, b, c, d].map((p) => p.slot),
    [0, 1, 2, 3],
  );
  assert((await join(code)).state.error);
  for (const p of [a, b, c]) p.send({ ready: true });
  await until(() => a.state.players.filter((x) => x.ready).length === 3);
  assert(!a.state.playing);
  d.send({ ready: true });
  await until(() => [a, b, c, d].every((p) => p.state.playing));
  assert.equal(new Set(a.state.players.map((p) => p.player.x)).size, 4);
  for (const p of [a, b, c, d])
    p.send({
      round: 1,
      lost: 0,
      mask: 0,
      yaw: 0,
      pitch: 0,
      deploy: true,
      fire: true,
    });
  await until(() =>
    [a, b, c, d].every((p) =>
      p.state.players.every((m) => m.shots > 0 && m.player.z < 17),
    ),
  );
  a.socket.close();
  await until(() => b.state.players.length === 3);
  assert((await join(code)).state.error);
  await sleep(500);
  const shots = b.state.players.map((p) => p.shots);
  await sleep(250);
  assert.deepEqual(
    b.state.players.map((p) => p.shots),
    shots,
  );
  console.log(
    "4 slots, ready barrier, shared street spawn, full/playing rejection, host exit, stale input OK",
  );
} finally {
  for (const p of clients) p.socket.close();
}
