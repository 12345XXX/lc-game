import { WebSocket } from "ws";
import { once } from "node:events";
import assert from "node:assert/strict";

const clients = [];
const send = (s, m) => s.send(JSON.stringify(m));
const modes = ["双喷", "连喷", "断位"];
try {
  let code = "";
  for (const car of [0, 1, 2]) {
    const socket = new WebSocket(
      process.env.RACE_URL ?? `ws://127.0.0.1:${process.env.PORT || 5173}/race`,
    );
    clients.push(socket);
    await once(socket, "open");
    send(socket, { code, car });
    const [message] = await once(socket, "message");
    const hello = JSON.parse(message.toString());
    assert(hello.id);
    code = hello.code;
  }
  const results = await new Promise((resolve, reject) => {
    const seen = modes.map(() => [0, 0, 0]);
    const timer = setTimeout(
      () => reject(Error("超时 " + JSON.stringify(seen))),
      30000,
    );
    let seq = 0;
    for (const [viewer, socket] of clients.entries()) {
      socket.on("message", (raw) => {
        const { started, tick, players } = JSON.parse(raw.toString());
        if (!started) return;
        for (const { car, s } of players) {
          const value = car === 2 ? Number(s.cutTime > 0) : s.chain;
          seen[viewer][car] = Math.max(seen[viewer][car], value);
        }
        if (viewer === 0) {
          if (tick === -150)
            for (const client of clients)
              send(client, { gas: true, seq: ++seq });
          if (tick >= 606 && tick <= 750) {
            const t = tick - 606;
            clients.forEach((client, car) => {
              function press(gas, turn, drift = false) {
                send(client, { gas, turn, drift, seq: ++seq });
              }
              if (t < 81) return press(true, 1, true);
              if (t < 87) return press(true, -1);
              if (car === 2) {
                if (t < 96) return press(true, -1, true);
                if (t < 102) return press(false, 0);
              } else {
                if (t < 99) return press(false, 1, true);
                if (t < 108) return press(true, -1);
                if (car === 1) {
                  if (t < 117) return press(false, 1, true);
                  if (t < 126) return press(true, -1);
                  if (t < 132) return press(false, 0);
                } else if (t < 117) return press(false, 0);
              }
              press(true, 0);
            });
          }
        }
        if (tick > 750 && viewer === 2) {
          clearTimeout(timer);
          resolve(seen);
        }
      });
    }
    send(clients[0], { start: true });
  });
  console.log("各客户端观察到的双喷、连喷、断位", results);
  for (const result of results) assert.deepEqual(result, [2, 3, 1]);
} finally {
  for (const c of clients) c.close();
}
