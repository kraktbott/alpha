import { pick, rng } from '../sim/rng';
import { Paint, type Pt } from './paint';
import { INK, RAMPS as R, type RampName } from './palette';

const N = R.night;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A smooth fade between palette colours, broken up with a fixed dither pattern. */
export function fade(p: Paint, y0: number, y1: number, colors: readonly string[], x0 = 0, x1 = p.w): void {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(p.h, y1); y++) {
    const v = ((y - y0) / (y1 - y0)) * (colors.length - 1);
    for (let x = x0; x < x1; x++) {
      const i = Math.min(colors.length - 1, Math.floor(v + (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16));
      p.dot(x, y, colors[i]!);
    }
  }
}

/** Soft light, in bands. Drawn as alpha and added on top of the scene. The one thing allowed off the palette. */
export function glow(radius: number, bands = 4): { size: number; alpha: Uint8ClampedArray } {
  const size = radius * 2, alpha = new Uint8ClampedArray(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
    const v = Math.max(0, 1 - d) * bands + (BAYER[(y % 4) * 4 + (x % 4)]! - 7.5) / 22;
    alpha[y * size + x] = Math.max(0, Math.min(bands, Math.floor(v))) * Math.floor(150 / bands);
  }
  return { size, alpha };
}

export function sky(w: number, h: number, horizon: number): Paint {
  const p = new Paint(w, h), r = rng(12);
  fade(p, 0, horizon, [N[1], N[2], N[2], N[3], N[4], N[4]]);
  for (let i = 0; i < 70; i++) { const x = pick(r, w), y = pick(r, Math.floor(horizon * 0.75)), k = pick(r, 10); p.dot(x, y, k > 7 ? N[7] : k > 3 ? N[5] : N[4]); if (k === 9) p.dots(N[5], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return p;
}

export function moon(radius: number): Paint {
  const s = radius * 2 + 4, p = new Paint(s, s), c = s / 2;
  p.part('wax', (m) => m.oval(c, c, radius, radius), { base: 3, round: radius * 1.3, contrast: 1.7, line: 'none' });
  for (const [x, y, k] of [[-0.35, -0.2, 0.2], [0.3, 0.25, 0.26], [0.1, -0.5, 0.13], [-0.2, 0.45, 0.15], [0.55, -0.15, 0.12]] as const) p.flat(R.wax[2], (m) => m.oval(c + x * radius, c + y * radius, k * radius, k * radius * 0.8)).flat(R.wax[1], (m) => m.oval(c + x * radius + 0.8, c + y * radius + 0.8, k * radius * 0.6, k * radius * 0.45));
  return p;
}

/** A line of firs. Farther rows are paler, the way night mist works. */
export function treeline(w: number, h: number, base: number, tall: number, color: string, rim: string, seed: number): Paint {
  const p = new Paint(w, h), r = rng(seed);
  for (let x = -6; x < w + 8; x += 7 + pick(r, 6)) {
    const H = tall * (0.6 + pick(r, 50) / 100), W = 5 + H * 0.16, lean = pick(r, 5) - 2, tiers = 4 + pick(r, 2);
    for (let i = 0; i < tiers; i++) {
      const y0 = base - H + (H * 0.82 * i) / tiers, y1 = base - H + (H * 0.95 * (i + 1.35)) / tiers, k = W * (0.35 + (0.75 * (i + 1)) / tiers), cx = x + lean * (1 - i / tiers);
      p.flat(color, (m) => m.poly([[cx, y0], [cx + k * 0.5, (y0 + y1) / 2 + 1], [cx + k, y1], [cx, y1 - 2], [cx - k, y1], [cx - k * 0.5, (y0 + y1) / 2 + 1]]));
      p.flat(rim, (m) => m.stroke([[cx - 0.4, y0 + 1], [cx - k * 0.5, (y0 + y1) / 2 + 1], [cx - k + 1, y1 - 0.4]], 0.45, 0.45, false));
    }
  }
  p.flat(color, (m) => m.rect(0, base - 3, w, h));
  return p;
}

/** Old bare trees leaning in from the sides, close to the eye. */
export function frameTrees(w: number, h: number, color: string = N[0], rim: string = N[2]): Paint {
  const p = new Paint(w, h);
  for (const s of [0, 1] as const) {
    const X = (x: number) => (s ? w - x : x), y0 = h * (s ? 0.1 : 0.02);
    const limb = (pts: Pt[], a: number, b: number) => { p.flat(rim, (m) => m.stroke(pts.map(([x, y]): Pt => [x - 0.9, y - 0.5]), a, b)); p.flat(color, (m) => m.stroke(pts, a, b)); };
    limb([[X(-4), h * 0.86], [X(5), h * 0.6], [X(1), h * 0.34], [X(8), y0]], 8, 3.4);
    limb([[X(4), h * 0.42], [X(18), h * 0.33], [X(26), h * 0.34], [X(35), h * 0.27]], 3, 0.6);
    limb([[X(17), h * 0.335], [X(22), h * 0.28], [X(21), h * 0.23]], 1.4, 0.5);
    limb([[X(4), h * 0.24], [X(17), h * 0.16], [X(24), h * 0.17], [X(33), h * 0.12]], 2.4, 0.5);
    limb([[X(18), h * 0.162], [X(25), h * 0.1]], 1.2, 0.5);
    limb([[X(26), h * 0.34], [X(31), h * 0.375], [X(37), h * 0.37]], 1, 0.4);
    // Something in the hollow is awake
    p.flat(INK, (m) => m.oval(X(4), h * 0.52, 3.4, 4.6));
    if (s) p.dots(R.gold[5], [X(6), h * 0.52], [X(3), h * 0.52]);
  }
  return p;
}

type Roof = 'cone' | 'witch' | 'dome' | 'battle' | 'gable';
interface Tower { x: number; base: number; w: number; h: number; lean?: number; roof: Roof; ramp?: RampName; roofRamp?: RampName; tall?: number; windows?: [number, number, ('arch' | 'round' | 'slit')?][] }

export interface CastlePicture { picture: Paint; lights: { x: number; y: number; r: number }[]; flame: Pt; smoke: Pt }

/**
 * The castle, 150 x 190. Towers are listed back to front, each a separate thing with its own job,
 * so later milestones can add and upgrade rooms one at a time.
 */
export function castle(): CastlePicture {
  const p = new Paint(150, 190);
  const lights: CastlePicture['lights'] = [];
  const window = (x: number, y: number, kind: 'arch' | 'round' | 'slit') => {
    if (kind === 'arch') { p.flat(INK, (m) => m.rect(x - 3, y - 3, 6, 8).oval(x, y - 3, 3, 3)); p.flat(R.gold[4], (m) => m.rect(x - 2, y - 2, 4, 6).oval(x, y - 2.4, 2, 2)); p.flat(R.gold[6], (m) => m.rect(x - 1, y, 2, 3)); p.col(x, y - 4, 8, R.gold[2]).row(x - 2, y, 4, R.gold[2]).row(x - 3, y + 5, 7, R.stone[4]); }
    if (kind === 'round') { p.flat(INK, (m) => m.oval(x, y, 3.6, 3.6)).flat(R.gold[4], (m) => m.oval(x, y, 2.6, 2.6)).flat(R.gold[6], (m) => m.oval(x, y + 0.6, 1.3, 1.1)).col(x, y - 2, 5, R.gold[2]).row(x - 2, y, 5, R.gold[2]); }
    if (kind === 'slit') { p.flat(INK, (m) => m.rect(x - 2, y - 3, 4, 7)).flat(R.gold[5], (m) => m.rect(x - 1, y - 2, 2, 5)); }
    lights.push({ x, y, r: kind === 'slit' ? 9 : 14 });
  };
  const tower = (t: Tower) => {
    const L = t.lean ?? 0, top = t.base - t.h, ramp = t.ramp ?? 'stone', C = R[ramp], hw = t.w / 2;
    const cx = (y: number) => t.x + L * ((t.base - y) / t.h) ** 1.4;
    p.part(ramp, (m) => m.poly([[t.x - hw - 1, t.base], [cx(t.base - t.h * 0.5) - hw, t.base - t.h * 0.5], [cx(top) - hw, top], [cx(top) + hw, top], [cx(t.base - t.h * 0.5) + hw, t.base - t.h * 0.5], [t.x + hw + 1, t.base]]), { base: 3, round: hw * 0.95, contrast: 2, fall: 0.7 });
    const r = rng(Math.round(t.x * 31 + t.h));
    for (let i = 0; i < (t.w * t.h) / 46; i++) { const y = top + 3 + pick(r, Math.max(1, Math.floor(t.h - 6))), x = cx(y) - hw + 2 + pick(r, Math.max(1, Math.floor(t.w - 6))); const n = 2 + pick(r, 3); p.row(x, y, n, C[pick(r, 3) ? 2 : 1]!); if (pick(r, 2)) p.row(x, y - 1, n, C[x < cx(y) ? 4 : 3]!); }
    const tx = cx(top), ro = t.roofRamp ?? 'rose', tall = t.tall ?? t.w * 1.5, slope = L * 0.5;
    if (t.roof === 'battle') { p.part(ramp, (m) => { m.rect(tx - hw - 2, top - 3, t.w + 4, 5); for (let x = -hw - 2; x < hw; x += 6) m.rect(tx + x, top - 7, 4, 5); }, { base: 3, round: 3, contrast: 1.8 }); }
    else {
      const shape: Pt[] = t.roof === 'witch' ? [[tx - hw - 4, top + 2], [tx - hw * 0.7, top - tall * 0.24], [tx - hw * 0.3 + slope * 0.4, top - tall * 0.6], [tx + slope + 5, top - tall], [tx + hw * 0.36 + slope * 0.4, top - tall * 0.55], [tx + hw * 0.8, top - tall * 0.22], [tx + hw + 4, top + 2]]
        : t.roof === 'dome' ? [[tx - hw - 2, top + 2], [tx - hw - 1, top - tall * 0.35], [tx - hw * 0.4, top - tall * 0.72], [tx, top - tall], [tx + hw * 0.4, top - tall * 0.72], [tx + hw + 1, top - tall * 0.35], [tx + hw + 2, top + 2]]
        : [[tx - hw - 3, top + 2], [tx + slope, top - tall], [tx + hw + 3, top + 2]];
      p.part(ro, (m) => (t.roof === 'cone' || t.roof === 'gable' ? m.poly(shape) : m.blob(shape).keep((k) => k.rect(0, 0, 150, top + 2))), {
        base: 2, round: hw, contrast: 2,
        folds: [{ by: -1, shape: (m) => { for (let y = top - 2; y > top - tall; y -= 5) for (let x = -hw - 4; x < hw + 6; x += 5) m.stroke([[tx + x + (y % 2) * 2, y], [tx + x + 2 + (y % 2) * 2, y + 1.2]], 0.6); } }],
      });
      p.row(tx - hw - 3, top + 1, t.w + 7, R[ro][1]!);
    }
    for (const [dx, dy, kind] of t.windows ?? []) window(Math.round(cx(t.base - dy) + dx), Math.round(t.base - dy), kind ?? 'arch');
  };

  // The rock it grew out of
  p.part('stone', (m) => m.blob([[4, 190], [8, 168], [22, 156], [40, 150], [76, 148], [110, 150], [130, 158], [144, 172], [148, 192], [76, 198]]), { base: 2, round: 16, contrast: 1.7, folds: [{ by: -1, shape: (m) => m.stroke([[30, 160], [26, 176], [34, 188]], 1.2).stroke([[112, 158], [120, 172], [114, 188]], 1.2).stroke([[62, 170], [54, 184]], 1) }] });
  for (const [x, y, k] of [[20, 158, 7], [44, 151, 8], [112, 151, 9], [136, 164, 7], [90, 150, 6]] as const) p.part('moss', (m) => m.oval(x, y, k, 2.4), { base: 2, round: 2, line: 'none' });

  // Back towers
  tower({ x: 36, base: 134, w: 15, h: 62, lean: -5, roof: 'witch', roofRamp: 'ice', tall: 30, windows: [[0, 48, 'round'], [0, 26, 'slit']] });
  tower({ x: 112, base: 140, w: 14, h: 74, lean: 5, roof: 'cone', roofRamp: 'night', tall: 24, windows: [[0, 60, 'arch'], [0, 36, 'slit']] });
  // Bridge between them and the keep
  p.part('stone', (m) => m.rect(36, 98, 30, 7).cut((c) => c.oval(50, 108, 8, 7)), { base: 3, round: 2, contrast: 1.6 });
  p.part('wood', (m) => m.rect(86, 92, 26, 4), { base: 3, round: 1.6 });
  for (const x of [90, 97, 104]) p.part('wood', (m) => m.rect(x, 86, 2, 7), { base: 3, round: 1 });

  // The keep, which has never once been straight
  tower({ x: 74, base: 156, w: 36, h: 82, lean: 4, roof: 'gable', roofRamp: 'rose', tall: 26, windows: [[-9, 62], [8, 62], [0, 40, 'round']] });
  // The wick: the tall tower is a candle, and always has been
  const wx = 81;
  p.part('stone', (m) => m.poly([[wx - 8, 56], [wx - 7, 38], [wx + 9, 38], [wx + 9, 58]]), { base: 3, round: 7, contrast: 1.9 });
  p.part('stone', (m) => m.rect(wx - 10, 34, 22, 5), { base: 4, round: 2.4, contrast: 1.7 });
  p.part('wax', (m) => m.poly([[wx - 6.6, 35], [wx - 6, 15], [wx + 7, 14], [wx + 8, 35]]), { base: 3, round: 6, contrast: 1.8 });
  p.part('wax', (m) => m.stroke([[wx - 5, 15], [wx - 6, 22], [wx - 6, 30]], 1.7, 2.3).stroke([[wx + 1, 15], [wx + 1, 21]], 1.6, 2).stroke([[wx + 7, 15], [wx + 8, 26], [wx + 8, 38]], 1.5, 2.3), { base: 4, round: 2, line: 'none' });
  p.part('wax', (m) => m.stroke([[wx - 8, 36], [wx - 9, 43]], 1.6, 2.1).stroke([[wx + 9, 38], [wx + 10, 49]], 1.5, 2.1), { base: 3, round: 2 });
  p.row(wx - 5, 14, 12, R.gold[5]).col(wx, 9, 5, INK);
  window(wx + 1, 47, 'slit');

  // Front: gatehouse, a fat kitchen, a chimney that changed its mind
  tower({ x: 28, base: 162, w: 26, h: 34, lean: -1, roof: 'dome', roofRamp: 'moss', tall: 24, windows: [[-5, 18], [6, 18]] });
  p.part('wood', (m) => m.stroke([[21, 112], [20, 104], [15, 100], [15, 92]], 2.6, 2.3), { base: 2, round: 2.4, contrast: 1.6 });
  p.part('stone', (m) => m.rect(11.4, 88, 7.4, 4), { base: 3, round: 1.6 });
  tower({ x: 124, base: 168, w: 22, h: 42, lean: 3, roof: 'battle', windows: [[0, 26, 'round']] });
  // A tree has moved in on the roof
  p.part('wood', (m) => m.stroke([[127, 120], [128, 112]], 1.4), { base: 2, round: 1.4 });
  p.part('moss', (m) => m.oval(128, 106, 8, 7).oval(122, 109, 5, 4.4).oval(134, 110, 5, 4.4), { base: 3, round: 5, contrast: 1.8 });
  tower({ x: 74, base: 170, w: 24, h: 26, roof: 'battle' });
  p.flat(INK, (m) => m.rect(66, 154, 16, 17).oval(74, 154, 8, 7));
  p.part('wood', (m) => m.rect(67.4, 155, 13.4, 16).oval(74, 155, 6.6, 6), { base: 2, round: 1.6, line: 'none', folds: [{ by: -1, shape: (m) => { for (const x of [70, 74, 78]) m.rect(x, 148, 1, 23); } }] });
  p.row(68, 157, 12, R.gold[3]).row(68, 165, 12, R.gold[3]).dots(R.gold[6], [77, 162], [77, 161]);
  for (const x of [62, 86]) { p.part('stone', (m) => m.rect(x - 1.6, 149, 4, 6), { base: 2, round: 1 }).flat(R.gold[5], (m) => m.rect(x - 0.6, 150, 2, 4)); lights.push({ x, y: 152, r: 12 }); }
  // Ivy
  const r = rng(77);
  for (let i = 0; i < 46; i++) { const y = 100 + pick(r, 54), x = 58 + Math.sin(y * 0.2) * 3 + pick(r, 6) - (y > 130 ? 2 : 0); p.dots(R.moss[2 + pick(r, 3)]!, [x, y], [x + 1, y], [x, y + 1]); }
  // Steps
  for (let i = 0; i < 6; i++) p.part('stone', (m) => m.rect(66 - i * 1.6, 171 + i * 3, 16 + i * 3.2, 3), { base: 4 - (i > 3 ? 1 : 0), round: 1.4 });
  return { picture: p, lights, flame: [wx + 0.5, 12], smoke: [15, 87] };
}

/** Ground for the castle scene. */
export function ground(w: number, h: number, top: number): Paint {
  const p = new Paint(w, h), r = rng(5);
  for (let x = 0; x < w; x++) { const y = Math.round(top + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.13 + 1) * 1.5); for (let k = y; k < h; k++) p.dot(x, k, INK); }
  const q = new Paint(w, h);
  fade(q, top - 4, h, [R.moss[2], R.moss[1], R.moss[1], R.moss[0], N[1], N[0]]);
  for (let i = 0; i < p.px.length; i++) if (p.px[i]) p.px[i] = q.px[i]!;
  for (let i = 0; i < w * 1.1; i++) { const x = pick(r, w), y = top + 1 + pick(r, Math.max(1, Math.floor(h - top))); p.dots(y < top + 14 ? R.moss[3] : R.moss[2], [x, y], [x + 1, y - 1]); }
  return p;
}

/** The glade where duels happen: trees behind, moonlit grass, and a ring of old stones. */
export function glade(w: number, h: number, horizon: number, ringY: number): Paint {
  const p = new Paint(w, h), r = rng(9);
  p.stamp(sky(w, h, horizon));
  p.stamp(moon(13), Math.floor(w * 0.16), Math.max(4, Math.floor(horizon * 0.12)));
  p.stamp(treeline(w, h, horizon - 4, horizon * 0.66, N[3], N[4], 4));
  p.stamp(treeline(w, h, horizon + 1, horizon * 0.52, N[2], N[3], 8));
  const g = new Paint(w, h);
  fade(g, horizon - 3, h, [R.moss[0], R.moss[1], R.moss[1], R.moss[1], R.moss[1], R.moss[0]]);
  p.stamp(g);
  const grass = () => { for (let i = 0; i < 300; i++) { const y = horizon + pick(r, h - horizon), x = pick(r, w), far = (y - horizon) / (h - horizon); p.dots(pick(r, 3) ? R.moss[3] : R.moss[1], [x, y], [x + 1, y - 1]); if (far > 0.4) p.dots(R.moss[3], [x + 2, y], [x - 1, y]); } };
  // Moonlight pools inside the ring
  const cx = w / 2, rx = w * 0.45, ry = (h - horizon) * 0.3;
  for (let y = Math.floor(ringY - ry); y < ringY + ry; y++) for (let x = 0; x < w; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - ringY) / ry) ** 2;
    if (d < 1 && (1 - d) * 16 > BAYER[(((y % 4) + 4) % 4) * 4 + (x % 4)]! * 0.7) p.dot(x, y, R.moss[2]);
  }
  grass();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26, x = cx + Math.cos(a) * rx, y = ringY + Math.sin(a) * ry, s = 2 + Math.sin(a) * 0.8;
    p.part('stone', (m) => m.blob([[x - s * 1.5, y + s], [x - s * 1.3, y - s * 0.9], [x, y - s * 1.5], [x + s * 1.4, y - s * 0.7], [x + s * 1.6, y + s]]), { base: 3, round: 2, contrast: 1.8 });
    if (i % 3 === 0) p.dots(R.moss[4], [x - 1, y - s], [x, y - s]);
  }
  for (let i = 0; i < 9; i++) { const x = pick(r, w), y = horizon + 14 + pick(r, h - horizon - 14); p.part(pick(r, 2) ? 'gold' : 'rose', (m) => m.oval(x, y, 2, 1.3), { base: 3, round: 1.2 }).dots(R.wax[3], [x, y + 1], [x, y + 2]); }
  return p;
}
export const RUNES = 12;
