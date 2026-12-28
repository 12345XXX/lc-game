import { trackIndex, tracks } from "./tracks.ts";
import { carIndex } from "./garage.ts";
import { lanAddress } from "./pulse/lan.ts";
import { joinPulse, pulseTick, pulseRooms } from "./pulse/rooms.ts";
import { fights, fightTick, joinFight } from "./fight/rooms.ts";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { randomInt } from "node:crypto";
import { blank, create, step } from "./race.ts";
import { recordCrossing } from "./results.ts";
function productionHandler() {
  const files = new Map();
  for (const path of [
    "/index.html",
    ...readdirSync("dist/assets")
      .filter((name) => /^[\w.-]+\.(js|css)$/.test(name))
      .map((name) => "/assets/" + name),
  ]) {
    const body = readFileSync("dist" + path);
    const type = path.endsWith(".js")
      ? "text/javascript"
      : path.endsWith(".css")
        ? "text/css"
        : "text/html";
    files.set(path, { body, gzip: gzipSync(body), type });
  }
  return (req, res) => {
    const path = req.url.split("?")[0];
    const file = files.get(path === "/" ? "/index.html" : path);
    if (!file || !["GET", "HEAD"].includes(req.method))
      return res.writeHead(404).end();
    const gzip = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(
      req.headers["accept-encoding"] || "",
    );
    const data = gzip ? file.gzip : file.body;
    res.writeHead(200, {
      "Content-Type": file.type + "; charset=utf-8",
      "Content-Length": data.length,
      "Cache-Control": path.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
      "X-Content-Type-Options": "nosniff",
      Vary: "Accept-Encoding",
      ...(gzip ? { "Content-Encoding": "gzip" } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : data);
  };
}
const production = process.env.NODE_ENV === "production";
const http = createServer(
  production
    ? productionHandler()
    : (
        await (
          await import("vite")
        ).createServer({
          server: { middlewareMode: true, hmr: false, ws: false },
          plugins: [
            {
              name: "no-live-reload",
              transformIndexHtml: {
                order: "post",
                handler(html) {
                  return html.replace(
                    '<script type="module" src="/@vite/client"></script>',
                    "",
                  );
                },
              },
            },
          ],
        })
      ).middlewares,
);
const ws = new WebSocketServer({
  server: http,
  path: "/race",
  maxPayload: 2048,
  verifyClient: ({ req }) =>
    !production ||
    !req.headers.origin ||
    req.headers.origin === "http://" + req.headers.host ||
    req.headers.origin === "https://" + req.headers.host,
});
const rooms = new Map();
function returnToLobby(room) {
  if (!room.started || ![...room.players.values()].every((p: any) => p.ready))
    return;
  room.started = false;
  room.departed = [];
  room.tick = 0;
  for (const p of room.players.values()) {
    Object.assign(p, {
      s: create(),
      input: blank(),
      pending: [],
      laps: [],
      time: 0,
      ready: false,
    });
  }
}
let id = 0;
ws.on("connection", (socket) => {
  if (ws.clients.size > 128) return socket.close(1013);
  let alive = true;
  const heartbeat = setInterval(() => {
    if (!alive) return socket.terminate();
    alive = false;
    socket.ping();
  }, 30000);
  socket.on("pong", () => {
    alive = true;
  });
  socket.on("close", () => clearInterval(heartbeat));
  let room, p, modeInput;
  socket.on("error", () => socket.terminate());
  socket.on("message", (raw) => {
    let m;
    try {
      m = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!m || typeof m !== "object") return;
    if (modeInput) return modeInput(m);
    if (!p && m.mode === "pulse") {
      modeInput = joinPulse(socket, m, (c) => rooms.has(c) || fights.has(c));
      return;
    }
    if (!p && m.mode === "fight") {
      modeInput = joinFight(
        socket,
        m,
        (c) => rooms.has(c) || pulseRooms.has(c),
      );
      return;
    }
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
        } while (rooms.has(code) || fights.has(code) || pulseRooms.has(code));
        room = {
          code,
          departed: [],
          track: trackIndex(m.track),
          players: new Map(),
          tick: 0,
          started: false,
        };
        rooms.set(code, room);
      }
      p = {
        id: ++id,
        car: carIndex(m.car),
        input: blank(),
        pending: [],
        s: create(),
        ack: 0,
        time: 0,
        laps: [],
        ready: false,
      };
      room.players.set(socket, p);
      socket.send(JSON.stringify({ id: p.id, code, track: room.track }));
    } else if (
      m.start &&
      !room.started &&
      room.players.values().next().value === p
    ) {
      room.started = true;
      room.tick = -180;
      let n = 0;
      for (const v of room.players.values()) {
        v.s = create(n++, v.car, room.track);
        v.grid = n;
      }
    } else if (p.time) {
      if (m.rematch) {
        p.ready = true;
        returnToLobby(room);
      }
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
      if (room.started)
        room.departed.push({
          id: p.id,
          grid: p.grid,
          car: p.car,
          time: p.time,
          laps: p.laps,
          s: { d: p.s.d },
          left: true,
        });
      returnToLobby(room);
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
    fightTick();
    pulseTick();
    for (const r of rooms.values()) {
      r.tick++;
      if (r.started && r.tick > 0)
        for (const p of r.players.values()) {
          if (p.pending.length) {
            p.input = p.pending.shift();
            p.ack = p.input.seq;
          }
          step(p.s, p.input);
          recordCrossing(p, p.s.d, tracks[r.track].L, r.tick);
        }
      if (r.tick % 3 === 0) {
        const msg = JSON.stringify({
          tick: r.tick,
          track: r.track,
          started: r.started,
          departed: r.departed,
          players: [...r.players.values()].map(
            ({ id, car, s, time, ack, laps, ready, grid }) => ({
              grid,
              laps,
              ready,
              id,
              car,
              s,
              time,
              ack,
            }),
          ),
        });
        for (const sock of r.players.keys())
          if (sock.readyState === 1 && sock.bufferedAmount < 32000)
            sock.send(msg);
      }
    }
  }
}, 5);
if (
  production &&
  process.env.LISTEN_PID === String(process.pid) &&
  process.env.LISTEN_FDS === "1"
)
  http.listen({ fd: 3 });
else if (process.argv[2] === "--lan") {
  if (!production) throw new Error("局域网模式需要先构建，请使用 npm run lan");
  const address = lanAddress(process.argv[3]);
  const port = Number(process.env.PORT || 5193);
  http.listen(port, address, () =>
    console.log("队友请打开 http://" + address + ":" + port + "/"),
  );
} else http.listen(Number(process.env.PORT || 5173), "127.0.0.1");
