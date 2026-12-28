import { stats, type Game } from "./game.ts";

// Synthesized transients only. Reuse one noise buffer; no samples or music.
export class FightAudio {
  private ctx?: AudioContext;
  private noise?: AudioBuffer;
  private bus?: DynamicsCompressorNode;
  private serial = 0;
  private swings = [-1, -1];
  muted = false;
  unlock() {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext());
      this.bus = ctx.createDynamicsCompressor();
      this.bus.threshold.value = -15;
      this.bus.ratio.value = 6;
      this.bus.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const channel = this.noise.getChannelData(0);
      let seed = 7413;
      for (let i = 0; i < channel.length; i++) {
        seed = (seed * 16807) % 2147483647;
        channel[i] = seed / 1073741824 - 1;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  close() {
    void this.ctx?.close();
  }
  reset() {
    this.serial = 0;
    this.swings = [-1, -1];
  }
  private voice(
    f: number,
    to: number,
    volume: number,
    len: number,
    pan: number,
    air = false,
    delay = 0,
  ) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx,
      t = ctx.currentTime + delay,
      env = ctx.createGain(),
      st = ctx.createStereoPanner();
    st.pan.value = Math.min(0.7, Math.max(-0.7, pan));
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(volume, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    env.connect(st);
    st.connect(this.bus!);
    const set = (v: AudioParam) => {
      v.setValueAtTime(f, t);
      v.exponentialRampToValueAtTime(to, t + len * 0.85);
    };
    if (air) {
      const src = ctx.createBufferSource(),
        band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 0.76;
      set(band.frequency);
      src.buffer = this.noise!;
      src.connect(band);
      band.connect(env);
      src.start(t);
      src.stop(t + len);
    } else {
      const src = ctx.createOscillator();
      set(src.frequency);
      src.connect(env);
      src.start(t);
      src.stop(t + len);
    }
  }
  click(freq: number) {
    this.unlock();
    this.voice(freq, freq * 0.32, 0.06, 0.11, 0);
  }
  observe(g: Game, confirmed = true) {
    if (!this.ctx || this.muted) {
      this.serial = g.serial;
      return;
    }
    for (const [i, p] of g.p.entries()) {
      if (p.move < 0 || g.ko) continue;
      const pan = (p.x - 640) / 860;
      const start = g.tick - p.t;
      if (start <= this.swings[i] || g.freeze) continue;
      if (p.t === 1 && p.move === 16) {
        this.swings[i] = start;
        this.voice(65, 310, 0.14, 0.35, pan);
        this.voice(400, 3900, 0.22, 0.35, pan, true);
        const impact = [0.25, 0.15, 0.11, 0.2, 0.12, 0.16, 0.1, 0.15, 0.12][
          p.id
        ];
        this.voice(
          [800, 3200, 5600, 400, 6200, 280, 4200, 1000, 6100][p.id],
          94,
          0.32,
          0.36,
          pan,
          true,
          impact,
        );
      } else if (p.t === Math.max(1, stats(p.move)[0] - 3)) {
        this.swings[i] = start;
        this.voice(
          p.move % 2 ? 1250 : 1900,
          320,
          0.12,
          p.move % 2 ? 0.19 : 0.12,
          pan,
          true,
        );
      }
    }
    // For netplay impacts only play confirmed events, never replayed prediction ticks.
    if (!confirmed || g.serial <= this.serial) return;
    this.serial = g.serial;
    const { force: f, x } = g.impact,
      pan = (x - 640) / 860;
    if (f === 0) {
      this.voice(6200, 1700, 0.22, 0.09, pan, true);
      this.voice(940, 750, 0.055, 0.15, pan);
      this.voice(1490, 1220, 0.025, 0.12, pan);
      return;
    }
    this.voice(3200, 950, 0.17 + f * 0.045, 0.065, pan, true);
    this.voice(
      142 + f * 22,
      56 - f * 7,
      0.12 + 0.052 * f,
      0.105 + 0.065 * f,
      pan,
    );
    this.voice(660, 110, 0.12 + 0.07 * f, 0.09 + f * 0.047, pan, true, 0.009);
    if (f === 3) {
      this.voice(86, 31, 0.16, 0.34, pan, false, 0.044);
      this.voice(1900, 200, 0.14, 0.28, pan, true, 0.042);
    }
  }
}
