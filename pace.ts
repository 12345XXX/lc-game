import type { State } from "./race.ts";

// First arrival at 2 m intervals keeps memory bounded even during long stops.
type Sample = [number, number, number];
type Trace = Sample[];
type Pose = Pick<State, "d" | "lane" | "yaw" | "slip">;
const pose = (s: Pose, t: number): Sample => [
  t,
  Math.round(s.lane * 100),
  Math.round((s.yaw + s.slip) * 1000),
];
const stride = 2;
export class Pace {
  private start = 0;
  private lap = 0;
  private trace: Trace;
  private target: Trace | null;
  private standing: Trace | null;
  private flying: Trace | null;
  private key: string;
  private length: number;
  constructor(state: State, length: number) {
    this.length = length;
    this.key =
      (state.rush ? "sun.pace.rush.1." : "sun.pace.1.") +
      state.track +
      "." +
      state.car +
      ".";
    this.trace = [pose(state, 0)];
    this.standing = this.load("standing");
    this.flying = this.load("flying");
    this.target = this.standing;
  }
  private load(kind: string): Trace | null {
    try {
      const samples = JSON.parse(
        localStorage.getItem(this.key + kind) ?? "null",
      );
      if (
        Array.isArray(samples) &&
        samples.length === Math.ceil(this.length / stride) + 1 &&
        samples.every(
          (a, i) =>
            Array.isArray(a) &&
            a.length === 3 &&
            a.every(Number.isSafeInteger) &&
            Math.abs(a[1]) <= 900 &&
            Math.abs(a[2]) <= 1400 &&
            (i ? a[0] >= samples[i - 1][0] : a[0] === 0),
        )
      )
        return samples;
    } catch {}
    return null;
  }
  record(s: Pose, tick: number) {
    const d = s.d - this.lap * this.length;
    const elapsed = tick - this.start;
    while (
      d >= this.trace.length * stride &&
      this.trace.length * stride < this.length
    )
      this.trace.push(pose(s, elapsed));
    if (s.d < (this.lap + 1) * this.length) return;
    this.trace.push(pose(s, elapsed));
    const kind = this.lap ? "flying" : "standing";
    if (!this[kind] || elapsed < this[kind].at(-1)[0]) {
      this[kind] = this.trace;
      try {
        localStorage.setItem(this.key + kind, JSON.stringify(this.trace));
      } catch {}
    }
    this.target = this.flying ?? this.standing;
    this.trace = [pose(s, 0)];
    this.start = tick;
    this.lap++;
  }
  at(tick: number) {
    const a = this.target;
    if (!a || tick <= 0 || this.lap >= 3) return null;
    const elapsed = tick - this.start;
    let lo = 0,
      hi = a.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (a[mid][0] <= elapsed) lo = mid;
      else hi = mid;
    }
    const mix = Math.min(
      1,
      (elapsed - a[lo][0]) / Math.max(1, a[hi][0] - a[lo][0]),
    );
    const lerp = (u: number, v: number) => u + (v - u) * mix;
    return {
      d:
        this.lap * this.length +
        lerp(lo * stride, Math.min(hi * stride, this.length)),
      lane: lerp(a[lo][1], a[hi][1]) / 100,
      angle: lerp(a[lo][2], a[hi][2]) / 1000,
      finished: elapsed >= a.at(-1)[0],
      label: this.lap && !this.flying ? "首圈影子" : "最佳影子",
    };
  }
}
