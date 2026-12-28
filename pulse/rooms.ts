import type { WebSocket } from "ws";
import { randomInt } from "node:crypto";
import { Match } from "./game.ts";

interface Peer {
  socket: WebSocket;
  match: Match;
  ready: boolean;
  keys: Set<string>;
  fire: boolean;
  tap: boolean;
  stale: number;
}
interface Room {
  code: string;
  level: number;
  players: Peer[];
  round: number;
  playing: boolean;
  tick: number;
  departedScore: number;
  effects: unknown[];
}
export const pulseRooms = new Map<string, Room>();
function broadcast(r: Room) {
  const players = r.players.map(({ match, ready }) => {
    const { bots, effect, ...state } = match;
    return { ...state, ready };
  });
  const msg = JSON.stringify({
    code: r.code,
    round: r.round,
    playing: r.playing,
    players,
    total: r.departedScore + players.reduce((sum, p) => sum + p.score, 0),
    bots: r.players[0]?.match.bots,
    effects: r.effects,
  });
  for (const { socket } of r.players)
    if (
      socket.readyState === 1 &&
      (!r.playing || socket.bufferedAmount < 64000)
    )
      socket.send(msg);
  r.effects = [];
}
function start(r: Room) {
  if (r.playing || r.players.length < 2 || !r.players.every((p) => p.ready))
    return;
  r.round++;
  r.departedScore = 0;
  r.playing = true;
  r.tick = 0;
  for (const p of r.players) {
    const slot = p.match.slot;
    p.match = new Match(r.level, slot);
    p.match.bots = r.players[0].match.bots;
    p.match.effect = (type, from, to) =>
      r.effects.push({ slot, type, from, to });
    p.keys.clear();
    p.fire = p.tap = p.ready = false;
  }
}
export function joinPulse(
  socket: WebSocket,
  m,
  occupied: (code: string) => boolean,
) {
  let code = String(m.code || ""),
    room: Room;
  if (code) {
    room = pulseRooms.get(code);
    if (!room || room.playing || room.players.length >= 4) {
      socket.send(JSON.stringify({ error: "射击房不存在、已开局或已满" }));
      socket.close();
      return () => {};
    }
  } else {
    do {
      code = String(randomInt(1000, 10000));
    } while (occupied(code) || pulseRooms.has(code));
    room = {
      code,
      level: [0, 1, 2].includes(m.level) ? m.level : 1,
      players: [],
      tick: 0,
      playing: false,
      round: 0,
      effects: [],
      departedScore: 0,
    };
    pulseRooms.set(code, room);
  }
  const slot = [0, 1, 2, 3].find(
    (i) => !room.players.some((p) => p.match.slot === i),
  );
  const p: Peer = {
    socket,
    match: new Match(room.level, slot),
    ready: false,
    keys: new Set(),
    fire: false,
    tap: false,
    stale: 0,
  };
  room.players.push(p);
  socket.send(JSON.stringify({ slot }));
  broadcast(room);
  socket.once("close", () => {
    room.departedScore += p.match.score;
    room.players = room.players.filter((o) => o !== p);
    if (!room.players.length) pulseRooms.delete(code);
    else {
      start(room);
      broadcast(room);
    }
  });
  return (input) => {
    if (!room.playing) {
      if (typeof input.ready === "boolean" && input.ready !== p.ready) {
        p.ready = input.ready;
        start(room);
        broadcast(room);
      }
      return;
    }
    if (
      input.round !== room.round ||
      !Number.isFinite(input.yaw) ||
      !Number.isFinite(input.pitch) ||
      !Number.isInteger(input.mask)
    )
      return;
    p.keys = new Set(
      ["KeyW", "KeyA", "KeyS", "KeyD"].filter((k, i) => input.mask & (1 << i)),
    );
    p.stale = 18;
    p.fire = !!input.fire;
    p.tap ||= !!input.tap;
    if (input.lost !== p.match.lost) return;
    p.match.yaw = input.yaw % (2 * Math.PI);
    p.match.pitch = Math.max(-1.35, Math.min(1.35, input.pitch));
    if (input.deploy) p.match.deploy();
    if (input.load) p.match.load();
  };
}
export function pulseTick() {
  for (const room of pulseRooms.values()) {
    if (!room.playing) continue;
    const team = room.players.map((p) => p.match);
    for (const p of room.players) {
      if (--p.stale <= 0) {
        p.keys.clear();
        p.fire = false;
      }
      p.match.tickPlayer(p.keys, p.fire || p.tap);
      p.tap = false;
    }
    team[0].tickBots(team);
    if (!team[0].time) room.playing = false;
    if (++room.tick % 3 === 0 || !room.playing) broadcast(room);
  }
}
