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
};

/** Status marks: 9 x 9, drawn by hand. Shape alone must tell them apart. */
const S: Record<string, [Record<string, string>, string[]]> = {
  burn: [{ a: R.gold[2], b: R.gold[4], c: R.gold[6] }, ['....a....', '...aa....', '...aba.a.', '.a.abbaa.', '.aabbbba.', '.abbcbba.', '.abccbba.', '.abbccba.', '..aaaaa..']],
  frost: [{ a: R.ice[3], b: R.ice[5] }, ['....b....', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', 'bbbbbbbbb', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', '....b....']],
  hex: [{ a: R.rose[2], b: R.rose[5], c: INK, d: R.rose[4] }, ['.........', '..aaaaa..', '.abbbbba.', 'abbdddbba', 'abbdcdbba', 'abbdddbba', '.abbbbba.', '..aaaaa..', '.a..a..a.']],
  ward: [{ a: R.night[4], b: R.night[6], c: R.night[7] }, ['aaaaaaaaa', 'accccbbba', 'acccbbbba', 'accbbbbba', 'acbbbbbba', '.abbbbba.', '.abbbbba.', '..abbba..', '...aaa...']],
  power: [{ a: R.gold[3], b: R.gold[5], c: R.gold[6] }, ['....a....', '....b....', '...aba...', 'aabbcbbaa', '.abcccba.', '..abcba..', '..abbba..', '.abb.bba.', '.aa...aa.']],
  thorns: [{ a: R.moss[2], b: R.moss[4], c: R.moss[5] }, ['....c....', '....c....', '...cb....', '.c.cba.c.', '.c.cba.c.', '.cbcbacb.', 'ccbcbacba', 'cbbbbabba', 'aaaaaaaaa']],
};
export const MARK = 9;
export function drawMark(id: string): Paint {
  const p = new Paint(MARK, MARK), s = S[id]!;
  return p.text(0, 0, s[0], s[1]);
}
export function drawIcon(id: string): Paint { const p = new Paint(ICON, ICON); ICON_ART[id]!(p); return p; }
