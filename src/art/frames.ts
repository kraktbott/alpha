import { Paint } from './paint';
import { INK, RAMPS as R } from './palette';

/** Nine-slice frames, 15 x 15 with 5-pixel corners. */
export type FrameId = 'panel' | 'card' | 'slot' | 'on' | 'gold' | 'goldDown' | 'plain' | 'plainDown';
export function drawFrame(id: FrameId): Paint {
  const p = new Paint(15, 15);
  const box = (edge: string, light: string, dark: string, fill: string) => {
    p.flat(INK, (m) => m.rect(1, 0, 13, 15).rect(0, 1, 15, 13));
    p.flat(edge, (m) => m.rect(1, 1, 13, 13)).flat(fill, (m) => m.rect(2, 2, 11, 11));
    p.row(1, 1, 13, light).col(1, 1, 13, light).row(1, 13, 13, dark).col(13, 1, 13, dark).dots(INK, [1, 1], [13, 1], [1, 13], [13, 13]);
  };
  const N = R.night, G = R.gold, W = R.wood;
  if (id === 'panel') { box(W[2], W[3], W[1], N[1]); p.flat(INK, (m) => m.rect(2, 2, 11, 1).rect(2, 2, 1, 11)); p.dots(G[4], [2, 2], [12, 2], [2, 12], [12, 12]); }
  if (id === 'card') box(N[4], N[4], N[3], N[2]);
  if (id === 'slot') { box(N[3], INK, N[4], N[0]); }
  if (id === 'on') { box(G[5], G[6], G[4], N[3]); }
  if (id === 'gold') { box(G[4], G[6], G[2], G[4]); p.row(2, 12, 11, G[3]).row(2, 2, 11, G[5]); }
  if (id === 'goldDown') { box(G[3], G[2], G[4], G[3]); }
  if (id === 'plain') { box(N[4], N[6], N[2], N[3]); p.row(2, 12, 11, N[2]); }
  if (id === 'plainDown') box(N[3], N[1], N[4], N[2]);
  return p;
}

/** Small marks for each magical nature, 20 x 20. */
export const NATURE_ART: Record<string, (p: Paint) => void> = {
  candle: (p) => { p.flat(R.gold[2], (m) => m.blob([[4, 13], [6, 7], [10, 0.6], [14, 7], [16, 13], [10, 19]])).flat(R.gold[4], (m) => m.blob([[6, 13], [8, 8], [10, 4], [12.6, 8], [14, 13], [10, 18]])).flat(R.gold[6], (m) => m.oval(10, 13.6, 2.4, 3.6)); },
  frost: (p) => { p.flat(R.ice[3], (m) => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2, x = Math.cos(a) * 9, y = Math.sin(a) * 9; m.stroke([[10 - x, 10 - y], [10 + x, 10 + y]], 1.1); } }).flat(R.ice[5], (m) => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 2; for (const s of [-0.5, 0.5]) m.stroke([[10 + Math.cos(a) * 5, 10 + Math.sin(a) * 5], [10 + Math.cos(a + s) * 8, 10 + Math.sin(a + s) * 8]], 0.6); } }).flat(R.ice[5], (m) => m.oval(10, 10, 1.6, 1.6)); },
  moss: (p) => { p.part('moss', (m) => m.blob([[10, 18], [3, 13], [3, 6], [10, 2], [17, 6], [17, 13]]), { base: 3, round: 5, contrast: 1.8 }); p.flat(R.moss[1], (m) => m.stroke([[10, 19], [10, 6]], 0.6).stroke([[10, 13], [6, 9]], 0.5).stroke([[10, 11], [14, 7]], 0.5)); },
  ink: (p) => { p.part('night', (m) => m.blob([[10, 1], [15, 9], [16, 14], [10, 19], [4, 14], [5, 9]]), { base: 4, round: 5, contrast: 2 }); p.flat(R.night[7], (m) => m.oval(7.6, 12, 1.2, 2.2)); },
  moth: (p) => { p.part('wax', (m) => m.blob([[10, 9], [3, 2], [0.6, 7], [4, 12], [6, 18], [10, 12]]).blob([[10, 9], [17, 2], [19.4, 7], [16, 12], [14, 18], [10, 12]]), { base: 2, round: 3, contrast: 1.8 }); p.flat(R.rose[2], (m) => m.oval(5, 7.4, 1.8, 1.8).oval(15, 7.4, 1.8, 1.8)).dots(R.rose[5], [5, 7], [15, 7]).part('wood', (m) => m.oval(10, 11, 1.3, 5), { base: 2, round: 1.4 }); },
  burrow: (p) => { p.part('wood', (m) => m.blob([[4, 14], [6, 10], [10, 9], [14, 10], [16, 14], [13, 18], [7, 18]]).oval(3.6, 8, 2, 2.8).oval(8, 4.4, 2, 2.9).oval(13, 4.6, 2, 2.9).oval(17, 8.4, 2, 2.8), { base: 3, round: 2.6, contrast: 1.8 }); },
  grave: (p) => { p.part('stone', (m) => m.poly([[4, 18], [4, 7], [7, 3], [13, 3], [16, 7], [16, 18]]), { base: 3, round: 3, contrast: 1.8 }); p.flat(INK, (m) => m.rect(9, 6, 2, 8).rect(7, 8, 6, 2)).part('moss', (m) => m.oval(10, 18.4, 8, 1.6), { base: 3, round: 1.4 }); },
};
export function drawNature(id: string): Paint { const p = new Paint(20, 20); NATURE_ART[id]!(p); return p; }

/** App icon: the leaning candle tower. 32 x 32. */
export function drawAppIcon(): Paint {
  const p = new Paint(32, 32);
  p.flat(R.night[1], (m) => m.rect(0, 0, 32, 32)).flat(R.night[2], (m) => m.oval(16, 14, 15, 14)).flat(R.night[3], (m) => m.oval(16, 12, 11, 11)).flat(R.night[4], (m) => m.oval(16, 10, 7, 8));
  p.part('stone', (m) => m.poly([[7, 33], [9, 19], [24, 19], [25, 33]]), { base: 3, round: 7, contrast: 2 });
  p.part('stone', (m) => m.rect(7, 17, 19, 3), { base: 4, round: 1.6 });
  p.part('wax', (m) => m.poly([[11, 18], [11.6, 11], [21, 10.4], [22, 18]]), { base: 3, round: 4, contrast: 1.8 });
  p.flat(R.gold[3], (m) => m.blob([[13, 8], [14.6, 5], [16.6, 0.6], [18.4, 5], [20, 8], [16.4, 11]])).flat(R.gold[5], (m) => m.blob([[14.4, 8.4], [16.6, 3.6], [18.6, 8.4], [16.4, 10.4]])).flat(R.gold[6], (m) => m.oval(16.5, 8.4, 1.2, 1.8));
  p.flat(INK, (m) => m.rect(13, 23, 7, 10).oval(16.5, 23, 3.5, 3)).flat(R.gold[4], (m) => m.rect(14, 23, 5, 10).oval(16.5, 23, 2.4, 2)).flat(R.gold[6], (m) => m.rect(15.4, 26, 2.4, 6));
  return p;
}
