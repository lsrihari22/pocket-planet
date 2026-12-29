const Snd = {
  ctx: null, on: true, last: 0,
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; const l = c.createDynamicsCompressor(); l.threshold.value = -14; this.out.connect(l).connect(c.destination);
    const e = this.echo = c.createDelay(1), f = c.createGain(), w = c.createGain(); e.delayTime.value = .37; f.gain.value = .42; w.gain.value = .5; e.connect(f).connect(e); e.connect(w).connect(this.out);
    const brush = (type, freq) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; k.type = type; k.frequency.value = freq; g.gain.value = 0; s.connect(k).connect(g).connect(this.out); s.start(); return g; };
    this.earth = brush('lowpass', 150); this.water = brush('bandpass', 900);
    for (const [m, v] of [[45, .03], [52, .022], [57, .015]]) { const o = c.createOscillator(), g = c.createGain(), q = c.createOscillator(), qg = c.createGain(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.value = v; q.frequency.value = rnd(.13, .05); qg.gain.value = v * .7; q.connect(qg).connect(g.gain); o.connect(g).connect(this.out); o.start(); q.start(); }
  },
  mute(m) { this.on = !m; this.out?.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .05); },
  tone(m, at, dur, vel, type = 'sine', wet = true, to = 0) { const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), f = 440 * 2 ** ((m - 69) / 12); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(g).connect(this.out); if (wet) g.connect(this.echo); o.start(t); o.stop(t + dur + .02); },
  hiss(at, dur, f, vel, type = 'bandpass', to = f) { const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.0005, t + dur); s.connect(b).connect(g).connect(this.out); s.start(t, rnd(1)); s.stop(t + dur + .02); },
  // Every new thing plays a note, so a busy planet hums a tune of its own.
  birth(type, height) { const c = this.ctx; if (!c || c.state !== 'running' || c.currentTime - this.last < .085) return; this.last = c.currentTime; const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], m = scale[clamp(Math.round((height + 1) * 5.5 + rnd(1.5, -1.5)), 0, 11)]; if (GREEN.includes(type) || type === 'flower') this.tone(m, 0, .5, .05); else { this.tone(m - 12, 0, .3, .1, 'triangle'); this.tone(m, .02, .6, .04); } },
  first() { if (this.ctx) [69, 72, 76, 81].forEach((m, i) => this.tone(m, i * .1, 1.1, .08, 'triangle')); },
  brush(kind) { if (!this.ctx) return; const t = this.ctx.currentTime; this.earth.gain.setTargetAtTime(kind === 'raise' ? .7 : 0, t, .06); this.water.gain.setTargetAtTime(kind === 'sea' ? .16 : 0, t, .06); },
  boom() { if (!this.ctx) return; this.hiss(0, 1.4, 700, 1, 'lowpass', 60); this.tone(33, 0, 1.1, .6, 'sine', false, 24); },
  fall() { if (this.ctx) this.tone(96, 0, .8, .05, 'sine', false, 260); },
  roar() { if (!this.ctx) return; this.hiss(0, 5, 260, .8, 'lowpass', 1500); [57, 64, 69, 76, 81].forEach((m, i) => this.tone(m, i * .28, 2, .07, 'triangle')); },
};
