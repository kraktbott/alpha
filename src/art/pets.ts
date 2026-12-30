import type { PetLook } from '../content/pets';
import { rng } from '../sim/rng';
import { Paint, type Mask } from './paint';
import { INK, RAMPS as R, type RampName } from './palette';

/** Pets: 36 x 32, feet on y = 30, facing right. Coat, markings and mutations come from the individual animal. */
export const PET = { w: 36, h: 32 } as const;

/** First three coats are ordinary; the last three are only seen on strange and singular animals. */
const COATS: Record<string, readonly (readonly [RampName, RampName])[]> = {
  soot: [['night', 'stone'], ['stone', 'night'], ['wood', 'wax'], ['rose', 'wax'], ['ice', 'night'], ['wax', 'gold']],
  parapet: [['moss', 'stone'], ['wax', 'wood'], ['rose', 'stone'], ['ice', 'wax'], ['gold', 'night'], ['night', 'gold']],
  cinder: [['stone', 'gold'], ['wood', 'gold'], ['moss', 'gold'], ['night', 'ice'], ['rose', 'moss'], ['gold', 'night']],
};

function crown(p: Paint, x: number, y: number): void {
  p.part('gold', (m) => m.poly([[x - 4, y], [x - 5, y - 6], [x - 2, y - 3], [x, y - 7], [x + 2, y - 3], [x + 5, y - 6], [x + 4, y]]), { base: 5, round: 1.6, contrast: 1.6 }).dot(x, y - 2, R.rose[3]);
}

export function drawPet(species: string, look: PetLook, beat = 0, pose: 'idle' | 'act' | 'hurt' = 'idle'): Paint {
  const p = new Paint(PET.w, PET.h), r = rng(look.seed);
  const [a, b] = COATS[species]![look.coat]!;
  const A = R[a], B = R[b], ab = a === 'night' ? 3 : Math.floor(A.length / 2);
  const spots = (m: Mask, x0: number, y0: number, w: number, h: number) => {
    if (look.marking === 1) for (let i = 0; i < 5; i++) m.oval(x0 + (r() % 100) / 100 * w, y0 + (r() % 100) / 100 * h, 1.7, 1.4);
    if (look.marking === 2) for (let x = x0; x < x0 + w; x += 4) m.stroke([[x + 1, y0], [x, y0 + h * 0.8]], 0.8);
    if (look.marking === 3) m.oval(x0 + w * 0.6, y0 + h, w * 0.4, h * 0.55);
  };
  const mark = (x0: number, y0: number, w: number, h: number) => {
    const m = new Paint(PET.w, PET.h);
    m.flat(B[Math.floor(B.length / 2) + 1]!, (k) => spots(k, x0, y0, w, h));
    // Markings only show on fur of the first coat, so they wrap the body.
    const own = new Set(A.slice(1).map((c) => Paint.id(c)));
    for (let i = 0; i < m.px.length; i++) if (m.px[i] && own.has(p.px[i]!)) p.px[i] = p.px[i] === Paint.id(A[A.length - 1]!) || p.px[i] === Paint.id(A[A.length - 2]!) ? Paint.id(B[Math.min(B.length - 1, Math.floor(B.length / 2) + 2)]!) : m.px[i]!;
  };
  const jump = pose === 'act' ? -2 : 0, shut = pose === 'hurt';
  const n = (beat === 2 ? 1 : 0) + jump, t = [0, 1, 2, 1][beat % 4]!;

  if (species === 'soot') {
    p.part(a, (m) => m.blob([[3, 30], [8, 28], [18, 27.4], [29, 28], [34, 30], [18, 31.4]]), { base: ab - 1, round: 1.6 });
    const tail = (dx: number) => p.part(a, (m) => m.stroke([[10, 27], [5 + dx, 22 + t], [6 + dx, 14 + t], [4 + dx, 8 + t]], 2.2, 1.3), { base: ab, round: 2, contrast: 1.6 });
    if (look.mutation === 'twotails') tail(5);
    tail(0);
    p.part(a, (m) => m.blob([[9, 29], [8.6, 21], [13, 15 + n], [21, 15 + n], [26, 22], [25.6, 29]]), { base: ab, round: 5, contrast: 1.9 });
    mark(10, 17 + n, 12, 9);
    p.part(a, (m) => m.blob([[14, 9 + n], [14.6, 16 + n], [21.6, 20 + n], [28.8, 16 + n], [29.6, 9 + n], [21.6, 6.4 + n]]).poly([[13.6, 11 + n], [14, 1.4 + n], [20, 7 + n]]).poly([[30, 11 + n], [29.4, 1.4 + n], [23.6, 7 + n]]), { base: ab, round: 5, contrast: 1.9 });
    p.flat(R.rose[3], (m) => m.poly([[15.4, 7 + n], [15.4, 4.4 + n], [18, 7 + n]]).poly([[28.4, 7 + n], [28.4, 4.4 + n], [25.8, 7 + n]]));
    if (look.marking === 2) p.dots(B[Math.floor(B.length / 2) + 1]!, [20, 7 + n], [22, 7 + n], [24, 7 + n], [20, 8 + n], [22, 8 + n], [24, 8 + n]);
    const eye = a === 'wax' || a === 'gold' ? R.ice[3] : R.gold[5];
    for (const x of [17, 24]) if (shut) p.row(x, 13 + n, 3, INK); else p.flat(INK, (m) => m.rect(x - 1, 10 + n, 5, 5)).flat(eye, (m) => m.rect(x, 10 + n, 3, 4)).col(x + 1, 10 + n, 4, INK);
    p.dot(21, 15 + n, R.rose[4]).dot(22, 15 + n, R.rose[4]).dots(INK, [20, 17 + n], [21, 17 + n], [23, 17 + n]);
    p.flat(A[Math.min(A.length - 1, ab + 2)]!, (m) => m.rect(13, 28, 3, 1).rect(19, 28, 3, 1));
    p.part(a, (m) => m.oval(31, 23 + t, 1.2, 1.7), { base: ab, round: 1 });
    if (look.mutation === 'crown') crown(p, 21.6, 7 + n);
  } else if (species === 'parapet') {
    const s = [0, 0, 1, 1][beat % 4]! + jump;
    p.part(a, (m) => m.blob([[2, 30], [6, 26.6], [20, 26], [26, 24], [27, 16 + s], [31, 13 + s], [34.6, 17 + s], [34, 26], [31, 30.4]]), { base: ab + 0.4, round: 3.4, contrast: 1.6 });
    mark(4, 25, 26, 5);
    for (const [x, x2] of [[29, 27.6], [32, 33.4]] as const) { p.part(a, (m) => m.stroke([[x, 15 + s], [x2, 8 + s]], 0.9), { base: ab + 1, round: 1 }); p.flat(shut ? INK : R.wax[4], (m) => m.rect(x2 - 1, 6 + s, 3, shut ? 1 : 3)); if (!shut) p.dot(x2 + 1, 7 + s, INK); }
    p.row(31, 20 + s, 3, INK);
    const shell = (x: number, y: number, k: number) => {
      p.part(b, (m) => m.poly([[x - 9 * k, y], [x - 7.4 * k, y - 16 * k], [x + 7.4 * k, y - 16 * k], [x + 9 * k, y]]), { base: Math.floor(B.length / 2), round: 6 * k, contrast: 2 });
      for (const [dx, dy, w] of [[-6, -12, 4], [3, -13, 3], [-7, -4, 5], [4, -5, 4], [-2, -2, 4]] as const) p.row(x + dx * k, y + dy * k, w * k, B[Math.max(1, Math.floor(B.length / 2) - 1)]!);
      p.part(b, (m) => { m.rect(x - 9 * k, y - 20 * k, 18 * k, 5 * k); for (const dx of [-9, -2, 5]) m.rect(x + dx * k, y - 24 * k, 4 * k, 5 * k); }, { base: Math.floor(B.length / 2), round: 2.4, contrast: 1.8 });
      p.flat(INK, (m) => m.poly([[x - 3 * k, y - 4 * k], [x - 3 * k, y - 11 * k], [x, y - 13 * k], [x + 3 * k, y - 11 * k], [x + 3 * k, y - 4 * k]]));
      p.flat(beat % 2 ? R.gold[5] : R.gold[4], (m) => m.rect(x - 2 * k, y - 11 * k, 4 * k, 6 * k)).col(x, y - 11 * k, 6 * k, R.gold[2]);
    };
    shell(14, 28, 1);
    if (look.mutation === 'twotails') { p.part(b, (m) => m.rect(3, 9, 6, 12), { base: 3, round: 2 }); p.part('rose', (m) => m.poly([[2, 9], [6, 2], [10, 9]]), { base: 3, round: 2 }); p.flat(R.gold[5], (m) => m.rect(5, 12, 2, 3)); }
    if (look.mutation === 'crown') crown(p, 31, 7 + s);
  } else {
    const puff = [0, 1, 1, 0][beat % 4]! + (pose === 'act' ? 2 : 0), s = jump;
    p.part(a, (m) => m.blob([[5, 29], [2.4, 25], [6, 19 + s], [12, 20], [14, 29]]).blob([[31, 29], [33.6, 25], [30, 19 + s], [24, 20], [22, 29]]), { base: ab - 0.4, round: 3, contrast: 1.6 });
    p.part(a, (m) => m.blob([[5, 22 + s], [6, 12 + s], [11, 7 + s], [18, 8 + s], [25, 7 + s], [30, 12 + s], [31, 22 + s], [26, 29.6], [10, 29.6]]), { base: ab, round: 7, contrast: 1.8 });
    mark(8, 11 + s, 18, 7);
    // The coal, glowing through its belly
    p.flat(B[Math.max(1, Math.floor(B.length / 2) - 1)]!, (m) => m.oval(18, 24, 7 + puff * 0.5, 4.6)).flat(B[Math.floor(B.length / 2) + 1]!, (m) => m.oval(18, 24, 5 + puff * 0.6, 3.2)).flat(B[B.length - 1]!, (m) => m.oval(18, 24, 2 + puff * 0.5, 1.4));
    for (const x of [10, 26]) {
      p.part(a, (m) => m.oval(x, 8 + s, 4.4, 4.4), { base: ab + 0.6, round: 3.4, contrast: 1.6 });
      if (shut) p.row(x - 2, 8 + s, 5, INK); else p.flat(R.gold[5], (m) => m.oval(x + 0.6, 8 + s, 2.8, 2.6)).flat(INK, (m) => m.rect(x - 1.4, 7.4 + s, 4.4, 1.6));
    }
    p.flat(INK, (m) => m.stroke([[8, 17 + s], [18, 19 + s], [28, 17 + s]], 0.6)).dots(INK, [16, 13 + s], [20, 13 + s]);
    if (pose === 'act') p.flat(R.gold[4], (m) => m.oval(18, 18.6 + s, 3, 1.4));
    p.flat(A[Math.min(A.length - 1, ab + 1)]!, (m) => m.rect(4, 29, 6, 1.4).rect(27, 29, 6, 1.4));
    if (look.mutation === 'twotails') for (const x of [13, 23]) p.part('ice', (m) => m.poly([[x - 2, 8 + s], [x + (x < 18 ? -1 : 1), 1 + s], [x + 2, 8 + s]]), { base: 4, round: 1.6 });
    if (look.mutation === 'crown') crown(p, 18, 8 + s);
  }
  if (look.mutation === 'glow') { const g = B[B.length - 1]!; for (let i = 0; i < 4; i++) { const k = (r() + beat * 5) % 97; p.dots(g, [3 + (k * 7) % 30, 3 + (k * 3 + i * 7) % 18]); } }
  return p;
}
