import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";
import { standings } from "./results.ts";
const url = `ws://127.0.0.1:${process.env.PORT || 5173}/race`;
const peers = [];
let code = "";
try {
  for (const car of [0, 0, 1]) {
    const socket = new WebSocket(url);
    peers.push(socket);
    await once(socket, "open");
    socket.send(JSON.stringify({ code, car, track: 1 }));
    code = JSON.parse((await once(socket, "message"))[0]).code;
  }
  const [host, guest, retired] = peers;
  host.send(JSON.stringify({ start: true }));
  host.send(JSON.stringify({ gas: true, seq: 1 }));
  const signal = AbortSignal.timeout(300000);
  let left = false,
    started = false,
    voted = false;
  while (true) {
    const m = JSON.parse((await once(guest, "message", { signal }))[0]);
    if (voted && !m.started) {
      assert.equal(m.players.length, 1);
      assert.equal(m.departed.length, 0);
      guest.send(JSON.stringify({ start: true }));
      const next = JSON.parse((await once(guest, "message", { signal }))[0]);
      assert(next.started);
      assert.equal(next.players[0].grid, 1);
      console.log("原房主完赛后离开保留名次，退赛车手不抢名次，新房主再赛通过");
      break;
    }
    if (!m.started) continue;
    if (m.tick >= 0 && !left) {
      retired.close();
      left = true;
    }
    if (m.tick >= 900 && !started) {
      guest.send(JSON.stringify({ gas: true, seq: 1 }));
      started = true;
    }
    if (m.players[0].grid === 1 && m.players[0].time && host.readyState === 1) {
      assert(!m.players[1].time);
      host.close();
    }
    if (m.players.length === 1 && m.players[0].time && !voted) {
      const order = standings([...m.players, ...m.departed]);
      assert.deepEqual(
        order.map((p) => p.grid),
        [1, 2, 3],
      );
      assert(order[0].left && order[0].time && order[2].left && !order[2].time);
      console.log(order.map((p) => [p.grid, p.time]));
      guest.send(JSON.stringify({ rematch: true }));
      voted = true;
    }
  }
} finally {
  for (const p of peers) p.close();
}
