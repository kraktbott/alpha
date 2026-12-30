import { Paint } from './paint';
import { INK, RAMPS as R } from './palette';
import { flame } from './wizards';

/** Icons: 20 x 20. */
export const ICON = 20;
export const ICON_ART: Record<string, (p: Paint) => void> = {
  // ---- spells
  tallow(p) {
    p.part('wax', (m) => m.poly([[5, 18], [5, 9], [15, 8], [15, 18]]), { base: 3, round: 4, contrast: 1.6 });
    p.part('wax', (m) => m.stroke([[6, 9], [6, 14]], 1.4, 1.8).stroke([[11, 9], [11, 12]], 1.4, 1.8).stroke([[14.6, 9], [15, 16]], 1.2, 1.8), { base: 4, round: 2, line: 'soft' });
    flame(p, 10, 8, 1, 0.8);
  },
  snuff(p) {
    p.part('wood', (m) => m.stroke([[18, 2], [11, 7]], 1.1), { base: 3, round: 1.4 });
    p.part('gold', (m) => m.poly([[6.6, 5], [11.4, 5], [14, 14], [4, 14]]), { base: 4, round: 4, contrast: 2 });
    p.row(4, 13, 10, R.gold[2]);
    p.flat(R.stone[4], (m) => m.stroke([[9, 19], [7, 17.6], [10, 16]], 0.7)).dots(R.gold[4], [12, 17], [5, 18]);
  },
  grievances(p) {
    for (const [x, y, c] of [[3, 3, 0], [11, 1, 1], [7, 7, 1], [14, 8, 0], [2, 12, 1], [10, 14, 0]] as const) {
      p.part(c ? 'rose' : 'wax', (m) => m.poly([[x, y], [x + 6, y + 0.5], [x + 5.6, y + 5], [x + 0.4, y + 4.6]]), { base: 3, round: 1 });
      p.dots(INK, [x + 1, y + 1], [x + 4, y + 1], [x + 2, y + 3], [x + 3, y + 3]);
    }
  },
  shoulder(p) {
    p.part('ice', (m) => m.blob([[2, 19], [3, 10], [8, 6], [14, 7], [18, 13], [18.6, 19]]), { base: 2, round: 5, contrast: 1.8 });
    p.part('ice', (m) => m.poly([[3, 11], [2, 3], [7, 7.6]]).poly([[7, 8], [10, 0.6], [13, 8]]).poly([[13, 8], [18, 4], [17.4, 12.6]]), { base: 4, round: 2, contrast: 1.8 });
    p.flat(R.ice[5], (m) => m.stroke([[5, 13], [8, 10]], 0.7)).row(3, 17, 15, R.ice[1]);
  },
  hedge(p) {
    p.part('moss', (m) => m.blob([[2, 18], [1.6, 8], [4, 4], [8, 5], [10, 3], [13, 5], [16, 4], [18.4, 8], [18, 18]]), { base: 3, round: 5, contrast: 1.7, folds: [{ by: -1, shape: (m) => m.oval(5, 14, 1.6, 0.8).oval(14, 15, 1.8, 0.8).oval(9, 17, 1.6, 0.8) }] });
    p.dots(INK, [6, 9], [6, 10], [13, 9], [13, 10]).row(8, 12, 4, INK).dots(R.rose[4], [4, 7], [15, 7], [16, 13], [4, 16]);
  },
  moon(p) {
    p.part('wax', (m) => m.oval(11, 8.6, 7.4, 7.4), { base: 3, round: 6, contrast: 1.7 });
    p.flat(R.wax[2], (m) => m.oval(8, 7, 1.7, 1.4).oval(13, 11, 2, 1.7).oval(13, 5, 1, 1));
    for (const x of [3, 7, 11]) p.flat(R.night[6], (m) => m.stroke([[x, 19.4], [x + 1.4, 16.4]], 0.5));
    p.dots(R.gold[5], [2, 3], [18, 17], [16, 19]);
  },
  encore(p) {
    p.flat(INK, (m) => m.rect(1, 2, 18, 17)).flat(R.gold[5], (m) => m.poly([[10, 5], [6, 17], [14, 17]])).flat(R.gold[6], (m) => m.oval(10, 16.4, 4, 1.4));
    p.part('rose', (m) => m.blob([[1, 3], [9, 3], [7.6, 8], [3.6, 12], [4.4, 18.4], [1, 18.4]]).blob([[19, 3], [11, 3], [12.4, 8], [16.4, 12], [15.6, 18.4], [19, 18.4]]), { base: 3, round: 3, contrast: 1.7 });
    p.part('gold', (m) => m.rect(1, 1, 18, 2.4), { base: 4, round: 1 }).dots(R.gold[5], [3, 11], [4, 12], [16, 11], [15, 12]);
  },
  broth(p) {
    p.part('stone', (m) => m.blob([[7, 12], [5.6, 6], [8, 1.8], [12, 1.8], [14.4, 6], [13, 12]]), { base: 5, round: 3, contrast: 1.2 });
    p.dots(INK, [8, 5], [8, 6], [11, 5], [11, 6]).row(9, 8, 2, INK);
    p.part('wood', (m) => m.blob([[1.4, 11], [18.6, 11], [16.4, 16.6], [12, 18.6], [8, 18.6], [3.6, 16.6]]), { base: 3, round: 3.4, contrast: 1.8 });
    p.flat(R.moss[4], (m) => m.oval(10, 11.6, 7.4, 1.4)).dots(R.moss[5], [6, 11], [13, 12]).row(8, 11, 4, R.stone[5]);
  },
  whistle(p) {
    p.part('wax', (m) => m.stroke([[3, 9], [12, 9]], 2.4, 2.4, false).oval(12, 12, 5, 5), { base: 3, round: 3, contrast: 1.8 });
    p.flat(INK, (m) => m.rect(8, 6, 3, 3).oval(12, 12.4, 1.8, 1.8));
    p.part('rose', (m) => m.stroke([[16, 14], [18, 17], [15, 19]], 0.9), { base: 3, round: 1 });
    for (const [x, y] of [[5, 2], [13, 2]] as const) p.flat(R.gold[5], (m) => m.oval(x, y + 2, 1.5, 1.2).stroke([[x + 1, y + 2], [x + 1, y - 2], [x + 3, y - 1]], 0.5));
  },
  gate(p) {
    p.part('stone', (m) => m.poly([[1, 19], [1, 6], [5, 2], [15, 2], [19, 6], [19, 19]]).cut((c) => c.poly([[4, 20], [4, 9], [7, 6], [13, 6], [16, 9], [16, 20]])), { base: 3, round: 2, contrast: 1.7 });
    p.flat(INK, (m) => m.poly([[4, 19], [4, 9], [7, 6], [13, 6], [16, 9], [16, 19]]));
    p.flat(R.wood[4], (m) => { for (const x of [5, 9, 13]) m.rect(x, 7, 2, 9).poly([[x, 16], [x + 2, 16], [x + 1, 19]]); }).flat(R.wood[2], (m) => m.rect(4, 9, 12, 1).rect(4, 13, 12, 1));
  },
  stare(p) {
    p.part('gold', (m) => m.rect(2, 1, 16, 18), { base: 3, round: 2.4, contrast: 1.8 });
    p.flat(R.night[1], (m) => m.rect(5, 4, 10, 12)).part('skin', (m) => m.oval(10, 10, 4, 5), { base: 3, round: 3, line: 'none' });
    p.flat(R.wax[4], (m) => m.oval(8, 9, 1.7, 1.7).oval(12.4, 9, 1.7, 1.7)).dots(INK, [8, 9], [12, 9]).row(8, 13, 4, R.skin[1]);
    p.flat(R.wood[1], (m) => m.oval(10, 5.4, 4, 1.6)).dots(R.rose[4], [3, 2], [16, 2], [3, 17], [16, 17]);
  },
  briar(p) {
    p.part('moss', (m) => m.stroke([[2, 18], [6, 12], [12, 12], [17, 5]], 1.5, 1.1).poly([[5, 13], [3, 8], [8, 11]]).poly([[11, 12], [13, 17], [14, 11]]).poly([[14, 9], [12, 5], [16, 7]]), { base: 3, round: 1.5, contrast: 1.6 });
    p.part('rose', (m) => m.oval(16, 4.6, 3.4, 3.4), { base: 3, round: 3, contrast: 1.8 }).dots(R.rose[1], [16, 4], [17, 5], [15, 5]);
    p.part('rose', (m) => m.oval(6, 16.6, 2.2, 2), { base: 4, round: 2 });
  },
  furniture(p) {
    p.part('wood', (m) => m.stroke([[5, 3], [5, 19]], 1.2, 1.2, false).stroke([[14, 12], [14, 19]], 1.1, 1.1, false).stroke([[5, 12], [15, 12]], 1.6, 1.6, false).stroke([[5, 5], [9, 5]], 1, 1, false), { base: 3, round: 1.4, contrast: 1.7 });
    flame(p, 12, 11, 1, 1.15); flame(p, 5, 6, 2, 0.7);
    p.dots(R.gold[5], [2, 9], [17, 3], [18, 8], [8, 2]);
  },
  window(p) {
    p.part('wood', (m) => m.rect(2, 2, 16, 16), { base: 3, round: 2, contrast: 1.6 });
    p.flat(R.night[2], (m) => m.rect(4, 4, 5, 5).rect(11, 4, 5, 5).rect(4, 11, 5, 5).rect(11, 11, 5, 5));
    p.dots(R.ice[5], [5, 5], [7, 7], [12, 6], [14, 5], [13, 8], [5, 13], [7, 12], [6, 15], [12, 12], [15, 14], [13, 15]);
    p.flat(R.ice[5], (m) => m.blob([[1, 19], [2, 16.6], [6, 17.4], [10, 16.4], [14, 17.4], [18, 16.4], [19, 19]]));
  },
  lake(p) {
    p.part('wood', (m) => m.rect(1, 1, 9, 16), { base: 2, round: 2, contrast: 1.6 }).dots(R.gold[5], [7, 9]);
    p.part('ice', (m) => m.blob([[4, 19], [6, 10], [9, 4], [14, 2.4], [18.6, 5], [17, 7], [14, 6.6], [13, 10], [19, 13], [19.4, 19]]), { base: 3, round: 4, contrast: 1.9 });
    p.flat(R.ice[5], (m) => m.stroke([[9, 6], [13, 3.6], [17, 5]], 0.8)).dots(R.ice[5], [17, 9], [15, 9], [8, 14], [12, 16], [16, 17]).dots(INK, [11, 8], [11, 9]);
  },
  dip(p) {
    p.part('night', (m) => m.blob([[4, 19], [3, 13], [6, 10], [6, 8], [13, 8], [13, 10], [16, 13], [15, 19]]), { base: 4, round: 4, contrast: 1.9 });
    p.flat(INK, (m) => m.oval(9.5, 8.6, 3.4, 1)).part('wax', (m) => m.poly([[9, 9], [12, 3], [18.6, 0.6], [17, 6], [11, 10]]), { base: 3, round: 2, contrast: 1.7 });
    p.flat(R.wax[1], (m) => m.stroke([[9.6, 9], [17, 2]], 0.5)).flat(R.wax[4], (m) => m.rect(6, 13, 7, 3)).dots(R.rose[3], [8, 14], [9, 14], [10, 14]);
  },
  moths(p) {
    for (const [x, y, k] of [[6, 6, 1.1], [14.4, 11, 1], [6, 15.4, 0.8]] as const) {
      p.part('wax', (m) => m.blob([[x, y], [x - 4 * k, y - 3.6 * k], [x - 5 * k, y], [x - 3 * k, y + 3 * k]]).blob([[x, y], [x + 4 * k, y - 3.6 * k], [x + 5 * k, y], [x + 3 * k, y + 3 * k]]), { base: 3, round: 2, contrast: 1.6 });
      p.flat(R.wood[1], (m) => m.oval(x, y + 0.4, 0.8, 2.4 * k)).dots(R.rose[4], [Math.round(x - 3 * k), Math.round(y - 1)], [Math.round(x + 2.6 * k), Math.round(y - 1)]);
    }
    p.dots(R.gold[5], [14, 3], [17, 5], [12, 18]);
  },
  digin(p) {
    p.part('wood', (m) => m.blob([[1, 19], [2, 14], [6, 11.6], [14, 11.6], [18, 14], [19, 19]]), { base: 2, round: 4, contrast: 1.7 });
    p.flat(INK, (m) => m.oval(10, 14.4, 5, 2.6)).part('stone', (m) => m.blob([[6, 15], [6.4, 9], [10, 6], [13.6, 9], [14, 15]]), { base: 3, round: 3, contrast: 1.7 });
    p.flat(R.gold[5], (m) => m.rect(8, 10, 1.4, 1.4).rect(11.4, 10, 1.4, 1.4)).dots(R.rose[4], [10, 12]).dots(R.wood[4], [4, 13], [16, 14], [3, 16], [15, 17]).flat(R.wood[3], (m) => m.rect(5, 15, 10, 1));
    p.dots(R.gold[5], [3, 5], [16, 4], [10, 2]);
  },
  stampede(p) {
    for (const [x, y, c] of [[5, 7, 'wood'], [14, 6, 'stone'], [10, 13, 'wax']] as const) {
      p.part(c, (m) => m.oval(x, y, 4.2, 3.6).poly([[x - 3.6, y - 1], [x - 3, y - 5.6], [x - 0.6, y - 2.6]]).poly([[x + 3.6, y - 1], [x + 3, y - 5.6], [x + 0.6, y - 2.6]]), { base: 3, round: 3, contrast: 1.7 });
      p.dots(INK, [x - 2, y], [x + 2, y], [x, y + 2]).dots(R.wax[4], [x - 2, y - 1], [x + 2, y - 1]);
    }
    p.flat(R.stone[4], (m) => m.oval(3, 18, 2.4, 1.2).oval(17, 17.6, 2.4, 1.4).oval(10, 19, 3, 0.9));
  },
  shovel(p) {
    p.part('wood', (m) => m.stroke([[16, 3], [9, 11]], 1.1, 1.1, false).stroke([[13.4, 1.6], [18.4, 5]], 1, 1, false), { base: 3, round: 1.3 });
    p.part('stone', (m) => m.blob([[11, 9], [12, 12.6], [7, 18], [2, 18.6], [2, 14], [7, 8.6]]), { base: 4, round: 2.6, contrast: 1.9 });
    p.part('moss', (m) => m.oval(4, 18, 4, 1.8).oval(14, 18.4, 4.4, 1.6), { base: 3, round: 1.6 }).dots(R.wax[4], [14, 15], [15, 15], [16, 14]);
  },
  visitors(p) {
    for (const [x, y, k] of [[5, 6, 0.86], [15, 6.4, 0.86], [10, 6.6, 1.1]] as const) {
      p.part('stone', (m) => m.blob([[x - 3.6 * k, y + 11 * k], [x - 4 * k, y], [x, y - 5 * k], [x + 4 * k, y], [x + 3.6 * k, y + 11 * k], [x + 1.4 * k, y + 9 * k], [x, y + 11 * k], [x - 1.4 * k, y + 9 * k]]), { base: k > 1 ? 5 : 4, round: 3, contrast: 1.4 });
      p.dots(INK, [Math.round(x - 2 * k), Math.round(y)], [Math.round(x + 1.4 * k), Math.round(y)], [Math.round(x - 2 * k), Math.round(y) + 1], [Math.round(x + 1.4 * k), Math.round(y) + 1]);
    }
    p.dots(INK, [10, 10], [9, 10]).dots(R.gold[5], [2, 18], [18, 18]);
  },
  // ---- guards
  door(p) {
    p.part('wood', (m) => m.blob([[3, 19], [3, 7], [6, 2.4], [10, 1], [14, 2.4], [17, 7], [17, 19]]), { base: 3, round: 2.6, contrast: 1.7 });
    p.flat(R.wood[1], (m) => { for (const x of [7, 12]) m.rect(x, 3, 0.8, 16); }).flat(R.stone[3], (m) => m.rect(3, 7, 14, 1.4).rect(3, 14, 14, 1.4)).flat(R.gold[5], (m) => m.oval(14, 11, 1.2, 1.2));
  },
  mirror(p) {
    p.part('gold', (m) => m.oval(10, 7.6, 6.4, 7).rect(9, 14, 2.4, 6), { base: 3, round: 2, contrast: 1.8 });
    p.flat(R.night[5], (m) => m.oval(10, 7.6, 4.6, 5.2)).flat(R.night[7], (m) => m.stroke([[7.4, 9.4], [11.6, 4]], 0.8).stroke([[9.6, 11], [13, 6.6]], 0.5));
  },
  snare(p) {
    p.part('wood', (m) => m.blob([[1, 18], [1.4, 9], [5, 8], [6, 13], [9, 15], [9, 18]]).blob([[19, 18], [18.6, 9], [15, 8], [14, 13], [11, 15], [11, 18]]), { base: 3, round: 2.6, contrast: 1.8 });
    p.part('rose', (m) => m.stroke([[4, 10], [8, 7], [10, 10], [12, 7], [16, 10]], 0.9), { base: 4, round: 1 }).part('rose', (m) => m.oval(7, 5.4, 2.4, 1.7).oval(13, 5.4, 2.4, 1.7), { base: 3, round: 1.6 }).dots(R.rose[5], [10, 9]);
  },
};

/** Status marks: 9 x 9, drawn by hand. Shape alone must tell them apart. */
const S: Record<string, [Record<string, string>, string[]]> = {
  burn: [{ a: R.gold[2], b: R.gold[4], c: R.gold[6] }, ['....a....', '...aa....', '...aba.a.', '.a.abbaa.', '.aabbbba.', '.abbcbba.', '.abccbba.', '.abbccba.', '..aaaaa..']],
  frost: [{ a: R.ice[3], b: R.ice[5] }, ['....b....', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', 'bbbbbbbbb', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', '....b....']],
  hex: [{ a: R.rose[2], b: R.rose[5], c: INK, d: R.rose[4] }, ['.........', '..aaaaa..', '.abbbbba.', 'abbdddbba', 'abbdcdbba', 'abbdddbba', '.abbbbba.', '..aaaaa..', '.a..a..a.']],
  ward: [{ a: R.night[4], b: R.night[6], c: R.night[7] }, ['aaaaaaaaa', 'accccbbba', 'acccbbbba', 'accbbbbba', 'acbbbbbba', '.abbbbba.', '.abbbbba.', '..abbba..', '...aaa...']],
  power: [{ a: R.gold[3], b: R.gold[5], c: R.gold[6] }, ['....a....', '....b....', '...aba...', 'aabbcbbaa', '.abcccba.', '..abcba..', '..abbba..', '.abb.bba.', '.aa...aa.']],
  thorns: [{ a: R.moss[2], b: R.moss[4], c: R.moss[5] }, ['....c....', '....c....', '...cb....', '.c.cba.c.', '.c.cba.c.', '.cbcbacb.', 'ccbcbacba', 'cbbbbabba', 'aaaaaaaaa']],
  magic: [{ a: R.night[3], b: R.ice[4], c: R.wax[4], d: R.ice[2] }, ['....a....', '...aba...', '..abcba..', '.abccbda.', 'abcccbbda', '.abcbbda.', '..abbda..', '...ada...', '....a....']],
  ends: [{ a: R.wax[1], b: R.wax[3], c: R.wax[4], d: R.gold[4], e: R.gold[6] }, ['....d....', '...ded...', '...ded...', '....a....', '..cccbb..', '..cbbba..', '..cbbba..', '.ccbbbaa.', '.aaaaaaa.']],
};
export const MARK = 9;
export function drawMark(id: string): Paint {
  const p = new Paint(MARK, MARK), s = S[id]!;
  return p.text(0, 0, s[0], s[1]);
}
export function drawIcon(id: string): Paint { const p = new Paint(ICON, ICON); ICON_ART[id]!(p); return p; }
