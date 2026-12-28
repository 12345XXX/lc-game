import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { createServer as vite } from "vite";
import { randomInt } from "node:crypto";
import { blank, create, step, finish } from "./race.ts";
const app = await vite({ server: { middlewareMode: true, hmr: false } });
const http = createServer(app.middlewares);
const ws = new WebSocketServer({
  server: http,
  path: "/race",
  maxPayload: 2048,
});
const rooms = new Map();
let id = 0;
ws.on("connection", (socket) => {
  let room, p;
  socket.on("error", () => socket.terminate());
  socket.on("message", (raw) => {
    let m;
    try {
      m = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!m || typeof m !== "object") return;
    if (!p) {
      let code = String(m.code || "");
      const error = (error: string) => socket.send(JSON.stringify({ error }));
      if (code) {
        room = rooms.get(code);
        if (!room || room.started || room.players.size >= 8)
          return error("房间不存在、已开赛或已满");
      } else {
        do {
          code = String(randomInt(1000, 10000));
        } while (rooms.has(code));
        room = { code, players: new Map(), tick: 0, started: false };
        rooms.set(code, room);
      }
      p = {
        id: ++id,
        car: [0, 1, 2].includes(m.car) ? m.car : 0,
        input: blank(),
        pending: [],
        s: create(),
        ack: 0,
        time: 0,
      };
      room.players.set(socket, p);
      socket.send(JSON.stringify({ id: p.id, code }));
    } else if (
      m.start &&
      !room.started &&
      room.players.values().next().value === p
    ) {
      room.started = true;
      room.tick = -180;
      let n = 0;
      for (const v of room.players.values()) v.s = create(n++);
    } else if (Number.isSafeInteger(m.seq) && m.seq > p.ack) {
      const nextInput = {
        seq: m.seq,
        reset: !!m.reset,
        gas: !!m.gas,
        brake: !!m.brake,
        boost: !!m.boost,
        drift: !!m.drift,
        turn: [-1, 1].includes(m.turn) ? m.turn : 0,
      };
      if (!room.started || room.tick <= 0) {
        p.input = nextInput;
        p.ack = m.seq;
      } else if (m.seq > (p.pending.at(-1)?.seq ?? p.ack)) {
        if (p.pending.length >= 6) p.pending.shift();
        p.pending.push(nextInput);
      }
    }
  });
  socket.on("close", () => {
    if (p) {
      room.players.delete(socket);
      if (!room.players.size) rooms.delete(room.code);
    }
  });
});
let next = performance.now();
setInterval(() => {
  const now = performance.now();
  next = Math.max(next, now - 200);
  while (next <= now) {
    next += 1000 / 60;
    for (const r of rooms.values()) {
      r.tick++;
      if (r.started && r.tick > 0)
        for (const p of r.players.values()) {
          if (p.pending.length) {
            p.input = p.pending.shift();
            p.ack = p.input.seq;
          }
          step(p.s, p.input);
          if (!p.time && p.s.d >= finish) p.time = r.tick;
        }
      if (r.tick % 3 === 0) {
        const msg = JSON.stringify({
          tick: r.tick,
          started: r.started,
          players: [...r.players.values()].map(({ id, car, s, time, ack }) => ({
            id,
            car,
            s,
            time,
            ack,
          })),
        });
        for (const sock of r.players.keys())
          if (sock.readyState === 1 && sock.bufferedAmount < 32000)
            sock.send(msg);
      }
    }
  }
}, 5);
http.listen(5173, "127.0.0.1", () => console.log("http://127.0.0.1:5173"));
