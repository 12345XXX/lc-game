import { stepGrid } from "./grid.ts";
import { create, blank } from "./race.ts";
import { WebSocket } from "ws";
import { once } from "node:events";
import { tracks, trackIndex } from "./tracks.ts";
import assert from "node:assert/strict";
const url = `ws://127.0.0.1:${process.env.PORT || 5173}/race`;
const sockets = [];
try {
  await Promise.all(
    [...tracks.map((t) => t.id), 999].map(async (track) => {
      const peers = [];
      let code = "";
      for (const i of [0, 1]) {
        const s = new WebSocket(url);
        sockets.push(s);
        peers.push(s);
        await once(s, "open");
        s.send(JSON.stringify({ car: i, code, track: i ? 2 : track }));
        const hello = JSON.parse((await once(s, "message"))[0]);
        assert.equal(hello.track, trackIndex(track));
        code = hello.code;
      }
      peers[0].send(JSON.stringify({ start: true }));
      for (const p of peers) p.send(JSON.stringify({ gas: true, seq: 1 }));
      const signal = AbortSignal.timeout(20000);
      await Promise.all(
        peers.map(async (s) => {
          while (true) {
            const snap = JSON.parse((await once(s, "message", { signal }))[0]);
            if (!snap.started || snap.tick < 420) continue;
            assert.equal(snap.track, trackIndex(track));
            assert.equal(snap.players.length, 2);
            const racers = snap.players.map((p) => ({
              grid: p.grid,
              s: create(p.grid - 1, p.car, track),
              input: { ...blank(), gas: true },
              time: 0,
              laps: [],
            }));
            for (let i = 1; i <= snap.tick; i++)
              stepGrid(racers, i, snap.track);
            for (const p of snap.players) {
              assert.equal(p.s.track, trackIndex(track));
              const expected = racers[p.grid - 1].s;
              assert.equal(p.s.d, expected.d);
              assert.equal(p.s.lane, expected.lane);
              assert.equal(p.grid, p.car + 1);
            }
            break;
          }
        }),
      );
    }),
  );
  console.log("七个赛道同时发车，客人跟随房主，未知地图回退太阳宫");
} finally {
  for (const socket of sockets) socket.close();
}
