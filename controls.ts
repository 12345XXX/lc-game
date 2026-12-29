import { blank, type Input } from "./race.ts";

// Coalesce a chord within one simulation tick but never erase a quick
// release/repress of the throttle or drift key.
export class InputBuffer {
  private applied = blank();
  private queue: Input[] = [];
  reset(state = blank()) {
    this.applied = state;
    this.queue = [];
  }
  change(state: Input) {
    const tail = this.queue.at(-1);
    const base = this.queue.at(-2) ?? this.applied;
    if (
      tail &&
      !(["gas", "drift", "boost", "reset", "skill"] as const).some(
        (k) => tail[k] !== base[k] && tail[k] !== state[k],
      )
    ) {
      this.queue[this.queue.length - 1] = state;
    } else {
      if (this.queue.length >= 5) this.queue.shift();
      this.queue.push(state);
    }
  }
  next() {
    this.applied = this.queue.shift() ?? this.applied;
    return this.applied;
  }
}
