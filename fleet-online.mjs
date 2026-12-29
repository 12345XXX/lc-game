import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
import { fleet, carIndex } from "./garage.ts";
const peers = [];
try {
  let code = "";
  const choices = [0, 1, 2, 3, 4, 5, 6, 999];
  for (const car of choices) {
    const socket = new WebSocket(
      `ws://127.0.0.1:${process.env.PORT || 5173}/race`,
    );
    peers.push(socket);
    await once(socket, "open");
    socket.send(JSON.stringify({ car, code }));
    code = JSON.parse((await once(socket, "message"))[0]).code;
    assert(code);
  }
  const start = JSON.stringify({ start: true });
  peers[0].send(start);
  for (const socket of peers)
    socket.send(JSON.stringify({ gas: true, seq: 1 }));
  const signal = AbortSignal.timeout(12000);
  await Promise.all(
    peers.map(async (socket) => {
      while (true) {
        const data = JSON.parse((await once(socket, "message", { signal }))[0]);
        if (!data.started || data.tick < 60) continue;
        assert.equal(data.players.length, 8);
        for (const [index, p] of data.players.entries()) {
          const car = carIndex(choices[index]);
          assert.equal(p.car, car);
          assert.equal(p.s.car, car);
          assert(
            Math.abs(p.s.v - (fleet[car].acceleration * data.tick) / 60) <
              0.0001,
          );
        }
        break;
      }
    }),
  );
  console.log("八客户端核对车号和实际加速通过，含非法车号回退");
} finally {
  for (const p of peers) p.close();
}
