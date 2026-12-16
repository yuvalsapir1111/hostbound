// PARAXITICAL — synthesized sound: wet gore, telekinesis, bells, choir drones. No audio files needed.
let ctx = null, master = null, sfxBus = null, musicBus = null, verb = null, noiseBuf = null;
export const AUDIO = { volume: 0.8, music: 0.55, sfx: 0.9, muted: false };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = AUDIO.volume; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  comp.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = AUDIO.sfx; sfxBus.connect(comp);
  musicBus = ctx.createGain(); musicBus.gain.value = AUDIO.music; musicBus.connect(comp);
  // reverb (generated impulse) for cathedral space
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.35; verb.connect(vg); vg.connect(comp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
}
export function setVolumes() {
  if (!ctx) return;
  master.gain.value = AUDIO.muted ? 0 : AUDIO.volume;
  sfxBus.gain.value = AUDIO.sfx; musicBus.gain.value = AUDIO.music;
}

const now = () => ctx.currentTime;
function env(g, t, a, peak, d, sustain = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sustain), t + a + d);
}
function noise(dur, filterType, freq, q, peak, opts = {}) {
  if (!ctx || (AUDIO.hush > 0 && !opts.force)) return; // the title's background fight makes no sound
  const t = now() + (opts.delay || 0);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.playbackRate.value = opts.rate || 1;
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
  const g = ctx.createGain(); env(g, t, opts.attack || 0.004, peak, dur);
  src.connect(f); f.connect(g); g.connect(sfxBus);
  if (opts.verb) g.connect(verb);
  src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.1);
}
function tone(freq, dur, type, peak, opts = {}) {
  if (!ctx || (AUDIO.hush > 0 && opts.bus !== 'music' && !opts.force)) return;
  const t = now() + (opts.delay || 0);
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
  const g = ctx.createGain(); env(g, t, opts.attack || 0.005, peak, dur);
  let node = o;
  if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
  node.connect(g); g.connect(opts.bus === 'music' ? musicBus : sfxBus);
  if (opts.verb) g.connect(verb);
  o.start(t); o.stop(t + dur + 0.1);
}
function bellTone(base, peak, dur, delay = 0) {
  // inharmonic partials for a cracked church bell
  const parts = [[1, 1], [2.0, 0.6], [2.4, 0.45], [3.0, 0.3], [4.2, 0.22], [5.4, 0.15]];
  for (const [m, a] of parts) tone(base * m * (1 + (Math.random() - 0.5) * 0.004), dur * (1.1 - m * 0.1), 'sine', peak * a, { verb: true, delay, attack: 0.003 });
}
const rnd = (a, b) => a + Math.random() * (b - a);

export const SFX = {
  ui() { noise(0.05, 'bandpass', 2400, 3, 0.15); tone(420, 0.08, 'triangle', 0.08); },
  hover() { tone(880, 0.04, 'sine', 0.03); },
  coin() { tone(1200, 0.12, 'triangle', 0.1); tone(1800, 0.18, 'sine', 0.06, { delay: 0.05 }); },
  deny() { tone(140, 0.2, 'sawtooth', 0.1, { lp: 600 }); },
  swing() { noise(0.16, 'bandpass', 1400, 1.2, 0.18, { sweep: 500, attack: 0.02 }); },
  hit(armored) {
    noise(0.12, 'lowpass', 1200, 1, 0.5);
    tone(rnd(70, 95), 0.14, 'sine', 0.5, { slide: 40 });
    if (armored) { tone(rnd(1400, 2200), 0.25, 'square', 0.05, { lp: 4000 }); tone(rnd(2600, 3400), 0.3, 'sine', 0.06); }
  },
  splatter(k = 1) {
    noise(0.35 * k + 0.1, 'lowpass', 900, 2, 0.45 * k + 0.15, { rate: 0.6 });
    noise(0.2, 'bandpass', 380, 4, 0.3 * k, { delay: 0.04 });
    for (let i = 0; i < 3; i++) noise(0.08, 'bandpass', rnd(500, 1400), 6, 0.12 * k, { delay: 0.05 + i * rnd(0.04, 0.09) });
  },
  crunch(k = 1) {
    noise(0.18, 'highpass', 900, 1, 0.4 * k);
    tone(rnd(55, 75), 0.22, 'sine', 0.6 * k, { slide: 30 });
    for (let i = 0; i < 4; i++) noise(0.03, 'bandpass', rnd(1500, 3000), 5, 0.2 * k, { delay: i * 0.025 });
  },
  thud(k = 1) { tone(rnd(48, 62), 0.3, 'sine', 0.7 * k, { slide: 28 }); noise(0.2, 'lowpass', 400, 1, 0.4 * k); },
  grab() { tone(110, 0.6, 'sawtooth', 0.12, { lp: 500, slide: 220 }); noise(0.5, 'bandpass', 700, 8, 0.12, { sweep: 1600, attack: 0.08 }); tone(55, 0.5, 'sine', 0.25); },
  hurl() { noise(0.35, 'bandpass', 600, 2, 0.35, { sweep: 2600, attack: 0.01 }); tone(90, 0.3, 'sawtooth', 0.12, { lp: 700, slide: 300 }); },
  rip() {
    noise(0.28, 'bandpass', 900, 3, 0.45, { sweep: 300 });
    noise(0.18, 'lowpass', 600, 1, 0.3, { delay: 0.12, rate: 0.5 });
    tone(rnd(80, 110), 0.2, 'sawtooth', 0.1, { lp: 400, slide: 50 });
  },
  slam() { tone(38, 0.6, 'sine', 0.9, { slide: 22 }); noise(0.5, 'lowpass', 500, 1, 0.6); noise(0.25, 'highpass', 2000, 1, 0.15, { delay: 0.04 }); },
  vortex(dur) {
    if (!ctx) return;
    const t = now();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6; f.frequency.value = 300;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 7; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(f.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.3); g.gain.setValueAtTime(0.5, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(sfxBus); g.connect(verb);
    src.start(t); src.stop(t + dur + 0.1); lfo.start(t); lfo.stop(t + dur + 0.1);
    tone(45, dur, 'sawtooth', 0.15, { lp: 200 });
  },
  sever() { noise(0.25, 'highpass', 3000, 1, 0.35, { sweep: 9000 }); tone(2400, 0.35, 'sine', 0.08, { slide: 600, verb: true }); noise(0.3, 'lowpass', 700, 1, 0.3, { delay: 0.05 }); },
  squelch(k = 1) { noise(0.09, 'bandpass', rnd(250, 500), 6, 0.28 * k); tone(rnd(70, 110), 0.14, 'sine', 0.3 * k, { slide: 40 }); },
  saw() { noise(0.09, 'bandpass', rnd(1800, 2600), 3, 0.2, { sweep: 900 }); noise(0.07, 'lowpass', 600, 1, 0.18, { delay: 0.03 }); },
  boil() { for (let i = 0; i < 10; i++) noise(0.06, 'bandpass', rnd(200, 600), 10, 0.15, { delay: i * rnd(0.06, 0.15) }); },
  puppet() { tone(220, 0.8, 'sine', 0.1, { verb: true }); tone(330, 0.8, 'sine', 0.08, { verb: true, delay: 0.1 }); tone(277, 0.9, 'sine', 0.06, { verb: true, delay: 0.2 }); },
  fizzle() { noise(0.15, 'bandpass', 3000, 4, 0.1, { sweep: 600 }); },
  bell(k = 1) { bellTone(rnd(95, 110), 0.4 * k, 4.5); tone(48, 1.2, 'sine', 0.3 * k); },
  clink() { tone(rnd(2200, 3200), 0.18, 'square', 0.05, { lp: 5000 }); tone(rnd(1600, 2000), 0.3, 'sine', 0.06); },
  heartbeat(k = 1) { tone(52, 0.18, 'sine', 0.45 * k, { slide: 38 }); tone(48, 0.2, 'sine', 0.35 * k, { slide: 34, delay: 0.17 }); },
  // gamble: reel ticks, the house paying out, the house taking it all
  tick(k = 1) { tone(rnd(1400, 1700), 0.035, 'square', 0.035 * k, { lp: 3800 }); noise(0.025, 'highpass', 4500, 1, 0.06 * k); },
  thunk() { tone(70, 0.35, 'sine', 0.5, { slide: 40 }); noise(0.12, 'lowpass', 900, 1, 0.35); tone(1900, 0.25, 'triangle', 0.05, { delay: 0.02 }); },
  jackpot(k = 1) {
    const root = [196, 220, 261.6][Math.min(2, Math.max(0, Math.round(k) - 1))] || 196;
    bellTone(root, 0.24, 4); bellTone(root * 1.26, 0.18, 4, 0.09); bellTone(root * 1.5, 0.18, 4, 0.18); bellTone(root * 2, 0.2, 5, 0.27);
    tone(root / 2, 2.4, 'sawtooth', 0.1, { lp: 600, attack: 0.05, verb: true });
    for (let i = 0; i < 6 + k * 4; i++) tone(rnd(1800, 3400), 0.14, 'triangle', 0.045, { delay: 0.32 + i * 0.05 });
  },
  pour(k = 1) { for (let i = 0; i < 3; i++) tone(rnd(2000, 3400), 0.12, i % 2 ? 'sine' : 'triangle', 0.05 * k, { delay: i * rnd(0.02, 0.05) }); },
  houseWins() { tone(196, 1.6, 'sawtooth', 0.12, { lp: 700, slide: 92 }); tone(147, 1.8, 'sawtooth', 0.1, { lp: 500, slide: 70, delay: 0.15 }); bellTone(73, 0.3, 5, 0.25); noise(0.8, 'lowpass', 500, 1, 0.25, { delay: 0.1 }); },
  hymn() { for (const f of [146.8, 174.6, 220, 293.7]) tone(f, 2.2, 'sawtooth', 0.06, { lp: 900, verb: true, attack: 0.4 }); },
  chomp() { for (let i = 0; i < 4; i++) { noise(0.12, 'lowpass', 500, 2, 0.4, { delay: i * 0.28, rate: 0.5 }); tone(60, 0.12, 'sine', 0.4, { delay: i * 0.28 }); } },
  bow() { noise(0.12, 'bandpass', 900, 4, 0.15, { sweep: 300 }); tone(180, 0.1, 'triangle', 0.08); },
  bossRoar() { tone(55, 2.2, 'sawtooth', 0.35, { lp: 400, slide: 38, attack: 0.2 }); tone(82, 2, 'sawtooth', 0.2, { lp: 300, slide: 60, attack: 0.3 }); noise(2, 'lowpass', 300, 1, 0.3, { attack: 0.4 }); bellTone(73, 0.25, 6, 0.3); },
  bossDeath() { for (let i = 0; i < 4; i++) { this.splatter(1); } tone(40, 3, 'sawtooth', 0.4, { lp: 300, slide: 20 }); bellTone(65, 0.5, 7, 0.2); },
  hostDeath() { tone(110, 2.5, 'sine', 0.3, { slide: 40, verb: true }); noise(1.2, 'lowpass', 400, 1, 0.3); },
  victory() { bellTone(130.8, 0.3, 5); bellTone(196, 0.2, 5, 0.4); tone(65.4, 3, 'sawtooth', 0.12, { lp: 400, attack: 0.5, verb: true }); },
  possess() {
    noise(1.4, 'bandpass', 400, 6, 0.4, { sweep: 2400, attack: 0.3, verb: true });
    for (let i = 0; i < 6; i++) noise(0.1, 'lowpass', 500, 3, 0.3, { delay: 0.6 + i * 0.12, rate: 0.6 });
    tone(55, 2.2, 'sawtooth', 0.2, { lp: 300, verb: true, attack: 0.6 });
  },
  whisper() {
    for (let i = 0; i < 3; i++) noise(rnd(0.6, 1.2), 'bandpass', rnd(1800, 3200), 8, 0.08, { delay: i * 0.2, attack: 0.2, verb: true });
  },
  lord() {
    tone(41, 1.8, 'sawtooth', 0.25, { lp: 220, attack: 0.15, verb: true });
    tone(61.7, 1.6, 'sawtooth', 0.15, { lp: 260, attack: 0.2, verb: true });
    noise(1.5, 'bandpass', 300, 3, 0.2, { attack: 0.2, verb: true });
  },
  tithe() { bellTone(523, 0.12, 2.5); tone(1046, 0.6, 'sine', 0.05, { delay: 0.1, verb: true }); },
  torment() { for (let i = 0; i < 6; i++) tone(rnd(80, 300), 3, 'sawtooth', 0.08, { lp: 800, slide: rnd(40, 80), delay: i * 0.3, verb: true }); noise(4, 'bandpass', 900, 2, 0.2, { attack: 1, verb: true }); },
};
// the title screen's background fight is silent: while it runs (AUDIO.hush > 0) every effect is skipped
for (const k of Object.keys(SFX)) { const f = SFX[k]; if (typeof f === 'function') SFX[k] = function (...a) { if (AUDIO.hush > 0) return; return f.apply(this, a); }; }

// ---------- Music: drone + choir + bells; drums in battle ----------
const music = { mode: null, nodes: [], timer: null };
export function playMusic(mode) {
  if (!ctx || music.mode === mode) return;
  stopMusic();
  music.mode = mode;
  const t = now();
  const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(1, t + 3);
  out.connect(musicBus); out.connect(verb);
  music.out = out;
  const root = { menu: 55, town: 61.7, battle: 55, boss: 49, torment: 46.2 }[mode] || 55;
  // drone
  for (const [m, type, g] of [[1, 'sawtooth', 0.06], [1.5, 'sawtooth', 0.035], [2, 'triangle', 0.04], [1.003, 'sawtooth', 0.05]]) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = root * m;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mode === 'battle' || mode === 'boss' ? 520 : 340;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.1; const lg = ctx.createGain(); lg.gain.value = 140; lfo.connect(lg); lg.connect(f.frequency);
    const gg = ctx.createGain(); gg.gain.value = g;
    o.connect(f); f.connect(gg); gg.connect(out);
    o.start(); lfo.start();
    music.nodes.push(o, lfo);
  }
  // choir pad: slowly changing minor chords
  const chords = [[0, 3, 7, 12], [-2, 3, 5, 10], [-4, 0, 3, 8], [-5, 2, 7, 10]];
  let ci = 0, beat = 0;
  const step = () => {
    if (music.mode !== mode) return;
    const tt = now();
    if (beat % 16 === 0) {
      const ch = chords[ci++ % chords.length];
      for (const s of ch) {
        const f = root * 4 * Math.pow(2, s / 12);
        for (const det of [-3, 3]) {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
          const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 800; fl.Q.value = 1.2;
          const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.012, tt + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, tt + 7.5);
          o.connect(fl); fl.connect(g); g.connect(out);
          o.start(tt); o.stop(tt + 7.6);
        }
      }
      if (mode !== 'battle' && Math.random() < 0.5) bellTone(root * 2, 0.06, 6);
    }
    if (mode === 'battle' || mode === 'boss') {
      // war drums: heavy, uneven
      const pat = mode === 'boss' ? [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1] : [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0];
      if (pat[beat % 16]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, tt); o.frequency.exponentialRampToValueAtTime(38, tt + 0.25);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.55, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.45);
        o.connect(g); g.connect(out); o.start(tt); o.stop(tt + 0.5);
        const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
        const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, tt); g2.gain.exponentialRampToValueAtTime(0.2, tt + 0.005); g2.gain.exponentialRampToValueAtTime(0.0001, tt + 0.2);
        s.connect(f); f.connect(g2); g2.connect(out); s.start(tt, Math.random()); s.stop(tt + 0.25);
      }
      if (beat % 8 === 6) { // chains / metal
        const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5000;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.04, tt + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.12);
        s.connect(f); f.connect(g); g.connect(out); s.start(tt, Math.random()); s.stop(tt + 0.15);
      }
    }
    beat++;
  };
  const bpm = mode === 'boss' ? 92 : mode === 'battle' ? 80 : 50;
  music.timer = setInterval(step, 60000 / bpm / 2);
  step();
}
export function stopMusic() {
  if (!ctx) return;
  clearInterval(music.timer);
  const t = now();
  if (music.out) { music.out.gain.cancelScheduledValues(t); music.out.gain.setValueAtTime(music.out.gain.value, t); music.out.gain.exponentialRampToValueAtTime(0.0001, t + 1.2); }
  const nodes = music.nodes;
  setTimeout(() => { for (const n of nodes) { try { n.stop(); } catch (e) { } } }, 1400);
  music.nodes = []; music.mode = null; music.out = null;
}
