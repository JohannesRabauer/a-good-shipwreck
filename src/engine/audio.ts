import { clamp } from './math';
/** All sound is synthesised here, so there are no audio files to license. */
const MODES: Record<string, number[]> = {
  // Semitones above the drone. Ancient-flavoured scales, one per time of day.
  dawn: [0, 2, 5, 7, 9, 12, 14], morning: [0, 2, 4, 7, 9, 12, 16], feast: [0, 2, 4, 6, 7, 9, 11, 12],
  fog: [0, 1, 5, 7, 8, 12, 13], night: [0, 3, 5, 7, 10, 12, 15], storm: [0, 1, 3, 7, 8, 12],
};
export class Sound {
  private ctx?: AudioContext; private out!: GainNode; private echo!: ConvolverNode;
  private beds: Record<string, GainNode> = {};
  private mode = 'dawn'; private next = 0; private note = 3;
  music = true;
  muted = localStorage.getItem('shipwreck.muted') === '1';

  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.8;
    const lim = c.createDynamicsCompressor(); this.out.connect(lim).connect(c.destination);
    const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    this.echo = c.createConvolver(); this.echo.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.35; this.echo.connect(wet).connect(this.out);
    const noise = c.createBuffer(1, c.sampleRate * 6, c.sampleRate), nd = noise.getChannelData(0);
    let b = 0; for (let i = 0; i < nd.length; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = b * 3.2; }
    const bed = (name: string, type: BiquadFilterType, freq: number, q: number, lfo: number, depth: number) => {
      const s = c.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const swell = c.createGain(); swell.gain.value = 1 - depth;
      const o = c.createOscillator(); o.frequency.value = lfo; const og = c.createGain(); og.gain.value = depth; o.connect(og).connect(swell.gain); o.start();
      const g = c.createGain(); g.gain.value = 0; s.connect(f).connect(swell).connect(g).connect(this.out); s.start(0, Math.random() * 4); this.beds[name] = g;
    };
    bed('sea', 'lowpass', 620, 0.4, 0.11, 0.5); bed('wind', 'bandpass', 480, 1.3, 0.07, 0.6); bed('rain', 'highpass', 1800, 0.3, 0.3, 0.1); bed('fire', 'bandpass', 900, 0.7, 2.3, 0.4);
    this.next = c.currentTime + 1;
    window.setInterval(() => this.compose(), 200);
  }
  setMuted(m: boolean) {
    this.muted = m; localStorage.setItem('shipwreck.muted', m ? '1' : '0');
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.1);
  }
  bed(name: 'sea' | 'wind' | 'rain' | 'fire', level: number) { if (this.ctx) this.beds[name].gain.setTargetAtTime(level, this.ctx.currentTime, 0.8); }
  setMode(m: string) { this.mode = m; }

  /** A plucked string (Karplus-Strong), our lyre. */
  pluck(freq: number, when = 0, vol = 0.25) {
    const c = this.ctx; if (!c) return;
    const sr = c.sampleRate, n = Math.round(sr / freq), len = Math.floor(sr * 2.4), buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
    for (let i = n; i < len; i++) d[i] = (d[i - n] + d[i - n + 1]) * 0.4985;
    const s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(this.out); g.connect(this.echo); s.start(Math.max(c.currentTime, when || c.currentTime));
  }
  private hz(step: number, root = 146.83) { const m = MODES[this.mode], o = Math.floor(step / m.length); return root * 2 ** ((m[((step % m.length) + m.length) % m.length] + 12 * o) / 12); }
  private compose() {
    const c = this.ctx!; if (!this.music || this.muted || c.state !== 'running') return;
    while (this.next < c.currentTime + 0.5) {
      this.note = clamp(this.note + Math.round((Math.random() - 0.5) * 4.4), 0, MODES[this.mode].length + 1);
      this.pluck(this.hz(this.note), this.next, 0.09 + Math.random() * 0.05);
      if (Math.random() < 0.28) this.pluck(this.hz(0, 73.42), this.next, 0.12);
      if (Math.random() < 0.2) this.pluck(this.hz(this.note + 2), this.next + 0.03, 0.06);
      this.next += [0.45, 0.45, 0.9, 0.9, 1.35, 2.7][Math.floor(Math.random() * 6)] * (this.mode === 'storm' ? 0.6 : this.mode === 'fog' ? 1.7 : 1);
    }
  }
  chord(steps: number[], gap = 0.09, vol = 0.22) { const t = this.ctx?.currentTime ?? 0; steps.forEach((s, i) => this.pluck(this.hz(s), t + i * gap, vol)); }
  good() { this.chord([0, 2, 4, 7]); }
  soft() { this.chord([2], 0, 0.12); }
  low() { this.chord([1, 0], 0.2, 0.14); }
  private burst(freq: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', slide = 1) {
    const c = this.ctx; if (!c) return; const len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.frequency.linearRampToValueAtTime(freq * slide, c.currentTime + dur);
    const g = c.createGain(); g.gain.value = vol; s.connect(f).connect(g); g.connect(this.out); g.connect(this.echo); s.start();
  }
  /** A struck bell: a few pure tones that fade at different speeds. */
  bell(freq: number, vol = 0.2) {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    [[0.5, 0.5, 3.6], [1, 1, 2.8], [1.19, 0.55, 2.2], [1.5, 0.35, 1.7], [2, 0.5, 1.3], [2.74, 0.25, 0.8]].forEach(([k, v, len]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = freq * k; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(); o.stop(t + len); });
  }
  clonk() { this.burst(260, 0.16, 1.1, 'bandpass', 0.6); this.burst(140, 0.2, 0.9, 'lowpass'); }
  splash() { this.burst(700, 0.7, 0.4, 'bandpass', 0.4); this.burst(2600, 0.5, 0.12, 'highpass'); }
  step() { this.burst(300 + Math.random() * 200, 0.08, 0.07, 'lowpass'); }
  thud() { this.burst(120, 0.45, 0.8, 'lowpass'); }
  whoosh() { this.burst(500, 0.6, 0.25, 'bandpass', 3); }
  twang() { this.pluck(110, 0, 0.35); this.burst(1200, 0.25, 0.12, 'bandpass', 2); }
  thunder() { this.burst(90, 2.6, 1.2, 'lowpass', 0.4); }
}
