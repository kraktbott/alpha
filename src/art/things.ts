import { Paint } from './paint';
import { INK, RAMPS as R } from './palette';
import { flame } from './wizards';

/** Pets: 26 x 24, feet on y = 22, facing right. `beat` is 0-3. */
export const PET = { w: 26, h: 24 } as const;

export const PET_ART: Record<string, (p: Paint, beat: number) => void> = {
  soot(p, b) {
    const n = b === 2 ? 1 : 0, t = [0, 1, 2, 1][b]!;
    // A puddle that is also the cat
    p.part('night', (m) => m.blob([[2, 22], [5, 20.4], [13, 20], [21, 20.4], [25, 22], [13, 23.4]]), { base: 1, round: 1.4 });
    p.part('night', (m) => m.stroke([[7, 20], [2.6, 16 + t], [4, 10 + t], [2.6, 6 + t]], 1.8, 1), { base: 2, round: 2 });
    p.part('night', (m) => m.blob([[7, 21], [6.4, 15], [10, 11 + n], [16, 11 + n], [19.4, 16], [19, 21]]), { base: 2, round: 4, contrast: 1.7 });
    p.part('night', (m) => m.blob([[10, 6 + n], [11, 12 + n], [16, 14.4 + n], [21.4, 12 + n], [22.4, 6 + n], [16, 4.6 + n]]).poly([[9.6, 8 + n], [10.4, 1 + n], [15, 5 + n]]).poly([[22.6, 8 + n], [22, 1 + n], [17.6, 5 + n]]), { base: 2, round: 4, contrast: 1.7 });
    for (const x of [13, 19]) p.flat(R.gold[5], (m) => m.rect(x, 7.6 + n, 2, 3)).col(x + 1, 8 + n, 2, INK);
    p.dot(17, 11 + n, R.rose[4]);
    p.part('night', (m) => m.oval(23, 17 + t, 0.9, 1.3), { base: 2, round: 1 }); // a drip, travelling the wrong way
  },
  parapet(p, b) {
    const s = [0, 0, 1, 1][b]!;
    p.part('moss', (m) => m.blob([[2, 22], [5, 19], [14, 18.4], [19, 17], [20, 11 + s], [23, 9 + s], [25, 12 + s], [24.6, 19], [22, 22.4]]), { base: 4, round: 2.6, contrast: 1.4 });
    p.flat(R.moss[4], (m) => m.stroke([[22, 10 + s], [21, 6 + s]], 0.6).stroke([[24, 10 + s], [24.6, 6 + s]], 0.6));
    p.dots(INK, [20, 5 + s], [21, 5 + s], [24, 5 + s], [25, 5 + s]).dot(24, 13 + s, INK);
    // The shell: a tower with a tenant
    p.part('stone', (m) => m.poly([[3, 20.4], [4.6, 8], [16, 8], [17.6, 20.4]]), { base: 3, round: 5, contrast: 1.8 });
    p.row(5, 12, 4, R.stone[2]).row(11, 12, 4, R.stone[2]).row(4, 16, 6, R.stone[2]).row(12, 16, 4, R.stone[1]).dots(R.stone[2], [8, 14], [13, 10], [6, 18], [14, 18]);
    p.part('stone', (m) => m.rect(3, 5, 15, 3.6).rect(3, 2.6, 3, 3).rect(9, 2.6, 3, 3).rect(15, 2.6, 3, 3), { base: 3, round: 2, contrast: 1.6 });
    p.flat(INK, (m) => m.rect(8, 11, 5, 6)).flat(b % 2 ? R.gold[5] : R.gold[4], (m) => m.rect(9, 12, 3, 4)).col(10, 12, 4, R.gold[2]);
  },
};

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
  // ---- artifacts
  inkwell(p) {
    p.part('stone', (m) => m.stroke([[12, 8], [15, 4], [18, 1]], 1, 2), { base: 4, round: 1.6 });
    p.part('night', (m) => m.poly([[5, 8], [13, 8], [16.4, 13], [15.4, 18], [3, 18], [2, 13]]), { base: 4, round: 4, contrast: 2 });
    p.part('gold', (m) => m.rect(5, 6, 8, 2.6), { base: 4, round: 1.4 });
    p.flat(INK, (m) => m.oval(9, 13.4, 3.4, 2.6)).flat(R.rose[4], (m) => m.oval(9, 13.4, 1.7, 1.9)).dot(9, 13, INK);
    p.flat(R.rose[2], (m) => m.stroke([[15, 13], [17, 16], [17, 19]], 0.8));
  },
  kettle(p) {
    p.part('gold', (m) => m.stroke([[5, 7], [10, 1.6], [15, 7]], 1), { base: 3, round: 1.2 });
    p.part('gold', (m) => m.stroke([[14, 13], [17, 10], [18.6, 6]], 1.7, 1.1), { base: 3, round: 1.6 });
    p.part('gold', (m) => m.blob([[2.6, 13], [4.6, 7.4], [10, 6], [15.4, 7.4], [17, 13], [14, 18.4], [6, 18.4]]), { base: 3, round: 5, contrast: 1.8 });
    p.dots(INK, [6, 11], [7, 12], [13, 11], [12, 12], [7, 13], [12, 13]).row(8, 15, 4, INK).dots(INK, [7, 16], [12, 16]);
    p.dots(R.stone[5], [18, 4], [19, 3], [17, 2], [18, 1]);
  },
  hourglass(p) {
    p.part('ice', (m) => m.poly([[5, 4], [15, 4], [14, 8], [11, 10], [14, 12.6], [15, 16], [5, 16], [6, 12.6], [9, 10], [6, 8]]), { base: 3, round: 2, contrast: 1.4 });
    p.flat(R.gold[5], (m) => m.poly([[7, 6.4], [13, 6.4], [10.4, 9.4], [9.6, 9.4]]).poly([[10, 12], [14, 16], [6, 16]])).col(10, 9, 5, R.gold[5]);
    p.part('wood', (m) => m.rect(3, 1.6, 14, 3).rect(3, 16, 14, 3), { base: 3, round: 1.6, contrast: 1.6 });
    p.dots(R.gold[5], [1, 8], [0, 10], [1, 12], [18, 8], [19, 10], [18, 12]);
  },
  globe(p) {
    p.part('ice', (m) => m.oval(10, 8.4, 7.4, 7.2), { base: 2, round: 6, contrast: 1.8 });
    p.flat(R.stone[5], (m) => m.oval(10, 15, 6, 2.6).cut((c) => c.rect(0, 16, 20, 4)));
    p.part('wood', (m) => m.poly([[7, 13.6], [7, 9.4], [10, 6.4], [13, 9.4], [13, 13.6]]), { base: 2, round: 2, line: 'soft' });
    p.dots(R.gold[5], [9, 11], [10, 11], [9, 12], [10, 12]).dots(R.ice[5], [5, 6], [8, 4], [14, 6], [15, 10], [5, 10], [12, 3], [6, 3], [5, 4]);
    p.part('wood', (m) => m.poly([[4, 15.4], [16, 15.4], [17.6, 18.8], [2.4, 18.8]]), { base: 3, round: 2, contrast: 1.6 });
  },
  bell(p) {
    p.part('wood', (m) => m.oval(10, 3, 2.4, 2).cut((c) => c.oval(10, 3, 0.8, 0.8)), { base: 3, round: 1.4 });
    p.part('stone', (m) => m.blob([[3, 15], [5, 12], [5.6, 7], [10, 3.6], [14.4, 7], [15, 12], [17, 15]]), { base: 3, round: 5, contrast: 2 });
    p.part('stone', (m) => m.rect(2, 14, 16, 2), { base: 4, round: 1 });
    p.part('gold', (m) => m.oval(10, 17.4, 2, 1.7), { base: 4, round: 1.6 });
    p.flat(R.stone[1], (m) => m.stroke([[12, 6], [11, 9], [13, 11]], 0.45)).row(8, 9, 1, INK).row(7, 10, 3, INK).col(8, 8, 5, INK);
  },
  brooch(p) {
    p.part('wood', (m) => { m.oval(9, 11, 7, 5.6); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI * 0.95; m.poly([[9 + Math.cos(a - 0.2) * 5, 11 + Math.sin(a - 0.2) * 4.6], [9 + Math.cos(a) * 9.4, 11 + Math.sin(a) * 9], [9 + Math.cos(a + 0.2) * 5, 11 + Math.sin(a + 0.2) * 4.6]]); } }, { base: 2, round: 4, contrast: 1.8 });
    p.part('skin', (m) => m.blob([[11, 9], [15, 9.6], [19, 13.4], [15, 16], [9, 16]]), { base: 3, round: 2.4 });
    p.dots(INK, [18, 13], [14, 12], [15, 12], [13, 11]).part('gold', (m) => m.rect(3, 16.6, 13, 1.8), { base: 4, round: 1 });
  },
};

/** Status marks: 9 x 9, drawn by hand. Shape alone must tell them apart. */
const S: Record<string, [Record<string, string>, string[]]> = {
  burn: [{ a: R.gold[2], b: R.gold[4], c: R.gold[6] }, ['....a....', '...aa....', '...aba.a.', '.a.abbaa.', '.aabbbba.', '.abbcbba.', '.abccbba.', '.abbccba.', '..aaaaa..']],
  frost: [{ a: R.ice[3], b: R.ice[5] }, ['....b....', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', 'bbbbbbbbb', '.a.aba.a.', '..a.b.a..', '.a.aba.a.', '....b....']],
  hex: [{ a: R.rose[2], b: R.rose[5], c: INK, d: R.rose[4] }, ['.........', '..aaaaa..', '.abbbbba.', 'abbdddbba', 'abbdcdbba', 'abbdddbba', '.abbbbba.', '..aaaaa..', '.a..a..a.']],
  ward: [{ a: R.night[4], b: R.night[6], c: R.night[7] }, ['aaaaaaaaa', 'accccbbba', 'acccbbbba', 'accbbbbba', 'acbbbbbba', '.abbbbba.', '.abbbbba.', '..abbba..', '...aaa...']],
  power: [{ a: R.gold[3], b: R.gold[5], c: R.gold[6] }, ['....a....', '....b....', '...aba...', 'aabbcbbaa', '.abcccba.', '..abcba..', '..abbba..', '.abb.bba.', '.aa...aa.']],
  thorns: [{ a: R.moss[2], b: R.moss[4], c: R.moss[5] }, ['c...c...c', 'bc..b..cb', '.bb.b.bb.', '..bbbbb..', 'cbbbabbbc', '..bbbbb..', '.bb.b.bb.', 'bc..b..cb', 'c...c...c']],
};
export const MARK = 9;
export function drawMark(id: string): Paint {
  const p = new Paint(MARK, MARK), s = S[id]!;
  return p.text(0, 0, s[0], s[1]);
}
export function drawIcon(id: string): Paint { const p = new Paint(ICON, ICON); ICON_ART[id]!(p); return p; }
export function drawPet(id: string, beat: number): Paint { const p = new Paint(PET.w, PET.h); PET_ART[id]!(p, beat); return p; }
