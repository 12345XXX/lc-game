import { match, step, roster, type Game } from "./game.ts";
import { randomInt } from "node:crypto";
import type { WebSocket } from "ws";
interface Peer {
  socket: WebSocket;
  team: number[];
  ack: number;
  key: number;
  queue: { seq: number; key: number }[];
}
interface Room {
  players: Peer[];
  game?: Game;
  code: string;
}
export const fights = new Map<string, Room>();
export function joinFight(
  socket: WebSocket,
  m,
  occupied: (code: string) => boolean,
) {
  const reject = (error: string) => {
    socket.send(JSON.stringify({ error }));
    socket.close();
    return () => {};
  };
  if (
    !Array.isArray(m.team) ||
    m.team.length !== 3 ||
    new Set(m.team).size !== 3 ||
    !m.team.every((n) => Number.isInteger(n) && roster[n])
  )
    return reject("队伍无效");
  let code = String(m.code || ""),
    room: Room;
  if (code) {
    room = fights.get(code);
    if (!room || room.game) return reject("格斗房不存在或已开赛");
  } else {
    do {
      code = String(randomInt(1000, 10000));
    } while (fights.has(code) || occupied(code));
    room = { players: [], code };
    fights.set(code, room);
  }
  const p: Peer = { socket, team: m.team, ack: 0, key: 0, queue: [] };
  socket.send(JSON.stringify({ side: room.players.length, code }));
  room.players.push(p);
  if (room.players.length === 2)
    room.game = match(room.players[0].team, p.team);
  socket.on("close", () => {
    if (fights.get(code) !== room) return;
    fights.delete(code);
    for (const peer of room.players) if (peer !== p) peer.socket.close();
  });
  return (input) => {
    if (
      !room.game ||
      !Number.isSafeInteger(input.seq) ||
      input.seq <= (p.queue.at(-1)?.seq ?? p.ack) ||
      !Number.isInteger(input.key) ||
      input.key < 0 ||
      input.key >= 32768
    )
      return;
    if (p.queue.length >= 6) p.queue.shift();
    p.queue.push({ seq: input.seq, key: input.key });
  };
}
export function fightTick() {
  for (const { game, players } of fights.values()) {
    if (!game || game.winner >= 0) continue;
    step(
      game,
      players.map((p) => {
        const next = p.queue.shift();
        if (next) {
          p.key = next.key;
          p.ack = next.seq;
        }
        return p.key;
      }),
    );
    if (game.tick % 3 === 0 || game.winner >= 0)
      for (const p of players)
        if (
          p.socket.readyState === 1 &&
          (p.socket.bufferedAmount < 32000 || game.winner >= 0)
        )
          p.socket.send(JSON.stringify({ game, ack: p.ack }));
  }
}
