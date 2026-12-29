import { resolveKarts } from "./combat.ts";
import { step, type State, type Input } from "./race.ts";
import { recordCrossing, type Timing } from "./results.ts";
import { tracks } from "./tracks.ts";
type Racer = Timing & { grid: number; s: State; input: Input };
// One snapshot represents all cars after contacts and timing in the same tick.
export function stepGrid(players: Racer[], tick: number, track: number) {
  const length = tracks[track].L;
  for (const p of players) step(p.s, p.input);
  if (players.length > 1) resolveKarts(players, length);
  for (const p of players) recordCrossing(p, p.s.d, length, tick);
}

type Command = Input & { seq: number };
export function enqueue(
  p: { input: Input; ack: number; pending: Command[] },
  m: Partial<Command>,
  running: boolean,
) {
  if (Number.isSafeInteger(m.seq) && m.seq > p.ack) {
    const nextInput = {
      seq: m.seq,
      reset: !!m.reset,
      skill: m.skill === true,
      gas: !!m.gas,
      brake: !!m.brake,
      boost: !!m.boost,
      drift: !!m.drift,
      turn: [-1, 1].includes(m.turn) ? m.turn : 0,
    };
    if (!running) {
      p.input = nextInput;
      p.ack = m.seq;
    } else if (m.seq > (p.pending.at(-1)?.seq ?? p.ack)) {
      if (p.pending.length >= 6) p.pending.shift();
      p.pending.push(nextInput);
    }
  }
}
