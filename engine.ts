import type { State } from "./race.ts";

// Everything is generated locally. Continuous RPM and tire noise follow physics;
// short transients fire on state changes, not on each rendered frame.
export class KartAudio {
  private ctx: AudioContext;
  private mix: GainNode;
  private motor: OscillatorNode;
  private rpm: GainNode;
  private tire: GainNode;
  private turbo: GainNode;
  private noise: AudioBuffer;
  private last: Pick<
    State,
    | "impact"
    | "active"
    | "contact"
    | "tanks"
    | "boost"
    | "spray"
    | "chain"
    | "cutTime"
  > | null = null;
  private count = 0;
  private muted = true;
  private lastImpact = -1;
  private targets = new Map<AudioParam, number>();
  private ramp(param: AudioParam, value: number, seconds: number) {
    if (this.targets.get(param) === value) return;
    this.targets.set(param, value);
    param.setTargetAtTime(value, this.ctx.currentTime, seconds);
  }

  unlock() {
    try {
      if (!this.ctx) this.init();
      if (this.ctx.state === "suspended")
        void this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = undefined;
    }
  }
  private init() {
    const c = (this.ctx = new AudioContext());
    this.mix = c.createGain();
    this.mix.gain.value = 0;
    this.mix.connect(c.destination);
    this.motor = c.createOscillator();
    this.motor.setPeriodicWave(
      c.createPeriodicWave(
        new Float32Array(8),
        new Float32Array([0, 0.75, 0.56, 0.22, 0.17, 0.24, 0.07, 0.04]),
      ),
    );
    this.rpm = this.gain();
    this.motor.connect(this.rpm);
    this.motor.start();
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.tire = this.wind(1750, 3);
    this.turbo = this.wind(560, 0.65);
  }
  private gain() {
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.connect(this.mix);
    return g;
  }
  private wind(frequency: number, q: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = frequency;
    f.Q.value = q;
    const g = this.gain();
    s.connect(f).connect(g);
    s.start();
    return g;
  }
  private cue(from: number, to: number, duration: number, level: number) {
    const c = this.ctx,
      t = c.currentTime;
    const s = c.createOscillator();
    s.frequency.setValueAtTime(from, t);
    s.frequency.exponentialRampToValueAtTime(to, t + duration);
    const g = this.gain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    s.connect(g);
    s.start();
    s.stop(t + duration + 0.01);
    s.onended = () => {
      s.disconnect();
      g.disconnect();
    };
  }
  private volume(muted: boolean) {
    if (this.muted === muted) return;
    this.muted = muted;
    this.mix.gain.setTargetAtTime(
      muted ? 0 : 0.52,
      this.ctx.currentTime,
      0.012,
    );
  }
  stop() {
    if (this.ctx) this.volume(true);
    this.count = 0;
    this.last = null;
  }
  update(s: State, tick: number, audible: boolean) {
    if (!this.ctx) return;
    this.volume(!audible);
    if (!audible) return;
    const t = this.ctx.currentTime;
    const speed = Math.abs(s.v);
    const prev = this.last;
    const count = tick <= 0 ? Math.max(1, Math.ceil(-tick / 60)) : 0;
    if (this.count !== count) {
      if (count) this.cue(600, 550, 0.12, 0.16);
      else this.cue(1150, 1200, 0.3, 0.18);
      this.count = count;
    }
    const speedBand =
      speed <= 16
        ? speed * 5
        : speed <= 30
          ? 58 + (speed - 16) * 3.7
          : 90 + (speed - 30) * 2.6;
    this.ramp(
      this.motor.frequency,
      Math.round(47 + speedBand + (s.gasHeld ? 8 : 0)),
      0.078,
    );
    this.ramp(this.rpm.gain, s.resetTimer ? 0 : s.gasHeld ? 0.12 : 0.052, 0.04);
    this.ramp(this.tire.gain, s.contact ? 0.25 : s.slide ? 0.21 : 0, 0.033);
    this.ramp(this.turbo.gain, s.boost ? 0.36 : s.spray ? 0.27 : 0, 0.05);
    if (prev) {
      if (s.impact > prev.impact && t - this.lastImpact > 0.2) {
        this.cue(180, 39, 0.23, 0.18 + 0.38 * s.impact);
        this.cue(880, 110, 0.07, 0.15 * s.impact);
        this.lastImpact = t;
      }
      if (s.active && !prev.active) this.cue(250, 920, 0.23, 0.18);
      if (s.tanks > prev.tanks) this.cue(780, 1860, 0.23, 0.19);
      if (s.boost && !prev.boost) this.cue(170, 560, 0.46, 0.21);
      if (s.spray && (!prev.spray || s.chain > prev.chain))
        this.cue(360, 870, 0.17, 0.16);
      if (s.cutTime && !prev.cutTime) this.cue(550, 240, 0.12, 0.12);
    }
    this.last = {
      active: s.active,
      impact: s.impact,
      contact: s.contact,
      tanks: s.tanks,
      boost: s.boost,
      spray: s.spray,
      chain: s.chain,
      cutTime: s.cutTime,
    };
  }
}
