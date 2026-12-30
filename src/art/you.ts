import { pick, type Rng } from '../sim/rng';
import { Paint } from './paint';
import { INK, RAMPS as R, type RampName } from './palette';
import { heldWand, type WandLook } from './wand';
import { WIZ, type Pose } from './wizards';

/** Everything a player chooses about how they look. Each number is an index into the lists below. */
export interface Look { skin: number; hair: number; hairColor: number; eyes: number; beard: number; hat: number; hatColor: number; robe: number; robeColor: number; trim: number }

export const SKINS: readonly RampName[] = ['skin', 'tan', 'umber', 'deep', 'moss', 'night'];
export const COLORS: readonly RampName[] = ['rose', 'gold', 'wax', 'moss', 'ice', 'night', 'stone', 'wood'];
export const PARTS = {
  skin: ['Porcelain', 'Sand', 'Walnut', 'Umber', 'Bog', 'Moonlit'],
  hair: ['None at all', 'Neat', 'Bob', 'Long', 'Thundercloud', 'Braids', 'Topknot', 'Recently exploded'],
  eyes: ['Bright', 'Sleepy', 'Suspicious', 'Freckled', 'Eyepatch', 'Bottomless'],
  beard: ['None', 'Moustache', 'Tidy beard', 'Long beard'],
  hat: ['No hat', 'Crooked', 'Slouch', 'Hood', 'Nightcap', 'Antlers', 'Teapot', 'Occupied nest', 'Twig crown'],
  robe: ['Robe', 'Long coat', 'Cloak', 'Patchwork'],
  color: ['Plum', 'Ember', 'Wax', 'Moss', 'Frost', 'Midnight', 'Slate', 'Bark'],
} as const;
/** How many different wizards can be made. */
export const WIZARDS_POSSIBLE = 6 * 8 * 8 * 6 * 4 * 9 * 8 * 4 * 8 * 8;

export function randomLook(r: Rng): Look {
  const c = () => pick(r, 8);
  const l: Look = { skin: pick(r, 6) < 5 ? pick(r, 4) : 4 + pick(r, 2), hair: pick(r, 8), hairColor: c(), eyes: pick(r, 6), beard: pick(r, 3) ? 0 : 1 + pick(r, 3), hat: pick(r, 10) ? 1 + pick(r, 8) : 0, hatColor: c(), robe: pick(r, 4), robeColor: c(), trim: c() };
  if (l.trim === l.robeColor) l.trim = (l.trim + 3) % 8;
  if (l.hairColor === l.hatColor) l.hatColor = (l.hatColor + 5) % 8;
  return l;
}
/** Look from a save or a link: anything out of range is pulled back into range. */
export function safeLook(x: Partial<Look> | null | undefined): Look {
  const n = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max ? v : 0);
  const o = x ?? {};
  return { skin: n(o.skin, 6), hair: n(o.hair, 8), hairColor: n(o.hairColor, 8), eyes: n(o.eyes, 6), beard: n(o.beard, 4), hat: n(o.hat, 9), hatColor: n(o.hatColor, 8), robe: n(o.robe, 4), robeColor: n(o.robeColor, 8), trim: n(o.trim, 8) };
}

const mid = (ramp: RampName) => Math.floor(R[ramp].length / 2);

export function drawYou(l: Look, wand: WandLook | null, f: Pose): Paint {
  const p = new Paint(WIZ.w, WIZ.h);
  const d = f.dip, n = f.nod, up = f.cast ? 1 : 0;
  const skin = SKINS[l.skin]!, robe = COLORS[l.robeColor]!, trim = COLORS[l.trim]!, hairC = COLORS[l.hairColor]!, hatC = COLORS[l.hatColor]!;
  const T = R[trim], S = R[skin], rb = mid(robe) - 1, tb = mid(trim), hb = mid(hairC) - (hairC === 'wood' ? 1 : 0), cb = mid(hatC) - 1;
  const sk = skin === 'night' ? 5 : skin === 'moss' ? 3 : 4;

  // ---- hair that falls behind
  const back = (shape: Parameters<Paint['part']>[1]) => p.part(hairC, shape, { base: hb - 1, round: 3, contrast: 1.4 });
  if (l.hair === 2) back((m) => m.blob([[12, 26 + n], [10, 34 + n], [12, 42 + n], [18, 43 + n], [30, 43 + n], [36, 42 + n], [38, 34 + n], [36, 26 + n]]));
  if (l.hair === 3) back((m) => m.blob([[12, 26 + n], [9, 38 + n], [8, 50 + d], [13, 53 + d], [24, 46], [35, 53 + d], [40, 50 + d], [39, 38 + n], [36, 26 + n]]));
  if (l.hair === 4) back((m) => m.oval(24, 27 + n, 16, 13).oval(11, 33 + n, 5, 6).oval(37, 33 + n, 5, 6).oval(14, 19 + n, 6, 6).oval(34, 19 + n, 6, 6));
  if (l.hair === 5) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.part(hairC, (m) => m.oval(24 + s * (11 + Math.min(i, 2) * 0.8), 36 + n + i * 4, 2.6 - i * 0.2, 2.6), { base: hb, round: 2, contrast: 1.5 });
  if (l.hair === 6) { p.part(hairC, (m) => m.oval(24, 14 + n, 5, 5), { base: hb, round: 4, contrast: 1.5 }); }
  if (l.hair === 7) back((m) => { for (let i = 0; i < 11; i++) { const a = Math.PI * (0.92 + (i / 10) * 1.16); m.poly([[24 + Math.cos(a - 0.22) * 9, 29 + n + Math.sin(a - 0.22) * 9], [24 + Math.cos(a) * (18 + (i % 3) * 2), 28 + n + Math.sin(a) * (17 + (i % 2) * 3)], [24 + Math.cos(a + 0.22) * 9, 29 + n + Math.sin(a + 0.22) * 9]]); } });
  if (l.hat === 3) p.part(hatC, (m) => m.blob([[10, 30 + n], [11, 42 + d], [15, 47 + d], [33, 47 + d], [37, 42 + d], [38, 30 + n], [24, 14 + n]]), { base: cb - 0, round: 4, contrast: 1.2 });

  // ---- robe
  const hem = (m: { rect: (x: number, y: number, w: number, h: number) => unknown }) => void m.rect(0, 0, 48, 62);
  if (l.robe === 2) p.part(robe, (m) => m.blob([[17, 41 + d], [10, 45 + d], [7.6, 54], [7, 63], [24, 63.4], [41, 63], [40.4, 54], [38, 45 + d], [31, 41 + d]]).keep(hem), { base: rb, round: 5, contrast: 1.6, fall: 0.8, folds: [{ by: -1, shape: (m) => m.stroke([[13, 50], [11.6, 62]], 0.7).stroke([[35, 50], [36.4, 62]], 0.7) }] });
  p.part(l.robe === 2 ? trim : robe, (m) => m.blob([[18, 42 + d], [15, 48 + d], [13, 55], [11.4, 62], [16, 63], [24, 62.8], [32, 63], [36.6, 62], [35, 55], [32.6, 48 + d], [30, 42 + d]]).keep(hem), {
    base: l.robe === 2 ? tb - 1 : rb + (l.robe === 1 ? 0 : 0.3), round: 6, contrast: 1.6, fall: 0.5,
    folds: [{ by: -1, shape: (m) => m.stroke([[20.4, 50 + d], [18.4, 57], [17.6, 62]], 0.7).stroke([[28, 51 + d], [30, 57], [30.4, 62]], 0.7) }],
  });
  const tm = T[tb]!, tl = T[Math.min(T.length - 1, tb + 1)]!, td = T[Math.max(1, tb - 1)]!;
  if (l.robe === 0) { p.row(12, 59, 25, td).row(12, 60, 25, tm).row(13, 60, 8, tl).col(24, 48 + d, 11, tm); }
  if (l.robe === 1) { p.col(24, 47 + d, 15, INK).dots(tl, [26, 50 + d], [26, 54], [26, 58]).dots(td, [27, 50 + d], [27, 54], [27, 58]); p.row(15, 54, 4, tm).row(30, 54, 4, tm); }
  if (l.robe === 3) { p.flat(tm, (m) => m.rect(16, 52, 5, 5).rect(28, 56, 5, 4)).flat(tl, (m) => m.rect(26, 49 + d, 4, 4)).dots(INK, [15, 51], [21, 57], [15, 57], [21, 51], [27, 55], [33, 60]); }
  p.part('wood', (m) => m.rect(15, 60.6, 7, 2).rect(27, 60.6, 7, 2), { base: 1, round: 1, line: 'none' });

  // ---- arms
  const hy = 50 + d - up * 11, hx = 39;
  p.part(robe, (m) => m.stroke([[17.6, 45 + d], [13, 49 + d], [11, 53 + d - up * 8]], 2.8, 3.3), { base: rb + 0.6, round: 3, contrast: 1.5 });
  p.part(skin, (m) => m.oval(10.6, 55 + d - up * 9, 2, 1.9), { base: sk, round: 2, contrast: 1 });
  if (wand) heldWand(p, wand, hx, hy, f.beat);
  p.part(robe, (m) => m.stroke([[30.6, 45 + d], [35, 48 + d - up * 3], [hx - 1, hy + 2]], 2.8, 3.3), { base: rb, round: 3, contrast: 1.5 });
  p.part(skin, (m) => m.oval(hx + 0.4, hy, 2.2, 2), { base: sk, round: 2, contrast: 1 });
  if (l.robe !== 1) p.flat(tm, (m) => m.stroke([[36, hy + 3.6], [39.6, hy + 4.4]], 0.6));

  // ---- collar
  if (l.robe === 2) { p.part(robe, (m) => m.blob([[14, 42 + d], [19, 46.6 + d], [24, 47.6 + d], [29, 46.6 + d], [34, 42 + d], [24, 39.6 + d]]), { base: rb + 0.6, round: 2, contrast: 1.4 }); p.part('gold', (m) => m.oval(24, 47 + d, 1.9, 1.9), { base: 5, round: 1.6 }); }
  else p.part(trim, (m) => m.blob([[17, 42 + d], [20, 45.6 + d], [24, 46.8 + d], [28, 45.6 + d], [31, 42 + d], [24, 40.6 + d]]), { base: tb, round: 2, contrast: 1.2 });

  // ---- head
  p.part(skin, (m) => m.blob([[15.4, 29 + n], [15.2, 36 + n], [18, 41 + n], [24, 43 + n], [30, 41 + n], [32.8, 36 + n], [32.6, 29 + n], [30, 23.6 + n], [24, 21.6 + n], [18, 23.6 + n]]), { base: sk, round: 5.4, contrast: 1.2 });
  const lashes = skin === 'night' || skin === 'deep' ? INK : INK;
  const ey = 32 + n, white = R.wax[4];
  if (f.blink) for (const x of [20, 27]) p.row(x, ey + 2, 3, lashes);
  else for (const x of [20, 27]) {
    if (l.eyes === 4 && x === 27) { p.flat(INK, (m) => m.oval(28.4, ey + 2, 2.6, 2.6)).flat(INK, (m) => m.stroke([[17, 29 + n], [32, 31.6 + n]], 0.5)); continue; }
    if (l.eyes === 1) { p.row(x - 1, ey + 1, 4, lashes).row(x, ey + 2, 2, INK).dot(x + 2, ey + 2, white).row(x, ey + 3, 2, INK); continue; }
    if (l.eyes === 2) { p.row(x, ey + 1, 3, white).row(x + 1, ey + 1, 2, INK).row(x + 1, ey + 2, 2, INK).row(x, ey + 2, 1, white); p.row(x - (x < 24 ? 0 : 1), ey, 4, lashes).dot(x < 24 ? 23 : 26, ey + 1, lashes); continue; }
    if (l.eyes === 5) { p.flat(INK, (m) => m.oval(x + 1.5, ey + 2, 2.2, 2.6)).dot(x + 1, ey + 1, white).dot(x + 2, ey + 3, R.rose[3]); continue; }
    p.flat(INK, (m) => m.rect(x, ey, 3, 4)).dots(white, [x + 1, ey + 1], [x + 2, ey + 1]).dot(x + 2, ey + 3, S[2]!);
  }
  if (l.eyes === 3) p.dots(S[2]!, [18, 37 + n], [20, 38 + n], [22, 37 + n], [27, 37 + n], [29, 38 + n], [31, 37 + n]);
  else p.dots(R.rose[l.skin > 1 ? 3 : 4], [18, 37 + n], [19, 37 + n], [30, 37 + n], [31, 37 + n]);
  p.dot(25, 36 + n, S[Math.max(1, sk - 2)]!).dot(26, 36 + n, S[Math.max(1, sk - 2)]!);
  if (f.cast) p.row(24, 39 + n, 3, INK).row(24, 40 + n, 2, R.gold[2]);
  else if (l.eyes === 2) p.row(23, 39 + n, 4, S[1]!); else p.row(23, 39 + n, 3, S[1]!).dot(26, 38 + n, S[1]!);

  // ---- beard
  const beard = (shape: Parameters<Paint['part']>[1], base = hb) => p.part(hairC, shape, { base, round: 3, contrast: 1.5, line: 'soft' });
  if (l.beard >= 2) {
    const long = l.beard === 3 ? 13 : 4;
    beard((m) => m.blob([[15, 35 + n], [16, 41 + n], [19, 43 + n + long * 0.5], [24, 44 + n + long], [29, 43 + n + long * 0.5], [32, 41 + n], [33, 35 + n], [30, 38 + n], [24, 37.6 + n], [18, 38 + n]]));
    p.row(23, 40 + n, 3, INK);
  }
  if (l.beard >= 1) beard((m) => m.blob([[24, 37 + n], [20, 37.4 + n], [16.6, 40.4 + n], [21, 40.2 + n], [24.4, 39 + n], [28, 40.2 + n], [32.4, 40.4 + n], [29, 37.4 + n]]), hb + 0.6);

  // ---- hair in front
  const front = (shape: Parameters<Paint['part']>[1]) => p.part(hairC, shape, { base: hb, round: 3, contrast: 1.6 });
  if (l.hair === 1) front((m) => m.blob([[14.6, 33 + n], [14, 26 + n], [18, 20.6 + n], [25, 19 + n], [32, 21.6 + n], [34, 27 + n], [33.4, 33 + n], [31.6, 28.4 + n], [26, 27 + n], [21, 28.8 + n], [17, 28 + n]]));
  if (l.hair === 2) front((m) => m.blob([[13, 38 + n], [12, 28 + n], [16, 21 + n], [24, 18.6 + n], [32, 21 + n], [36, 28 + n], [35, 38 + n], [32, 33 + n], [32, 29.4 + n], [24, 30 + n], [16, 29.4 + n], [16, 33 + n]]));
  if (l.hair === 3) front((m) => m.blob([[13, 42 + n], [12, 28 + n], [16, 21 + n], [24, 18.6 + n], [32, 21 + n], [36, 28 + n], [35, 42 + n], [32.4, 33 + n], [29, 26.4 + n], [23.4, 24 + n], [18, 27 + n], [15.6, 33 + n]]));
  if (l.hair === 4) front((m) => m.oval(17, 25 + n, 4.4, 4).oval(23, 22.6 + n, 4.6, 4).oval(30, 24 + n, 4.6, 4).oval(33, 29 + n, 3, 3.4).oval(15, 30 + n, 3, 3.4));
  if (l.hair === 5) front((m) => m.blob([[14, 36 + n], [13, 27 + n], [17, 21 + n], [24, 19 + n], [31, 21 + n], [35, 27 + n], [34, 36 + n], [31.6, 29 + n], [24.6, 23.6 + n], [24, 21 + n], [23.4, 23.6 + n], [16.4, 29 + n]]));
  if (l.hair === 6) front((m) => m.blob([[14.4, 32 + n], [14, 26 + n], [18, 21 + n], [24, 19 + n], [30, 21 + n], [34, 26 + n], [33.6, 32 + n], [31.6, 26.6 + n], [24, 24.6 + n], [16.4, 26.6 + n]]));
  if (l.hair === 7) front((m) => m.poly([[14, 33 + n], [13, 25 + n], [18, 20 + n], [30, 20 + n], [35, 25 + n], [34, 33 + n], [31, 27.6 + n], [28.6, 30 + n], [25, 26 + n], [21.6, 30 + n], [18, 27 + n]]));

  // ---- hat
  const hat = (shape: Parameters<Paint['part']>[1], base = cb, round = 5, folds?: NonNullable<Parameters<Paint['part']>[2]>['folds']) => p.part(hatC, shape, { base, round, contrast: 1.7, ...(folds ? { folds } : {}) });
  const brim = (y: number, w = 17) => hat((m) => m.blob([[24 - w, y], [24 - w * 0.7, y - 2.2], [24, y - 3], [24 + w * 0.7, y - 2.4], [24 + w, y - 0.6], [24 + w * 0.7, y + 1.6], [24, y + 2], [24 - w * 0.7, y + 1.8]]), cb, 2);
  if (l.hat === 1) {
    hat((m) => m.poly([[14.6, 27 + n], [17, 17 + n], [18.6, 10 + n], [25, 4 + n], [33, 2 + n], [36, 5 + n], [31, 8 + n], [29.6, 13 + n], [32, 19 + n], [33.6, 27 + n]]), cb, 5, [{ by: -1, shape: (m) => m.stroke([[19, 13 + n], [25, 14 + n], [29, 12 + n]], 0.6).stroke([[18, 19 + n], [23, 20 + n]], 0.6) }]);
    p.flat(tm, (m) => m.poly([[15.6, 21 + n], [32.6, 21 + n], [33.4, 25 + n], [14.8, 25 + n]])).flat(tl, (m) => m.poly([[15.6, 21 + n], [22, 21 + n], [21.6, 25 + n], [14.8, 25 + n]]));
    brim(27 + n);
  }
  if (l.hat === 2) {
    hat((m) => m.blob([[14, 27 + n], [14, 18 + n], [19, 13 + n], [25, 16 + n], [30, 13 + n], [34, 18 + n], [34, 27 + n]]), cb, 5, [{ by: -1, shape: (m) => m.stroke([[25, 16 + n], [25, 21 + n]], 0.7) }]);
    p.flat(tm, (m) => m.rect(14, 22 + n, 20, 3)).flat(tl, (m) => m.rect(14, 22 + n, 7, 3));
    p.part('stone', (m) => m.blob([[31, 23 + n], [34, 14 + n], [39, 8 + n], [39, 15 + n], [35, 22 + n]]), { base: 4, round: 2, contrast: 1.6 });
    brim(27.6 + n, 20);
  }
  if (l.hat === 3) hat((m) => m.blob([[12, 40 + n], [11.6, 28 + n], [15, 19 + n], [22, 13 + n], [27, 10 + n], [28, 14 + n], [33, 19 + n], [36.4, 28 + n], [36, 40 + n], [33, 42 + n], [33.6, 33 + n], [30, 26 + n], [24, 24 + n], [18, 26 + n], [14.6, 33 + n], [15, 42 + n]]), cb + 0.4, 4);
  if (l.hat === 4) {
    hat((m) => m.blob([[14, 27 + n], [15, 19 + n], [21, 13 + n], [30, 12 + n], [38, 18 + n], [41, 27 + n], [37, 26 + n], [34, 22 + n], [34, 27 + n]]), cb, 5);
    for (const [x, y] of [[20, 17], [26, 15], [32, 18], [25, 21], [37, 21]] as const) p.flat(tm, (m) => m.oval(x, y + n, 1.3, 1.3));
    p.part('wax', (m) => m.oval(40, 29 + n, 3, 3), { base: 3, round: 2.6 });
    p.part('wax', (m) => m.blob([[13, 26 + n], [24, 24 + n], [35, 26 + n], [35, 29.4 + n], [24, 28 + n], [13, 29.4 + n]]), { base: 3, round: 2 });
  }
  if (l.hat === 5) for (const s of [-1, 1] as const) p.part('wood', (m) => m.stroke([[24 + s * 7, 22 + n], [24 + s * 11, 14 + n], [24 + s * 11, 5 + n]], 1.7, 1).stroke([[24 + s * 10.6, 14 + n], [24 + s * 17, 9 + n]], 1.2, 0.8).stroke([[24 + s * 11, 9 + n], [24 + s * 6, 4 + n]], 1.1, 0.7), { base: 3, round: 1.6 });
  if (l.hat === 5) { p.flat(tm, (m) => m.stroke([[12, 15 + n], [12, 19 + n]], 0.8)).dot(12, 20 + n, R.gold[5]); }
  if (l.hat === 6) {
    p.part(hatC, (m) => m.stroke([[13, 20 + n], [8, 18 + n], [6, 12 + n]], 1.6, 1.2), { base: cb + 1, round: 1.6 });
    p.part(hatC, (m) => m.oval(37, 17 + n, 4.4, 5).cut((c) => c.oval(37, 17 + n, 2, 2.6)), { base: cb + 1, round: 1.6 });
    hat((m) => m.blob([[12, 18 + n], [15, 11 + n], [24, 9 + n], [33, 11 + n], [36, 18 + n], [33, 25 + n], [24, 27 + n], [15, 25 + n]]), cb + 1, 6);
    p.flat(tm, (m) => m.oval(20, 18 + n, 2, 2).oval(28, 18 + n, 2, 2).oval(24, 21 + n, 1.4, 1.4)).dots(tl, [20, 18 + n], [28, 18 + n]);
    p.part(hatC, (m) => m.oval(24, 9.4 + n, 6, 2).oval(24, 6.4 + n, 1.8, 1.8), { base: cb + 2, round: 1.8 });
    if (f.beat % 2) p.dots(R.stone[5], [5, 9 + n], [6, 7 + n], [5, 5 + n]); else p.dots(R.stone[5], [6, 9 + n], [5, 7 + n], [6, 5 + n]);
  }
  if (l.hat === 7) {
    p.part('wood', (m) => m.blob([[10, 20 + n], [14, 17 + n], [24, 18 + n], [34, 17 + n], [38, 20 + n], [34, 26 + n], [24, 28 + n], [14, 26 + n]]), { base: 2, round: 3, contrast: 1.8, folds: [{ by: 1, shape: (m) => m.stroke([[12, 21 + n], [24, 23 + n], [36, 21 + n]], 0.6).stroke([[15, 25 + n], [30, 25 + n]], 0.5) }] });
    p.flat(R.wood[4], (m) => m.stroke([[10, 20 + n], [6, 17 + n]], 0.5).stroke([[38, 21 + n], [42, 18 + n]], 0.5).stroke([[34, 26 + n], [38, 28 + n]], 0.5));
    p.part(hatC, (m) => m.blob([[18, 18 + n], [18, 13 + n], [22, 9 + n + (f.beat === 2 ? 1 : 0)], [27, 9 + n], [31, 14 + n], [30, 19 + n]]), { base: cb + 1, round: 4, contrast: 1.6 });
    p.part('gold', (m) => m.poly([[30, 13 + n], [35, 14.6 + n], [30, 16 + n]]), { base: 4, round: 1 }).flat(INK, (m) => m.rect(26, 12 + n, 2, f.blink ? 1 : 2));
  }
  if (l.hat === 8) {
    p.part('wood', (m) => { m.blob([[13, 26 + n], [14, 21 + n], [24, 23 + n], [34, 21 + n], [35, 26 + n], [24, 28 + n]]); for (const [x, y, t] of [[15, 13, -2], [20, 10, 1], [25, 7, 0], [30, 11, 2], [34, 13, 3]] as const) m.stroke([[x, 24 + n], [x + t, y + n]], 1.3, 0.7); }, { base: 3, round: 1.6 });
    p.flat(tm, (m) => m.oval(20, 24.6 + n, 1.6, 1.6).oval(29, 24.6 + n, 1.6, 1.6)).flat(tl, (m) => m.oval(24.6, 25 + n, 1.9, 1.9)).dot(24, 24 + n, white);
  }
  return p;
}
