import type { Rarity, Status } from '../sim/types';

/** Every sound is synthesized here. Nothing plays until the first tap, as phones require. */
let ctx: AudioContext | null = null;
let sfx: GainNode, music: GainNode, echo: DelayNode;
let soundOn = true, musicOn = true;
type Mood = 'castle' | 'duel' | 'hush';
let mood: Mood = 'castle';

export function wake(): void {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    const out = ctx.createDynamicsCompressor();
    out.threshold.value = -14;
    out.connect(ctx.destination);
    sfx = ctx.createGain(); music = ctx.createGain();
    echo = ctx.createDelay(1); echo.delayTime.value = 0.27;
    const back = ctx.createGain(), soft = ctx.createBiquadFilter();
    back.gain.value = 0.36; soft.type = 'lowpass'; soft.frequency.value = 1900;
    echo.connect(soft); soft.connect(back); back.connect(echo); back.connect(out);
    sfx.connect(out); music.connect(out);
    apply();
    step = 0; next = ctx.currentTime + 0.1;
    setInterval(schedule, 120);
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
}
function apply(): void {
  if (!ctx) return;
  sfx.gain.setTargetAtTime(soundOn ? 0.5 : 0, ctx.currentTime, 0.03);
  music.gain.setTargetAtTime(musicOn ? 0.3 : 0, ctx.currentTime, 0.2);
}
export function setAudio(sound: boolean, tune: boolean): void { soundOn = sound; musicOn = tune; apply(); }
export function setMood(m: Mood): void { mood = m; }
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else void ctx.resume().catch(() => undefined); });

interface Note { f: number; t?: number; len?: number; v?: number; type?: OscillatorType; to?: number; wet?: number; bus?: 'sfx' | 'music'; attack?: number }
function tone({ f, t = 0, len = 0.2, v = 0.3, type = 'triangle', to, wet = 0, bus = 'sfx', attack = 0.004 }: Note): void {
  if (!ctx || (bus === 'sfx' ? !soundOn : !musicOn)) return;
  const at = (bus === 'music' ? 0 : ctx.currentTime) + t;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g); g.connect(bus === 'sfx' ? sfx : music);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet * (bus === 'sfx' ? 0.5 : 0.3); g.connect(w); w.connect(echo); }
  o.start(at); o.stop(at + len + 0.05);
}
let hiss: AudioBuffer | null = null;
function noise(len: number, v: number, from: number, to: number, type: BiquadFilterType = 'bandpass', t = 0, q = 1): void {
  if (!ctx || !soundOn) return;
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = ctx.currentTime + t;
  s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f); f.connect(g); g.connect(sfx); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.02);
}
/** D minor pentatonic, climbing. Combos walk up this ladder. */
const SCALE = [0, 3, 5, 7, 10];
const deg = (n: number, base = 293.66) => base * 2 ** ((SCALE[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5)) / 12);

export const play = {
  tap: () => { tone({ f: 520, to: 700, len: 0.06, v: 0.16 }); noise(0.03, 0.08, 3000, 2000); },
  back: () => tone({ f: 460, to: 300, len: 0.08, v: 0.14 }),
  place: () => { tone({ f: 392, len: 0.12, v: 0.2 }); tone({ f: 587, t: 0.05, len: 0.18, v: 0.18, wet: 0.5 }); },
  no: () => { tone({ f: 170, to: 130, len: 0.14, v: 0.2, type: 'square' }); },
  cast: (mine: boolean) => { noise(0.28, 0.2, 500, 3400, 'bandpass', 0, 2); tone({ f: mine ? 294 : 220, to: mine ? 587 : 440, len: 0.24, v: 0.16, type: 'sawtooth', wet: 0.4 }); },
  pet: () => { tone({ f: 660, to: 880, len: 0.07, v: 0.18, type: 'square' }); tone({ f: 880, to: 700, t: 0.08, len: 0.08, v: 0.14, type: 'square' }); },
  hit: (n: number) => { const s = Math.min(1, n / 22); noise(0.1 + s * 0.16, 0.25 + s * 0.4, 1500 - s * 700, 120, 'lowpass'); tone({ f: 190 - s * 90, to: 45, len: 0.12 + s * 0.24, v: 0.3 + s * 0.4, type: 'sine' }); },
  ward: () => { tone({ f: 1250, to: 900, len: 0.12, v: 0.12, type: 'square', wet: 0.4 }); noise(0.05, 0.14, 5000, 3000); },
  status: (s: Status) => {
    if (s === 'burn') noise(0.22, 0.24, 900, 2600, 'bandpass', 0, 1.2);
    if (s === 'frost') { tone({ f: 1760, len: 0.2, v: 0.1, type: 'sine', wet: 0.8 }); tone({ f: 2217, t: 0.04, len: 0.2, v: 0.08, type: 'sine', wet: 0.8 }); }
    if (s === 'hex') tone({ f: 330, to: 233, len: 0.22, v: 0.15, type: 'sawtooth', wet: 0.5 });
    if (s === 'ward') { tone({ f: 440, len: 0.16, v: 0.13, type: 'square' }); tone({ f: 660, t: 0.03, len: 0.2, v: 0.1, wet: 0.5 }); }
    if (s === 'power') tone({ f: 392, to: 784, len: 0.18, v: 0.16, wet: 0.4 });
    if (s === 'thorns') noise(0.08, 0.26, 4200, 1800, 'highpass');
  },
  /** One step of a chain: higher and brighter each time, with a chord at the milestones. */
  combo: (n: number) => {
    const k = Math.min(n, 18);
    tone({ f: deg(k), len: 0.22, v: 0.2, wet: 0.5 }); tone({ f: deg(k) * 2, len: 0.12, v: 0.06 + k * 0.004, type: 'square' });
    if (n % 5 === 0) for (const i of [0, 2, 4]) tone({ f: deg(k + i), t: 0.03 * i, len: 0.5, v: 0.17, wet: 0.8 });
  },
  freeze: () => { for (let i = 0; i < 5; i++) tone({ f: 2400 - i * 320, t: i * 0.03, len: 0.24, v: 0.12, type: 'sine', wet: 0.8 }); noise(0.3, 0.3, 6000, 900, 'highpass'); },
  heal: () => { for (const [i, d] of [5, 7, 9].entries()) tone({ f: deg(d), t: i * 0.05, len: 0.3, v: 0.12, type: 'sine', wet: 0.6 }); },
  magic: (up: boolean) => { tone({ f: up ? 880 : 700, to: up ? 1320 : 440, len: 0.16, v: 0.1, type: 'sine', wet: 0.7 }); },
  /** A guard going off: a wooden clack and a bright answer. */
  spring: () => { noise(0.08, 0.5, 900, 300, 'lowpass'); tone({ f: 180, to: 90, len: 0.14, v: 0.4, type: 'square' }); for (const d of [7, 9, 12]) tone({ f: deg(d), t: 0.06, len: 0.5, v: 0.12, wet: 0.8 }); },
  coins: () => { for (let i = 0; i < 4; i++) tone({ f: 1200 + i * 180, t: i * 0.05, len: 0.09, v: 0.08, type: 'square' }); },
  poof: () => { noise(0.34, 0.34, 1400, 200, 'lowpass'); tone({ f: 620, to: 140, len: 0.3, v: 0.16 }); },
  dark: () => { tone({ f: 73, len: 1.1, v: 0.4, type: 'sawtooth', to: 55 }); tone({ f: 78, len: 1.1, v: 0.24, type: 'sawtooth', to: 58 }); },
  win: () => { [0, 2, 4, 5, 7, 9].forEach((d, i) => tone({ f: deg(d), t: i * 0.09, len: 0.6, v: 0.22, wet: 0.7 })); for (const d of [5, 7, 9]) tone({ f: deg(d), t: 0.62, len: 1.4, v: 0.15, wet: 0.7 }); },
  lose: () => { [5, 4, 2, 0].forEach((d, i) => tone({ f: deg(d, 220), t: i * 0.17, len: 0.6, v: 0.2, wet: 0.7 })); },
  reveal: (r: Rarity) => {
    const n = r === 'singular' ? 14 : r === 'strange' ? 9 : 6;
    for (let i = 0; i < n; i++) tone({ f: deg(i + 2), t: i * 0.07, len: 0.5, v: 0.13, type: 'sine', wet: 0.9 });
    for (const d of r === 'plain' ? [5, 7] : [5, 7, 9, 12]) tone({ f: deg(d), t: n * 0.07, len: 2, v: 0.13, wet: 0.9 });
    if (r !== 'plain') noise(1, 0.12, 700, 7000, 'bandpass', 0, 2);
  },
};

// ---- music: a slow music box over a low hum. It never repeats exactly, and it never insists.
let step = 0, next = 0;
const CHORDS = [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-2, 2, 5]] as const;
function schedule(): void {
  if (!ctx || ctx.state !== 'running') return;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  const beat = mood === 'duel' ? 0.25 : 0.36;
  while (next < ctx.currentTime + 0.5) {
    if (musicOn) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, ch = CHORDS[bar]!;
      const f = (semi: number, o: number) => 146.83 * 2 ** (semi / 12 + o);
      if (s === 0) for (const c of ch) tone({ bus: 'music', f: f(c, 0), t: next, len: beat * 16, v: 0.09, type: 'sine', attack: 0.8 });
      if (s === 0 || (mood === 'duel' && s % 4 === 0) || (mood === 'duel' && s === 14)) tone({ bus: 'music', f: f(ch[0], -1), t: next, len: mood === 'duel' ? 0.22 : 1.6, v: mood === 'duel' ? 0.34 : 0.22, type: 'triangle' });
      const chance = mood === 'hush' ? 0.14 : mood === 'duel' ? 0.5 : 0.36;
      if ((s % 2 === 0 || mood === 'duel') && Math.random() < chance) tone({ bus: 'music', f: f(ch[Math.floor(Math.random() * 3)]!, 2 + (Math.random() < 0.3 ? 1 : 0)), t: next, len: 1, v: 0.13, type: 'sine', wet: 0.8 });
    }
    step++;
    next += beat;
  }
}
