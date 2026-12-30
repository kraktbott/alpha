/** npm run balance [duels]: thousands of duels between random builds, both played by the same sharp bot. */
import { petFrom, SPECIES } from '../src/content/pets';
import { NATURES, SCHOOL_IDS, SCHOOLS, SPELLS } from '../src/content/spells';
import { wandFrom } from '../src/content/wands';
import { autoplay } from '../src/sim/play';
import { pick, rng, shuffle, type Rng } from '../src/sim/rng';
import type { Loadout, Rarity } from '../src/sim/types';

export function randomLoadout(r: Rng, rarity?: Rarity): Loadout {
  const ns = Object.keys(NATURES), ss = Object.keys(SPECIES), [a, b, c] = shuffle(r, SCHOOL_IDS);
  const rar = rarity ?? (['plain', 'plain', 'strange', 'singular'] as const)[pick(r, 4)]!;
  return { nature: NATURES[ns[pick(r, ns.length)]!]!, wand: wandFrom(r(), rar), pet: petFrom(r(), 'plain', ss[pick(r, ss.length)]!), schools: [SCHOOLS[a!]!, SCHOOLS[b!]!, SCHOOLS[c!]!], might: 100, vigor: 100, charms: [] };
}
if (process.argv[1]?.endsWith('balance.ts')) {
  const N = Number(process.argv[2] ?? 5000), r = rng(3), style = { wits: 100, nerve: 50 };
  const t = new Map<string, [number, number]>(), casts = new Map<string, number>(), springs = new Map<string, number>(); let first = 0, dark = 0, frozen = 0; const turns: number[] = [], combos: number[] = [], perTurn: number[] = [];
  const rate: Record<string, number> = {};
  const tally = (k: string, w: boolean) => { const v = t.get(k) ?? [0, 0]; v[0] += Number(w); v[1]++; t.set(k, v); };
  for (let i = 0; i < N; i++) {
    const sides = [randomLoadout(r), randomLoadout(r)] as const, { duel, log, moves } = autoplay(sides, i, [style, style]);
    const starter = log.find((e) => e.k === 'turn')!; first += Number(starter.k === 'turn' && starter.s === duel.winner);
    turns.push(duel.n); dark += Number(duel.n > 20); perTurn.push(moves.length / duel.n); combos.push(Math.max(0, ...log.map((e) => (e.k === 'proc' ? e.combo : 0))));
    const cap: Record<string, number> = {}; const bump = (k: string) => { cap[k] = (cap[k] ?? 0) + 1; if (cap[k]! <= 3) rate[k] = (rate[k] ?? 0) + 1; };
    for (const e of log) { if (e.k === 'turn') for (const k of Object.keys(cap)) cap[k] = 0; if (e.k === 'cast' && !e.again) bump('cast' + e.s); if (e.k === 'act') bump('act' + e.s); if (e.k === 'hit' && e.n) bump('hurt' + e.to); if (e.k === 'give') bump(e.status + e.to); if (e.k === 'freeze') bump('freeze' + e.to); if (e.k === 'spring') bump('spring' + e.s);
    }
    for (const e of log) { if (e.k === 'cast' && !e.again) casts.set(e.spell, (casts.get(e.spell) ?? 0) + 1); if (e.k === 'spring') springs.set(e.guard, (springs.get(e.guard) ?? 0) + 1); if (e.k === 'guard') springs.set('set', (springs.get('set') ?? 0) + 1); if (e.k === 'freeze') frozen++; }
    sides.forEach((l, s) => {
      const w = duel.winner === s;
      for (const x of l.schools) tally('school ' + x.id, w);
      tally('nature ' + l.nature.id, w); tally('pet ' + l.pet.species, w); tally('rarity ' + l.wand.rarity, w); tally('flame ' + (l.wand as ReturnType<typeof wandFrom>).parts.flame.id, w); tally('stem ' + (l.wand as ReturnType<typeof wandFrom>).parts.stem.pace, w);
      const tw = (l.wand as ReturnType<typeof wandFrom>).parts.twist; if (tw) tally('twist ' + tw.bend, w);
    });
  }
  const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * p)]!;
  console.log(`first player wins ${((first / N) * 100).toFixed(1)}%  turns 10/50/90%: ${q(turns, 0.1)}/${q(turns, 0.5)}/${q(turns, 0.9)}  dark ${((dark / N) * 100).toFixed(1)}%  actions a turn ${(perTurn.reduce((a, b) => a + b) / N).toFixed(2)}  combo 50/95%: ${q(combos, 0.5)}/${q(combos, 0.95)}  freezes ${(frozen / N).toFixed(2)}`);
  console.log('guards a duel:', [...springs].map(([k, v]) => `${k} ${(v / N).toFixed(2)}`).join(', '));
  if (process.argv.includes('rates')) console.log('triggers a duel, one side:', Object.entries(rate).map(([k, v]) => `${k} ${(v / N).toFixed(1)}`).join('  '));
  let group = ''; for (const [k, [w, n]] of [...t].sort((a, b) => (a[0].split(' ')[0]! < b[0].split(' ')[0]! ? -1 : a[0].split(' ')[0]! > b[0].split(' ')[0]! ? 1 : b[1][0] / b[1][1] - a[1][0] / a[1][1]))) { const [g, name] = k.split(' '); if (g !== group) { process.stdout.write(`\n${g!.padEnd(8)}`); group = g!; } process.stdout.write(`${name} ${((w / n) * 100).toFixed(0)}  `); }
  console.log('\n\ncasts a duel:', Object.keys(SPELLS).map((s) => `${s} ${((casts.get(s) ?? 0) / N / (6 / 7)).toFixed(2)}`).join('  '));
}
