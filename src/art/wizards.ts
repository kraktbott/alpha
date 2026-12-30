import { Paint, type Mask, type Pt } from './paint';
import { INK, RAMPS as R } from './palette';

/** Wizards stand on y = 61 in a 48 x 64 frame, facing right. */
export const WIZ = { w: 48, h: 64, foot: 62 } as const;

export interface Pose {
  /** Body sinks by this many pixels (breathing). */
  dip: number;
  /** Head and hat sink, one beat later. */
  nod: number;
  blink: boolean;
  /** 0-3: flames, wings and other loops. */
  beat: number;
  /** Arms up. */
  cast: boolean;
}

/** A living flame. (x, y) is the wick. */
export function flame(p: Paint, x: number, y: number, beat: number, size = 1): void {
  const lean = [0, 1, 0, -1][beat % 4]!, tall = [0, 1, 0, 1][beat % 4]!;
  const s = size;
  p.flat(R.gold[3], (m) => m.blob([[x - 2.6 * s, y - 2 * s], [x - 1.4 * s, y - 5 * s], [x + lean, y - (9 + tall) * s], [x + 1.8 * s, y - 5 * s], [x + 2.8 * s, y - 2 * s], [x, y + 0.6]]));
  p.flat(R.gold[4], (m) => m.blob([[x - 1.8 * s, y - 1.6 * s], [x - 0.8 * s, y - 4 * s], [x + lean * 0.7, y - (6.6 + tall) * s], [x + 1.2 * s, y - 4 * s], [x + 1.9 * s, y - 1.6 * s], [x, y + 0.4]]));
  p.flat(R.gold[6], (m) => m.oval(x + 0.1, y - 1.9 * s, 1.1 * s, 1.9 * s));
}

type EyeKind = 'round' | 'sleepy' | 'sharp';
/** Two eyes, looking right. (x, y) is the top-left of the left eye. */
export function eyes(p: Paint, x: number, y: number, gap: number, blink: boolean, kind: EyeKind = 'round', glint: string = R.wax[4]): void {
  for (const ex of [x, x + gap]) {
    if (blink) { p.row(ex, y + 2, 2, INK); continue; }
    if (kind === 'sleepy') p.row(ex - 1, y, 4, INK);
    if (kind === 'sharp') { p.row(ex, y, 3, INK); }
    p.col(ex, y + 1, 2, INK).col(ex + 1, y + 1, 2, INK);
    if (kind === 'round') p.row(ex, y, 2, INK);
    p.dot(ex + 1, y + 1, glint);
  }
}

function ottoline(p: Paint, f: Pose): void {
  const d = f.dip, n = f.nod;
  const up = f.cast ? 1 : 0;
  // Hair behind
  p.part('gold', (m) => m.blob([[15, 32 + n], [11, 39 + n], [10, 47 + d], [13, 50 + d], [17, 46 + d], [24, 40], [32, 46 + d], [35, 49 + d], [37, 45 + d], [35, 37 + n], [32, 31 + n]]), { base: 2, round: 3, contrast: 1, folds: [{ by: -1, shape: (m) => m.stroke([[13, 38], [12, 46]], 0.6).stroke([[35, 38], [35, 46]], 0.6) }] });
  // Robe
  p.part('rose', (m) => m.blob([[18, 43 + d], [15, 48 + d], [12.5, 55], [10.5, 61], [16, 62], [24, 61.6], [32, 62], [37.5, 61], [35, 55], [32.5, 48 + d], [29, 43 + d]]).keep((k) => k.rect(0, 0, 48, 62)), {
    base: 2, round: 6, contrast: 1.4, fall: 0.6,
    folds: [{ by: -1, shape: (m) => m.stroke([[21, 50 + d], [18.5, 56], [17.5, 62]], 0.7).stroke([[27, 51 + d], [29.5, 57], [30, 62]], 0.7) }, { by: 1, shape: (m) => m.stroke([[14, 57], [13, 61]], 0.6).stroke([[25, 54], [25, 61]], 0.5) }],
  });
  // Hem of dried wax
  p.flat(R.wax[1], (m) => m.rect(11, 60, 27, 2)).flat(R.wax[2], (m) => m.rect(11, 60, 25, 1).rect(13, 57, 3, 5).rect(20, 59, 3, 3).rect(27, 56, 3, 6).rect(33, 58, 3, 3)).flat(R.wax[3], (m) => m.rect(13, 57, 2, 3).rect(20, 59, 2, 1).rect(27, 56, 2, 4).rect(33, 58, 1, 2));
  // Arms: one holds a snuffer, the other cups a small flame
  const hy = 51 + d - up * 9;
  p.part('rose', (m) => m.stroke([[17, 46 + d], [12, 50 + d - up * 2], [9, hy]], 3, 3.4), { base: 3, round: 3, contrast: 1.3 });
  p.part('rose', (m) => m.stroke([[31, 46 + d], [35, 50 + d - up * 2], [39, hy]], 3, 3.4), { base: 2, round: 3, contrast: 1.3 });
  p.part('skin', (m) => m.oval(8.5, hy + 1, 2, 2), { base: 4, round: 2, contrast: 1 });
  p.part('skin', (m) => m.oval(40, hy + 1, 2.2, 1.8), { base: 3, round: 2, contrast: 1 });
  if (f.cast) flame(p, 40, hy - 1, f.beat, 1.3); else flame(p, 40, hy - 1, f.beat + 1, 0.75);
  // Collar
  p.part('wax', (m) => m.blob([[17, 42 + d], [20, 46 + d], [24, 47.5 + d], [28, 46 + d], [31, 42 + d], [24, 41 + d]]), { base: 2, round: 2, contrast: 1 });
  p.part('gold', (m) => m.oval(24, 47.5 + d, 1.6, 1.6), { base: 5, round: 1.5, contrast: 1 });
  // Face
  p.part('skin', (m) => m.blob([[16, 31 + n], [16, 37 + n], [18.5, 41.5 + n], [24, 43.6 + n], [29.5, 41.5 + n], [32, 37 + n], [32, 31 + n], [24, 28 + n]]), { base: 4, round: 5, contrast: 1.1 });
  p.row(17, 33 + n, 14, R.skin[2]).row(17, 34 + n, 14, R.skin[3]); // shadow of the brim
  eyes(p, 21, 35 + n, 6, f.blink, 'sleepy');
  p.dots(R.rose[4], [18, 39 + n], [19, 39 + n], [29, 39 + n], [30, 39 + n]);
  if (f.cast) p.row(24, 40 + n, 2, INK).row(24, 41 + n, 2, R.gold[2]); else p.row(23, 41 + n, 3, R.skin[1]).dot(26, 40 + n, R.skin[1]);
  // Fringe
  p.part('gold', (m) => m.poly([[15, 30 + n], [15, 37 + n], [17, 37 + n], [19, 33.5 + n], [24, 31.5 + n], [30, 33 + n], [32, 37 + n], [33.4, 36 + n], [33, 30 + n]]), { base: 3, round: 2, contrast: 1.2, line: 'none' });
  // Hat: a great candle that has been burning far too long
  p.part('wax', (m) => m.blob([[7, 30 + n], [10, 27.5 + n], [24, 26 + n], [38, 27.5 + n], [41, 30 + n], [38, 32.6 + n], [24, 33.4 + n], [10, 32.6 + n]]), { base: 3, round: 3, contrast: 1.3 });
  p.part('wax', (m) => m.poly([[15.6, 30 + n], [16.5, 20 + n], [18, 10 + n], [20, 7.6 + n], [23, 9 + n], [26, 7 + n], [29, 9 + n], [31, 20 + n], [32.4, 30 + n]]), {
    base: 3, round: 6, contrast: 1.8,
    folds: [{ by: -1, shape: (m) => m.stroke([[22, 14 + n], [21.5, 22 + n]], 0.5).poly([[26.5, 9 + n], [33, 9 + n], [33, 30 + n], [27.5, 30 + n]]) }, { by: -1, shape: (m) => m.rect(16, 28 + n, 17, 2) }],
  });
  p.row(20, 9 + n, 9, R.wax[2]).row(21, 8 + n, 7, R.gold[5]); // the melted pool at the top
  // Drips
  p.part('wax', (m) => m.stroke([[19, 9 + n], [18, 14 + n], [18, 18 + n]], 1.5, 1.9).stroke([[25, 8 + n], [25, 11 + n], [25, 15 + n]], 1.4, 1.8).stroke([[29.4, 10 + n], [30.6, 15 + n], [31, 22 + n]], 1.2, 1.8), { base: 4, round: 2, contrast: 1.2, line: 'none' });
  p.dots(R.wax[2], [18, 20 + n], [19, 20 + n], [25, 17 + n], [31, 24 + n], [32, 23 + n]);
  p.part('wax', (m) => m.stroke([[10, 31 + n], [10, 35 + n]], 1.2, 1.5).stroke([[38, 31 + n], [38, 37 + n]], 1.1, 1.6).stroke([[34, 32 + n], [34, 34 + n]], 1, 1.2), { base: 3, round: 1.5, contrast: 1.2 });
  p.flat(R.wax[3], (m) => m.rect(9, 30 + n, 3, 2).rect(37, 30 + n, 3, 2).rect(33, 31 + n, 2, 2));
  // Hat band
  p.part('rose', (m) => m.poly([[16.2, 24 + n], [31.6, 24 + n], [32.2, 28 + n], [15.8, 28 + n]]), { base: 2, round: 4, contrast: 1.4, line: 'none' });
  p.part('gold', (m) => m.rect(22, 23.5 + n, 5, 5).cut((c) => c.rect(24, 25 + n, 1, 2)), { base: 5, round: 1.5, contrast: 1, line: 'soft' });
  // Wick and flame
  p.col(24, 5 + n, 4, INK).dot(24, 6 + n, R.wood[2]);
  flame(p, 24.5, 7 + n, f.beat, 0.9);
}

function tam(p: Paint, f: Pose): void {
  const d = f.dip, n = f.nod;
  const up = f.cast ? 7 : 0;
  // Shovel over the shoulder
  p.part('wood', (m) => m.stroke([[38, 57 + d - up], [38, 20 + d - up]], 1.1, 1.1, false), { base: 3, round: 1.5 });
  p.part('stone', (m) => m.blob([[33, 20 + d - up], [33.4, 11 + d - up], [38, 6 + d - up], [42.6, 11 + d - up], [43, 20 + d - up], [38, 21.5 + d - up]]), { base: 3, round: 3, contrast: 1.6, folds: [{ by: -1, shape: (m) => m.stroke([[38, 12 + d - up], [38, 21 + d - up]], 0.6) }] });
  p.dots(R.moss[3], [35, 9 + d - up], [36, 8 + d - up], [36, 9 + d - up], [41, 10 + d - up]);
  // Coat: broad as a door
  p.part('night', (m) => m.blob([[11, 40 + d], [7, 47 + d], [6.5, 55], [6, 62], [24, 62.6], [40, 62], [39.6, 54], [38, 46 + d], [34, 40 + d], [24, 37 + d]]).keep((k) => k.rect(0, 0, 48, 62)), {
    base: 3, round: 7, contrast: 1.5, fall: 0.8,
    folds: [{ by: -1, shape: (m) => m.stroke([[23.5, 48], [23.5, 62]], 0.6).stroke([[13, 52], [12, 62]], 0.6).stroke([[33, 52], [34, 62]], 0.6) }],
  });
  p.dots(R.gold[4], [26, 53 + d], [26, 57]).dots(R.gold[2], [26, 54 + d], [26, 58]);
  p.part('wood', (m) => m.rect(9, 60, 11, 2.5).rect(27, 60, 11, 2.5), { base: 2, round: 1.5 });
  // Arm to the shovel
  p.part('night', (m) => m.stroke([[34, 44 + d], [38, 48 + d - up * 0.6], [38, 50 + d - up]], 3.6, 3), { base: 4, round: 3 });
  p.part('skin', (m) => m.oval(38, 50 + d - up, 2.6, 2.2), { base: 2, round: 2 });
  // Lantern arm
  p.part('night', (m) => m.stroke([[13, 43 + d], [8, 46 + d - up * 0.6], [7, 49 + d - up]], 3.8, 3), { base: 4, round: 3 });
  p.part('skin', (m) => m.oval(7, 50 + d - up, 2.4, 2), { base: 3, round: 2 });
  const ly = 53 + d - up;
  p.part('wood', (m) => m.rect(3, ly, 8, 8), { base: 1, round: 0 });
  p.flat(f.beat % 2 ? R.gold[4] : R.gold[5], (m) => m.rect(4, ly + 1, 6, 6)).flat(R.gold[6], (m) => m.rect(6, ly + 2 + (f.beat % 2), 2, 4));
  p.col(7, ly, 8, R.wood[1]).row(4, ly - 1, 6, R.wood[2]);
  // Beard
  p.part('stone', (m) => m.blob([[13, 33 + n], [12, 40 + n], [15, 48 + n], [20, 52 + n], [23, 55 + n], [27, 51 + n], [32, 47 + n], [35, 40 + n], [34, 33 + n]]), {
    base: 4, round: 5, contrast: 1.3, fall: 0.8,
    folds: [{ by: -1, shape: (m) => m.stroke([[18, 41 + n], [20, 49 + n]], 0.6).stroke([[24, 42 + n], [23.5, 52 + n]], 0.6).stroke([[29, 41 + n], [27.5, 48 + n]], 0.6) }],
  });
  // Face
  p.part('skin', (m) => m.blob([[15, 28 + n], [15, 35 + n], [19, 38.5 + n], [24, 39 + n], [30, 38 + n], [33, 35 + n], [33, 28 + n]]), { base: 3, round: 4, contrast: 1.1 });
  p.row(16, 29 + n, 16, R.skin[1]).row(16, 30 + n, 16, R.skin[2]);
  eyes(p, 20, 31 + n, 7, f.blink, 'sleepy');
  p.dots(R.skin[2], [19, 35 + n], [20, 35 + n], [28, 35 + n], [29, 35 + n]);
  p.part('skin', (m) => m.oval(25, 35.5 + n, 2.6, 2.2), { base: 4, round: 2, contrast: 1.2, line: 'soft' });
  // Moustache
  p.part('stone', (m) => m.blob([[24.5, 37 + n], [19, 37 + n], [15, 40.5 + n], [20, 41 + n], [24.5, 39.6 + n], [29, 41 + n], [34, 40.5 + n], [30, 37 + n]]), { base: 4, round: 2, contrast: 1.2, line: 'soft' });
  // Wide hat, flat as a paving slab
  p.part('wood', (m) => m.poly([[14, 28 + n], [15, 19 + n], [18, 16.6 + n], [24, 18 + n], [30, 16 + n], [33, 19 + n], [34, 28 + n]]), { base: 2, round: 4, contrast: 1.6, folds: [{ by: -1, shape: (m) => m.stroke([[24, 18 + n], [24.5, 22 + n]], 0.7) }] });
  p.part('stone', (m) => m.rect(14, 23 + n, 20, 3), { base: 2, round: 3, line: 'none' });
  p.part('wood', (m) => m.blob([[3, 27 + n], [8, 25.4 + n], [24, 25.2 + n], [40, 25.4 + n], [45, 27.4 + n], [40, 30 + n], [24, 30.6 + n], [8, 30 + n]]), { base: 2, round: 2.4, contrast: 1.7 });
  // A candle stub and a daisy: his two hat decorations
  p.part('wax', (m) => m.rect(29, 17.5 + n, 3, 6), { base: 3, round: 1.5 });
  flame(p, 30.5, 17 + n, f.beat, 0.5);
}

function isolde(p: Paint, f: Pose): void {
  const d = f.dip, n = f.nod;
  const up = f.cast ? 12 : 0;
  // Gown: a frozen waterfall
  p.part('ice', (m) => m.blob([[19.5, 36 + d], [19.6, 43 + d], [17.6, 50], [14, 57], [11, 62], [24, 62.6], [38, 62], [34.4, 57], [30.6, 50], [28.6, 43 + d], [28.6, 36 + d]]).keep((k) => k.rect(0, 0, 48, 62)), {
    base: 2, round: 5, contrast: 1.7,
    folds: [{ by: 1, shape: (m) => m.stroke([[22, 46 + d], [18, 61]], 0.6).stroke([[26, 48 + d], [28, 61]], 0.5) }, { by: -1, shape: (m) => m.stroke([[24, 46 + d], [23, 61]], 0.7).stroke([[28.6, 49], [33, 61]], 0.7) }],
  });
  for (const [x, h] of [[13, 3], [18, 2], [23, 4], [28, 2], [33, 3]] as const) p.flat(R.ice[4], (m) => m.poly([[x - 1.6, 62], [x, 62 - h - 1], [x + 1.6, 62]]));
  // Pointer: she is, above all, a teacher
  const hx = 37, hy = 44 + d - up;
  p.part('ice', (m) => m.stroke([[29, 38 + d], [33, 41 + d - up * 0.4], [hx - 1, hy]], 2, 2.4), { base: 2, round: 2.4 });
  p.part('stone', (m) => m.stroke([[hx - 1, hy + 5], [hx + 6, hy - 16]], 0.7, 0.6, false), { base: 4, round: 1 });
  p.part('ice', (m) => m.poly([[hx + 3.4, hy - 15], [hx + 6, hy - 22], [hx + 9, hy - 15], [hx + 6, hy - 12]]), { base: 4, round: 2 });
  p.part('skin', (m) => m.oval(hx, hy, 1.9, 1.9), { base: 4, round: 2 });
  // Other arm: folded behind a closed book
  p.part('ice', (m) => m.stroke([[19, 38 + d], [15, 43 + d], [19, 47 + d]], 2.2, 2.4), { base: 3, round: 2.4 });
  p.part('rose', (m) => m.poly([[16, 43 + d], [24, 41 + d], [25.5, 49 + d], [17.5, 51 + d]]), { base: 2, round: 1.5 });
  p.row(18, 50 + d, 7, R.wax[3]).dot(20, 45 + d, R.gold[5]).dot(21, 46 + d, R.gold[5]);
  p.part('skin', (m) => m.oval(20, 48.5 + d, 1.8, 1.5), { base: 4, round: 2 });
  // Collar of icicles
  p.part('ice', (m) => m.poly([[24, 39 + d], [14, 38 + d], [11.5, 30 + d], [16, 33 + d], [16.4, 27 + d], [20, 33 + d], [28, 33 + d], [32, 27 + d], [32, 33 + d], [36.5, 30 + d], [34, 38 + d]]), { base: 3, round: 2, contrast: 1.6 });
  // Face: narrow, pale, unimpressed
  p.part('skin', (m) => m.blob([[18, 23 + n], [18, 30 + n], [20, 34 + n], [24, 37 + n], [28, 34 + n], [30.4, 30 + n], [30.4, 23 + n]]), { base: 5, round: 4, contrast: 1 });
  eyes(p, 21, 27 + n, 6, f.blink, 'sharp', R.ice[4]);
  p.row(20, 26 + n, 3, R.ice[1]).row(26, 26 + n, 3, R.ice[1]);
  p.dot(25, 31 + n, R.skin[3]);
  if (f.cast) p.row(24, 33 + n, 2, INK); else p.row(23, 33 + n, 3, R.rose[2]);
  // Hair: swept up and frozen in place, spikes and all
  p.part('stone', (m) => m.poly([[16, 27 + n], [14.6, 19 + n], [10.6, 12 + n], [16.6, 14 + n], [15.6, 5 + n], [21, 11 + n], [24.4, 1.5 + n], [27.4, 11 + n], [33.4, 5.6 + n], [32, 14 + n], [38, 12.4 + n], [33.8, 19 + n], [32.4, 27 + n], [30.4, 22 + n], [24, 20.6 + n], [18.4, 22.4 + n]]), {
    base: 4, round: 4, contrast: 1.5, folds: [{ by: -1, shape: (m) => m.stroke([[21, 13 + n], [21.6, 20 + n]], 0.6).stroke([[28, 13 + n], [27, 20 + n]], 0.6) }],
  });
  p.flat(R.ice[4], (m) => m.poly([[22.8, 8 + n], [24.4, 2 + n], [25.8, 8 + n]]).poly([[11.4, 12.6 + n], [16, 14.4 + n], [15.6, 16.6 + n]]).poly([[37, 13 + n], [32.4, 14.6 + n], [33, 16.6 + n]]).poly([[16.3, 7 + n], [18.6, 10 + n], [17, 12 + n]]).poly([[32.6, 7.4 + n], [30, 10 + n], [31.4, 12 + n]]));
  p.dots(R.ice[5], [24, 4 + n], [24, 5 + n], [16, 8 + n], [32, 8 + n], [13, 13 + n]);
}

function loam(p: Paint, f: Pose): void {
  const d = f.dip, n = f.nod;
  const up = f.cast ? 6 : 0;
  // A hill that happens to be a man
  p.part('moss', (m) => m.blob([[24, 17 + n], [14, 20 + n], [8, 29 + n], [5, 40 + d], [2.6, 52], [1.6, 62], [24, 63], [46.4, 62], [45.4, 52], [43, 40 + d], [40, 29 + n], [34, 20 + n]]).keep((k) => k.rect(0, 0, 48, 62)), {
    base: 2, round: 11, contrast: 1.7,
    folds: [
      { by: -1, shape: (m) => { for (const [x, y] of [[10, 41], [17, 53], [31, 55], [39, 44], [7, 55], [41, 57], [24, 58]] as const) m.oval(x, y + d, 2.6, 1); } },
      { by: 1, shape: (m) => { for (const [x, y] of [[10, 39], [17, 51], [31, 53], [39, 42], [7, 53], [13, 29], [41, 55], [24, 56]] as const) m.oval(x, y + d, 2.4, 1.1); } },
    ],
  });
  // Grass along the bottom
  for (let x = 3; x < 46; x += 4) p.flat(R.moss[x % 3 ? 3 : 2], (m) => m.poly([[x - 1.5, 62], [x + (x % 2 ? 0.8 : -0.6), 57 + (x % 3)], [x + 1.5, 62]]));
  // Twig arms
  p.part('wood', (m) => m.stroke([[9, 45 + d], [4, 48 + d - up], [3, 52 + d - up * 2]], 1.8, 1.2).stroke([[3, 51 + d - up * 2], [1, 54 + d - up * 2.4]], 0.8).stroke([[3, 51 + d - up * 2], [5, 55 + d - up * 2.4]], 0.8), { base: 3, round: 1.5 });
  p.part('wood', (m) => m.stroke([[39, 45 + d], [44, 48 + d - up], [44.6, 52 + d - up * 2]], 1.8, 1.2).stroke([[44.6, 51 + d - up * 2], [42.6, 55 + d - up * 2.4]], 0.8).stroke([[44.6, 51 + d - up * 2], [46.8, 54 + d - up * 2.4]], 0.8), { base: 3, round: 1.5 });
  // Face in the moss
  p.part('skin', (m) => m.blob([[15.6, 32 + n], [15.4, 38 + n], [19, 42 + n], [24, 43 + n], [29.4, 42 + n], [32.8, 38 + n], [32.6, 32 + n], [24, 29.6 + n]]), { base: 2, round: 4, contrast: 1.2 });
  eyes(p, 19, 34 + n, 8, f.blink, 'round');
  p.part('skin', (m) => m.oval(24.4, 38 + n, 3.2, 2.6), { base: 3, round: 2.4, contrast: 1.3, line: 'soft' });
  // Heavy brows and beard, both growing
  p.part('moss', (m) => m.blob([[16, 33.4 + n], [18, 31 + n], [23, 32.4 + n], [22, 34.4 + n]]).blob([[33, 33.4 + n], [31, 31 + n], [26, 32.4 + n], [27, 34.4 + n]]), { base: 4, round: 1.5, line: 'soft' });
  p.part('moss', (m) => m.blob([[14, 40 + n], [20, 41 + n], [24.4, 40.6 + n], [29, 41 + n], [35, 40 + n], [33, 48 + n], [28, 53 + n], [25, 57 + n], [20, 52 + n], [15.6, 47 + n]]), {
    base: 4, round: 4, contrast: 1.4, fall: 1, line: 'soft', folds: [{ by: -1, shape: (m) => m.stroke([[20, 44 + n], [21.6, 51 + n]], 0.6).stroke([[25, 44 + n], [25, 53 + n]], 0.6).stroke([[30, 44 + n], [28, 50 + n]], 0.6) }],
  });
  if (f.cast) p.flat(INK, (m) => m.oval(24.5, 43 + n, 2, 1.4));
  // Toadstools where a hat would be
  p.part('wax', (m) => m.poly([[19, 22 + n], [21, 11 + n], [28, 11 + n], [30, 22 + n], [24.5, 23.4 + n]]), { base: 3, round: 2.4 });
  p.part('gold', (m) => m.blob([[10, 13 + n], [12, 7 + n], [18, 2.4 + n], [25, 1 + n], [32, 2.6 + n], [37.4, 7.6 + n], [39, 13 + n], [32, 14.6 + n], [24, 15 + n], [16, 14.6 + n]]), { base: 2, round: 6, contrast: 1.6 });
  p.flat(R.wax[4], (m) => m.oval(19, 7 + n, 2.4, 1.8).oval(28, 5 + n, 1.8, 1.3).oval(33.6, 10.4 + n, 2, 1.4).oval(25, 10.6 + n, 1.5, 1.1).oval(14, 11.6 + n, 1.3, 0.9));
  p.row(16, 14 + n, 17, R.wax[1]);
  p.part('wax', (m) => m.stroke([[37, 25 + n], [38, 20 + n]], 1.3), { base: 3, round: 1.4 });
  p.part('rose', (m) => m.blob([[33.6, 20 + n], [36, 16 + n], [39, 15.4 + n], [42, 17 + n], [43, 20.4 + n], [38, 21.4 + n]]), { base: 3, round: 2.6 });
  p.dots(R.rose[5], [37, 17 + n], [40, 18 + n]);
}

function pim(p: Paint, f: Pose): void {
  const hover = [0, 0, 1, 1][f.beat % 4]! + f.dip;
  const y = hover - (f.cast ? 2 : 0), n = y + f.nod - f.dip;
  // The book he never returned. It flies, he steers, roughly.
  p.part('rose', (m) => m.poly([[3, 53 + y], [23.5, 58 + y], [45, 52 + y], [45, 55.4 + y], [23.5, 61.4 + y], [3, 56.4 + y]]), { base: 2, round: 1.6, contrast: 1.4 });
  p.part('wax', (m) => m.blob([[4, 51 + y], [11, 47.6 + y], [19, 49 + y], [23.6, 53 + y], [23.6, 57 + y], [13, 54 + y]]), { base: 3, round: 2.4, line: 'soft' });
  p.part('wax', (m) => m.blob([[44, 50 + y], [37, 46.6 + y], [29, 48 + y], [23.6, 53 + y], [23.6, 57 + y], [34, 53 + y]]), { base: 3, round: 2.4, line: 'soft' });
  for (const [x, yy] of [[8, 51], [12, 51], [35, 50], [39, 49]] as const) p.row(x, yy + y, 3, R.wax[1]);
  // Legs folded
  p.part('wood', (m) => m.stroke([[18, 49 + y], [23, 52 + y], [30, 51 + y]], 2.4, 2), { base: 2, round: 2 });
  // Smock, two sizes up
  p.part('gold', (m) => m.blob([[18, 38 + y], [14, 44 + y], [13.6, 50 + y], [24, 52 + y], [34, 49.6 + y], [33, 43 + y], [29, 38 + y]]), { base: 2, round: 5, contrast: 1.6, folds: [{ by: -1, shape: (m) => m.stroke([[24, 42 + y], [24, 51 + y]], 0.6) }] });
  // Arms
  const hy = f.cast ? 33 + y : 46 + y;
  p.part('gold', (m) => m.stroke([[17, 40.6 + y], [12, 43 + y], [11, 47 + y]], 2.4, 2.8), { base: 3, round: 2.6 });
  p.part('skin', (m) => m.oval(11, 48.6 + y, 1.8, 1.6), { base: 4, round: 2 });
  p.part('gold', (m) => m.stroke([[30, 40.6 + y], [35, 42 + y - (f.cast ? 3 : 0)], [37, hy]], 2.4, 2.8), { base: 2, round: 2.6 });
  // Quill as big as he is
  p.part('stone', (m) => m.blob([[37, hy - 1], [36, hy - 9], [38, hy - 18], [43, hy - 25], [44.6, hy - 16], [42.6, hy - 7], [38.6, hy - 1]]), { base: 4, round: 2.4, contrast: 1.4, folds: [{ by: -2, shape: (m) => m.stroke([[37.6, hy], [39.6, hy - 11], [42.6, hy - 23]], 0.45) }] });
  p.part('skin', (m) => m.oval(37.4, hy + 1, 1.9, 1.8), { base: 4, round: 2 });
  // Bow, tied by someone in a hurry
  p.part('ice', (m) => m.poly([[23.6, 40 + n], [17, 36.6 + n], [17, 43.4 + n]]).poly([[24.4, 40 + n], [31, 36.6 + n], [31, 43.4 + n]]), { base: 3, round: 2 });
  p.part('ice', (m) => m.oval(24, 40 + n, 1.6, 1.8), { base: 4, round: 1.5 });
  // Straw hair, everywhere
  p.part('wax', (m) => m.blob([[13, 26 + n], [9.6, 31 + n], [11, 36.6 + n], [15, 38.4 + n], [18, 34 + n], [30, 34 + n], [33, 38 + n], [37, 36 + n], [38, 31 + n], [35, 26 + n]]), { base: 2, round: 2.6, contrast: 1.6 });
  // Face: freckles, an ink smudge, one eye lost to the hat
  p.part('skin', (m) => m.blob([[15.4, 26 + n], [15, 32 + n], [18, 37 + n], [24, 38.6 + n], [30, 37 + n], [33, 32 + n], [32.4, 26 + n]]), { base: 3, round: 5, contrast: 1.1 });
  p.row(17, 27 + n, 15, R.skin[1]).row(17, 28 + n, 15, R.skin[2]);
  if (f.blink) eyes(p, 20, 29 + n, 8, true);
  else for (const x of [19, 27]) p.flat(INK, (m) => m.rect(x, 29 + n, 3, 4)).dot(x + 1, 30 + n, R.wax[4]).dot(x + 2, 30 + n, R.wax[4]).dot(x + 2, 32 + n, R.ice[3]);
  p.dots(R.skin[1], [18, 34 + n], [20, 35 + n], [30, 34 + n], [28, 35 + n], [31, 35 + n]);
  p.dots(R.night[2], [17, 32 + n], [17, 33 + n], [16, 33 + n]);
  if (f.cast) p.row(23, 35 + n, 4, INK).row(23, 36 + n, 4, R.gold[2]); else p.row(23, 36 + n, 3, INK).dot(26, 35 + n, INK).dot(24, 37 + n, R.wax[4]);
  p.part('wax', (m) => m.poly([[15, 29 + n], [14, 24 + n], [34, 24 + n], [33.6, 30 + n], [30.6, 27.4 + n], [27, 29.4 + n], [23, 27.4 + n], [19, 30 + n], [17, 28 + n]]), { base: 2, round: 2, contrast: 1.4, line: 'soft' });
  // A hat that belonged to somebody larger
  p.part('gold', (m) => m.blob([[15, 24 + n], [16, 16 + n], [15, 10 + n], [10, 7 + n], [6, 9 + n], [5, 14 + n], [3, 11 + n], [5.4, 5.4 + n], [12, 2.8 + n], [21, 4 + n], [28, 9 + n], [32, 16 + n], [34, 24 + n]]), {
    base: 2, round: 5, contrast: 1.7, folds: [{ by: -1, shape: (m) => m.stroke([[17, 9 + n], [22, 12 + n]], 0.7).stroke([[17, 17 + n], [22, 18.6 + n]], 0.6) }],
  });
  p.part('ice', (m) => m.poly([[15.4, 19.6 + n], [33, 19 + n], [34, 23.4 + n], [15, 23.6 + n]]), { base: 2, round: 3, line: 'none' });
  p.part('gold', (m) => m.blob([[7, 25.8 + n], [12, 23 + n], [24, 22.4 + n], [36, 23 + n], [41, 25 + n], [36, 27 + n], [24, 27.4 + n], [12, 27.6 + n]]), { base: 2, round: 2, contrast: 1.7 });
  // A patch, and a bookmark for a tassel
  p.part('ice', (m) => m.poly([[21, 11 + n], [26, 12 + n], [25, 16.6 + n], [20.4, 15.6 + n]]), { base: 3, round: 1, line: 'soft' });
  p.part('rose', (m) => m.poly([[2.4, 14 + n], [6, 14 + n], [6, 21 + n], [4.2, 19.4 + n], [2.4, 21 + n]]), { base: 3, round: 1.4 });
}

function vesper(p: Paint, f: Pose): void {
  const d = f.dip, n = f.nod;
  const w = f.cast ? 3 : [0, 1, 2, 1][f.beat % 4]!; // wing lift
  for (const s of [-1, 1] as const) {
    const X = (x: number) => 24 + s * x;
    // Lower wings, then upper wings
    p.part('wax', (m) => m.blob([[X(4), 42 + d], [X(13), 44 + d], [X(19), 50 + d - w], [X(17), 58 + d - w], [X(11), 59 + d], [X(5), 52 + d]]), { base: 1, round: 4, contrast: 1.4 });
    p.part('wax', (m) => m.blob([[X(3), 40 + d], [X(8), 32 + d - w], [X(16), 24 + d - w * 2], [X(23), 21 + d - w * 2], [X(23.4), 31 + d - w], [X(20), 41 + d], [X(12), 47 + d], [X(5), 46 + d]]), {
      base: 2, round: 5, contrast: 1.4,
      folds: [{ by: -1, shape: (m) => m.stroke([[X(5), 41 + d], [X(14), 33 + d - w], [X(21), 25 + d - w * 2]], 0.6).stroke([[X(6), 43 + d], [X(15), 40 + d], [X(21), 34 + d - w]], 0.6) }],
    });
    // Eyespots. They watch.
    p.flat(R.rose[1], (m) => m.oval(X(16), 33.6 + d - w, 3.6, 3.6)).flat(R.rose[4], (m) => m.oval(X(16), 33.6 + d - w, 2.6, 2.6)).flat(INK, (m) => m.oval(X(16), 33.6 + d - w, 1.5, 1.7)).dot(X(16) - 1, 32 + d - w, R.wax[4]);
    p.flat(R.wood[2], (m) => m.stroke([[X(23), 23 + d - w * 2], [X(23), 31 + d - w], [X(20), 40 + d]], 0.7));
  }
  // Gown: a wedding dress, a long time ago
  p.part('stone', (m) => m.blob([[20, 38 + d], [18.6, 46 + d], [15.4, 55], [13, 62], [24, 62.8], [35, 62], [32.6, 55], [29.4, 46 + d], [28, 38 + d]]).keep((k) => k.rect(0, 0, 48, 62)), {
    base: 4, round: 5, contrast: 1.6, fall: 1.2, folds: [{ by: -1, shape: (m) => m.stroke([[22, 47 + d], [19.6, 61]], 0.6).stroke([[26.4, 47 + d], [28.6, 61]], 0.6) }],
  });
  for (const [x, y] of [[17, 60], [21, 61], [26, 61], [30, 60]] as const) p.clear(x, y);
  // Fur ruff
  p.part('wax', (m) => m.blob([[16, 37 + d], [19, 34 + d], [24, 33 + d], [29, 34 + d], [32, 37 + d], [30, 41.6 + d], [24, 43.4 + d], [18, 41.6 + d]]), { base: 3, round: 3, contrast: 1.5, folds: [{ by: -1, shape: (m) => m.stroke([[20, 39 + d], [20, 42 + d]], 0.5).stroke([[24, 40 + d], [24, 43 + d]], 0.5).stroke([[28, 39 + d], [28, 42 + d]], 0.5) }] });
  // Hands around a very small lamp
  const hy = 48 + d - (f.cast ? 3 : 0);
  p.part('stone', (m) => m.stroke([[18.4, 42 + d], [18, 46 + d], [22, hy + 1]], 1.7).stroke([[29.6, 42 + d], [30, 46 + d], [26, hy + 1]], 1.7), { base: 4, round: 2 });
  p.part('gold', (m) => m.rect(22, hy - 3, 4, 5), { base: f.beat % 2 ? 5 : 6, round: 0 });
  p.row(22, hy - 4, 4, R.wood[2]).row(22, hy + 2, 4, R.wood[2]).col(24, hy - 2, 3, R.wax[4]);
  p.dots(R.skin[4], [21, hy], [21, hy + 1], [26, hy], [26, hy + 1]);
  // Face
  p.part('skin', (m) => m.blob([[17, 24 + n], [17, 30 + n], [19.6, 34.6 + n], [24, 36.6 + n], [28.4, 34.6 + n], [31, 30 + n], [31, 24 + n]]), { base: 5, round: 4, contrast: 1 });
  // Large dark moth eyes
  for (const x of [19, 26]) {
    if (f.blink) { p.row(x, 31 + n, 3, INK); continue; }
    p.flat(R.rose[0], (m) => m.oval(x + 1.5, 29.5 + n, 1.9, 2.6)).dot(x + 1, 28 + n, R.rose[5]).dot(x + 2, 31 + n, R.rose[3]);
  }
  p.dots(R.rose[4], [18, 32 + n], [30, 32 + n]);
  p.row(23, 34 + n, 2, f.cast ? INK : R.rose[2]);
  // Hair and veil
  p.part('wood', (m) => m.blob([[15.6, 30 + n], [15, 22 + n], [18, 16.4 + n], [24, 14.6 + n], [30, 16.4 + n], [33, 22 + n], [32.4, 30 + n], [30.6, 25 + n], [27, 22.4 + n], [24, 24.4 + n], [20.6, 22.4 + n], [17.4, 25 + n]]), { base: 1, round: 3.4, contrast: 1.5 });
  p.part('wax', (m) => m.blob([[17, 19 + n], [20, 14.6 + n], [24, 13 + n], [28, 14.6 + n], [31, 19 + n], [27, 17.6 + n], [24, 17 + n], [21, 17.6 + n]]), { base: 3, round: 1.8, contrast: 1.4 });
  p.dots(R.rose[4], [20, 16 + n], [24, 14 + n], [28, 16 + n]);
  // Feathered antennae
  for (const s of [-1, 1] as const) {
    const path: Pt[] = [[24 + s * 3, 14 + n], [24 + s * 6, 7 + n - w * 0.4], [24 + s * 12, 3 + n - w * 0.6]];
    p.part('wax', (m) => m.stroke(path, 1, 0.5), { base: 2, round: 1.2 });
    for (let i = 0; i < 4; i++) { // comb teeth
      const x = 24 + s * (6 + i * 1.9), y = 8.4 + n - i * 1.7 - w * 0.5;
      p.flat(R.wax[2], (m) => m.stroke([[x, y], [x + s * 2.4, y + 2.2 - i * 0.3]], 0.6)).flat(R.wax[3], (m) => m.stroke([[x, y - 0.6], [x - s * 1.4, y - 3 + i * 0.3]], 0.6));
    }
  }
}

export const WIZARD_ART: Record<string, (p: Paint, f: Pose) => void> = { ottoline, tam, isolde, loam, pim, vesper };

const still: Pose = { dip: 0, nod: 0, blink: false, beat: 0, cast: false };
/** idle x4, blink, cast x2, hurt */
export const POSES: readonly Pose[] = [
  still,
  { ...still, dip: 1, beat: 1 },
  { ...still, dip: 1, nod: 1, beat: 2 },
  { ...still, nod: 1, beat: 3 },
  { ...still, blink: true, beat: 1 },
  { ...still, cast: true, beat: 0 },
  { ...still, cast: true, beat: 1, nod: -1 },
  { ...still, dip: 2, nod: 2, blink: true, beat: 2 },
];

export function drawWizard(id: string, pose: Pose): Paint {
  const p = new Paint(WIZ.w, WIZ.h);
  WIZARD_ART[id]!(p, pose);
  return p;
}
export type { Mask, Pt };
