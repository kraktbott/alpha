import type { WandParts } from '../content/wands';
import { rng } from '../sim/rng';
import type { Rarity, Status } from '../sim/types';
import { Paint, type Mask, type Pt } from './paint';
import { INK, RAMPS as R, type RampName } from './palette';

/** The portrait: 44 x 116, tip at the top. Drawn from the same facts as the magic, so a wand looks like what it does. */
export const WAND = { w: 44, h: 116 } as const;

const STEM_RAMP: Record<string, RampName> = { thorn: 'wood', bone: 'wax', glass: 'ice', drift: 'stone', root: 'umber', icicle: 'ice', brass: 'gold', chair: 'wood' };
export const THEME_RAMP: Record<Status, RampName> = { burn: 'gold', frost: 'ice', hex: 'rose', ward: 'night', power: 'gold', thorns: 'moss' };

export interface WandLook { stem: string; theme: Status; charms: (Status | null)[]; rarity: Rarity; look: number }
export const lookOf = (p: WandParts, rarity: Rarity): WandLook => ({
  stem: p.stem.id, theme: p.flame.theme, rarity, look: p.look,
  charms: p.habits.map((h) => (['burn', 'frost', 'hex', 'ward', 'power', 'thorns'].includes(h.then) ? (h.then as Status) : null)),
});

function tip(p: Paint, theme: Status, x: number, y: number, beat: number, s: number): void {
  const ramp = THEME_RAMP[theme], C = R[ramp], b = [0, 1, 0, -1][beat % 4]!;
  switch (theme) {
    case 'burn':
      p.flat(R.gold[2], (m) => m.blob([[x - 5 * s, y - 3 * s], [x - 3 * s, y - 10 * s], [x + b, y - 19 * s - Math.abs(b)], [x + 3.4 * s, y - 10 * s], [x + 5.4 * s, y - 3 * s], [x, y + 2 * s]]));
      p.flat(R.gold[4], (m) => m.blob([[x - 3.4 * s, y - 2.6 * s], [x - 1.8 * s, y - 8 * s], [x + b * 0.7, y - 14 * s], [x + 2.4 * s, y - 8 * s], [x + 3.8 * s, y - 2.6 * s], [x, y + 1.2 * s]]));
      p.flat(R.gold[6], (m) => m.oval(x, y - 3.2 * s, 1.9 * s, 3.4 * s));
      return;
    case 'frost':
      p.part('ice', (m) => m.poly([[x, y - 18 * s], [x + 3.6 * s, y - 9 * s], [x + 2 * s, y + 1], [x - 2 * s, y + 1], [x - 3.6 * s, y - 9 * s]]), { base: 4, round: 2.4, contrast: 1.8 });
      p.part('ice', (m) => m.poly([[x - 2 * s, y], [x - 8 * s, y - 10 * s], [x - 4 * s, y - 6.6 * s]]).poly([[x + 2 * s, y], [x + 8 * s, y - 10 * s], [x + 4 * s, y - 6.6 * s]]), { base: 3, round: 1.5, contrast: 1.6 });
      p.flat(R.ice[5], (m) => m.stroke([[x - 0.8, y - 13 * s], [x - 0.8, y - 5 * s]], 0.5));
      return;
    case 'hex':
      p.part('rose', (m) => m.blob([[x - 7 * s, y - 7 * s], [x, y - 13 * s], [x + 7 * s, y - 7 * s], [x, y - 1.4 * s]]), { base: 4, round: 3, contrast: 1.4 });
      p.flat(R.wax[4], (m) => m.oval(x, y - 7 * s, 4 * s, 3.2 * s)).flat(R.rose[2], (m) => m.oval(x + b * 0.8, y - 7 * s, 2.3 * s, 2.7 * s)).flat(INK, (m) => m.oval(x + b * 0.8, y - 7 * s, 1.1 * s, 1.9 * s));
      p.flat(C[3]!, (m) => { for (const k of [-1, 0, 1]) m.stroke([[x + k * 3.4 * s, y - 12.4 * s + Math.abs(k) * 1.4], [x + k * 5 * s, y - 16 * s + Math.abs(k) * 1.6]], 0.6); });
      return;
    case 'ward':
      p.part('stone', (m) => m.poly([[x - 5 * s, y - 13 * s], [x + 5 * s, y - 13 * s], [x + 6 * s, y], [x - 6 * s, y]]), { base: 2, round: 1 });
      p.flat(R.night[5], (m) => m.rect(x - 3.6 * s, y - 11.4 * s, 7.4 * s, 10 * s)).flat(R.night[7], (m) => m.oval(x, y - 5.4 * s, 2.3 * s, 3.6 * s + (beat % 2)));
      p.flat(R.stone[2], (m) => m.rect(x - 0.5, y - 12 * s, 1, 11 * s));
      p.part('stone', (m) => m.poly([[x - 7 * s, y - 12.6 * s], [x, y - 19 * s], [x + 7 * s, y - 12.6 * s]]), { base: 3, round: 2, contrast: 1.6 });
      return;
    case 'power': {
      const star = (r0: number, r1: number) => (m: Mask) => m.poly(Array.from({ length: 10 }, (_, i): Pt => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? r1 : r0; return [x + Math.cos(a) * r, y - 8 * s + Math.sin(a) * r]; }));
      p.part('gold', star((9 + Math.abs(b) * 0.6) * s, 4 * s), { base: 5, round: 3, contrast: 1.6 });
      p.flat(R.gold[6], star(4.6 * s, 2 * s));
      return;
    }
    case 'thorns':
      p.part('moss', (m) => m.poly([[x - 1, y], [x - 8 * s, y - 5 * s], [x - 7 * s, y - 11 * s], [x - 2 * s, y - 5 * s]]).poly([[x + 1, y], [x + 8 * s, y - 5 * s], [x + 7 * s, y - 11 * s], [x + 2 * s, y - 5 * s]]), { base: 3, round: 2, contrast: 1.6 });
      p.part('rose', (m) => m.blob([[x, y - 16 * s], [x + 4 * s, y - 10 * s], [x + 3 * s, y - 4 * s], [x, y - 1.6 * s], [x - 3 * s, y - 4 * s], [x - 4 * s, y - 10 * s]]), { base: 3, round: 3, contrast: 1.7, folds: [{ by: -1, shape: (m) => m.stroke([[x - 1, y - 12 * s], [x + 1.4 * s, y - 8 * s], [x - 1, y - 4 * s]], 0.6) }] });
  }
}

export function drawWand(look: WandLook, beat = 0): Paint {
  const p = new Paint(WAND.w, WAND.h), r = rng(look.look);
  const f = () => (r() % 1000) / 1000;
  const ramp = STEM_RAMP[look.stem]!, C = R[ramp];
  const straight = look.stem === 'brass' || look.stem === 'chair' || look.stem === 'icicle';
  const bend = straight ? 0 : (f() - 0.5) * 13, wave = straight ? 0 : (look.stem === 'root' ? 5 : 2.6) * (0.4 + f()), waves = 1 + (r() % 3), phase = f() * 6;
  const top = 24, bottom = 112;
  const at = (t: number): Pt => [22 + bend * Math.sin(t * Math.PI) + wave * Math.sin(phase + t * waves * Math.PI * 2) * (1 - t * 0.6) * Math.min(1, t * 4), top + (bottom - top) * t];
  const path = (a: number, b: number, n = 12) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));

  // Oddities that sit behind the stem
  if (look.stem === 'thorn') p.part('wood', (m) => { for (let i = 0; i < 6; i++) { const t = 0.08 + i * 0.1, [x, y] = at(t), s = i % 2 ? 1 : -1; m.poly([[x, y - 2], [x + s * (6 + f() * 3), y - 4 - f() * 3], [x, y + 2.4]]); } }, { base: 3, round: 1.4 });
  if (look.stem === 'root') p.part('umber', (m) => { for (let i = 0; i < 5; i++) { const t = 0.5 + i * 0.1, [x, y] = at(t), s = i % 2 ? 1 : -1; m.stroke([[x, y], [x + s * 5, y + 3], [x + s * (7 + f() * 4), y + 9 + f() * 5]], 1.3, 0.5); } }, { base: 2, round: 1.4 });
  if (look.stem === 'drift') p.part('stone', (m) => { const [x, y] = at(0.28); m.stroke([[x, y], [x + 6, y - 5], [x + 7, y - 11]], 1.8, 0.9); }, { base: 3, round: 1.6 });

  // Stem
  if (look.stem === 'chair') p.part('wood', (m) => { m.stroke(path(0, 1), 2.4, 2.8); for (const [t, w, h] of [[0.06, 4, 2], [0.2, 5, 5], [0.31, 3.8, 1.4], [0.48, 4.6, 9], [0.63, 3.8, 1.4], [0.8, 5.4, 6], [0.95, 4.2, 3]] as const) m.oval(at(t)[0], at(t)[1], w, h); }, { base: 3, round: 4, contrast: 1.9 });
  else if (look.stem === 'brass') { p.part('gold', (m) => m.stroke(path(0, 1), 2.3, 2.6), { base: 3, round: 2.6, contrast: 2.2 }); for (const t of [0.12, 0.3, 0.52, 0.74]) p.part('gold', (m) => m.rect(at(t)[0] - 4, at(t)[1] - 1.5, 8, 3), { base: 4, round: 1.5, contrast: 1.6 }); }
  else if (look.stem === 'icicle') { p.part('ice', (m) => m.poly([[18, top], [26, top], [25.6, 60], [23.4, 100], [22, bottom], [20, 96], [17.8, 58]]), { base: 3, round: 3.4, contrast: 2 }); p.flat(R.ice[5], (m) => m.stroke([[20, 32], [20.4, 74]], 0.5)).flat(R.ice[1], (m) => m.stroke([[24.4, 40], [22.8, 92]], 0.5)); }
  else if (look.stem === 'bone') p.part('wax', (m) => { m.stroke(path(0, 1), 2, 2.4); for (const [t, s] of [[0.02, 3.4], [0.97, 4]] as const) { const [x, y] = at(t); m.oval(x - 2.2, y, s * 0.8, s).oval(x + 2.2, y, s * 0.8, s); } }, { base: 3, round: 3, contrast: 1.7 });
  else p.part(ramp, (m) => m.stroke(path(0, 1), look.stem === 'glass' ? 2 : 1.9, look.stem === 'glass' ? 2.4 : 3.6), { base: look.stem === 'glass' ? 3 : 2, round: 3, contrast: 2 });
  if (look.stem === 'glass') { p.flat(R[THEME_RAMP[look.theme]][4]!, (m) => m.stroke(path(0.05, 0.95), 0.6)); for (const t of [0.35, 0.6]) p.part('ice', (m) => m.oval(at(t)[0], at(t)[1], 4.2, 4.2), { base: 3, round: 3.4, contrast: 2 }); }
  // Grain and knots
  if (['thorn', 'drift', 'root'].includes(look.stem)) for (let i = 0; i < 5; i++) { const [x, y] = at(0.12 + f() * 0.55); p.dots(C[0]!, [x, y], [x + 1, y + 1], [x, y + 2]); }
  // A vein of light runs through singular wands
  if (look.rarity === 'singular') { const V = R[THEME_RAMP[look.theme]]; for (let i = 0; i < 30; i++) { const [x, y] = at(0.04 + i * 0.022); p.dot(x + Math.sin(i * 0.9) * 1.2, y, (i + beat * 2) % 8 < 3 ? V[V.length - 1]! : V[V.length - 2]!); } }

  // Grip
  const grip = (['rose', 'ice', 'moss', 'night', 'wax'] as const)[r() % 5]!, style = r() % 3;
  if (look.stem !== 'icicle') {
    if (style < 2) for (let i = 0; i < 7; i++) { const [x, y] = at(0.74 + i * 0.028); p.part(grip, (m) => m.stroke([[x - 3.4, y + 1], [x + 3.4, y - 1]], 1.1), { base: 2 + (i % 2), round: 1, line: 'soft' }); }
    if (style === 1) { const [x, y] = at(0.92); p.part(grip, (m) => m.stroke([[x + 2, y], [x + 7, y + 5], [x + 6, y + 12]], 1.4, 0.8).stroke([[x - 2, y], [x - 6, y + 6], [x - 5, y + 11]], 1.4, 0.8), { base: 3, round: 1.2 }); }
    if (style === 2) for (const t of [0.72, 0.9]) p.part('gold', (m) => m.oval(at(t)[0], at(t)[1], 4.6, 2), { base: 4, round: 1.8, contrast: 1.8 });
  }
  // Collar holding the flame, then the flame
  const [tx, ty] = at(0);
  p.part(look.stem === 'brass' ? 'stone' : 'gold', (m) => m.poly([[tx - 4.6, ty - 2], [tx + 4.6, ty - 2], [tx + 3, ty + 4], [tx - 3, ty + 4]]), { base: 3, round: 2, contrast: 1.8 });
  tip(p, look.theme, tx, ty - 2, beat, 1.12);

  // One hanging charm for each habit, shaped by what the habit does
  look.charms.forEach((c, i) => {
    const s = i ? -1 : 1, [x, y] = at(0.2 + i * 0.12), hx = x + s * 10, hy = y + 9 + ((beat >> 1) + i) % 2;
    p.flat(R.stone[3], (m) => m.stroke([[x + s * 2, y], [x + s * 7, y + 1], [hx, hy - 4]], 0.5));
    const cr = c ? THEME_RAMP[c] : 'wax';
    if (c === 'ward') p.part(cr, (m) => m.poly([[hx - 3.4, hy - 4], [hx + 3.4, hy - 4], [hx + 3, hy + 1], [hx, hy + 5], [hx - 3, hy + 1]]), { base: 5, round: 2 });
    else if (c === 'burn') p.part(cr, (m) => m.blob([[hx, hy - 5], [hx + 3, hy + 1], [hx, hy + 4], [hx - 3, hy + 1]]), { base: 3, round: 2.4, contrast: 1.8 });
    else if (c === 'thorns') p.part(cr, (m) => m.poly([[hx, hy + 6], [hx - 3.4, hy - 3], [hx + 3.4, hy - 3]]), { base: 4, round: 2 });
    else if (c === 'frost') p.part(cr, (m) => m.poly([[hx, hy - 5], [hx + 3.6, hy], [hx, hy + 5], [hx - 3.6, hy]]), { base: 4, round: 2, contrast: 1.8 });
    else if (c) p.part(cr, (m) => m.oval(hx, hy, 3.4, 3.4), { base: 4, round: 3, contrast: 1.8 }).dot(hx, hy, INK);
    else p.part('gold', (m) => m.poly([[hx - 1.6, hy - 4], [hx + 1.6, hy - 4], [hx + 3.6, hy + 3], [hx - 3.6, hy + 3]]), { base: 5, round: 2 }).dot(hx, hy + 4, R.gold[2]);
  });
  // Motes circling the rarer ones
  if (look.rarity !== 'plain') {
    const V = R[THEME_RAMP[look.theme]], n = look.rarity === 'singular' ? 9 : 5;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + beat * 0.4 + phase, x = tx + Math.cos(a) * 15, y = ty - 6 + Math.sin(a) * 14; p.dot(x, y, V[V.length - 1]!); if (i % 2) p.dots(V[V.length - 2]!, [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  }
  return p;
}

/** The same wand, small, in a wizard's hand. (x, y) is the fist; the wand points up. */
export function heldWand(p: Paint, look: WandLook, x: number, y: number, beat: number): void {
  const r = rng(look.look), lean = ((r() % 5) - 2) * 0.5, ramp = STEM_RAMP[look.stem]!, len = 15;
  const curved = !['brass', 'chair', 'icicle'].includes(look.stem);
  const pts: Pt[] = [[x, y + 5], [x + lean * (curved ? 1.6 : 0.4), y - len / 2], [x + 0.5, y - len]];
  p.part(ramp, (m) => m.stroke(pts, look.stem === 'chair' ? 1.5 : 1.1, 0.9), { base: 3, round: 1.4 });
  if (look.stem === 'thorn') p.dots(R.wood[3], [x + 2, y - 5], [x - 2, y - 9]);
  if (look.stem === 'chair' || look.stem === 'brass') p.row(x - 2, y - 6, 4, R[ramp][4]!).row(x - 2, y - 11, 4, R[ramp][4]!);
  tip(p, look.theme, x + 0.5, y - len, beat, 0.5);
  if (look.rarity !== 'plain') { const V = R[THEME_RAMP[look.theme]]; for (let i = 0; i < 3; i++) { const a = i * 2.1 + beat * 0.7; p.dot(x + Math.cos(a) * 7, y - len - 4 + Math.sin(a) * 6, V[V.length - 1]!); } }
}
