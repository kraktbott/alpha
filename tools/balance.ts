/**
 * Finds strong builds and reports what is too good, too weak, or has no counter.
 *   npm run balance
 * Independent hill-climbs (one per processor) make a varied field of good builds; then everyone plays everyone.
 */
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { petFrom, SPECIES } from '../src/content/pets';
import { NATURES, SPELLS } from '../src/content/spells';
import { FLAMES, wandFrom } from '../src/content/wands';
import { duel } from '../src/sim/duel';
import { pick, rng, shuffle, type Rng } from '../src/sim/rng';
import type { Loadout, Rarity } from '../src/sim/types';

const N = Object.keys(NATURES), S = Object.keys(SPELLS), P = Object.keys(SPECIES);
/** A build in short form. */
export interface Gene { nature: string; spells: string[]; wand: number; wr: Rarity; pet: number; pr: Rarity; species: string }
export const rarityFor = (r: Rng): Rarity => (['plain', 'plain', 'plain', 'plain', 'strange', 'strange', 'singular'] as const)[pick(r, 7)]!;

export function randomGene(r: Rng): Gene {
  return { nature: N[pick(r, N.length)]!, spells: shuffle(r, S).slice(0, 3), wand: r(), wr: rarityFor(r), pet: r(), pr: rarityFor(r), species: P[pick(r, P.length)]! };
}
const cache = new Map<string, Loadout>();
export function build(g: Gene): Loadout {
  const k = JSON.stringify(g);
  let l = cache.get(k);
  if (!l) {
    if (cache.size > 20000) cache.clear();
    const [a, b, c] = g.spells.map((s) => SPELLS[s]!);
    l = { nature: NATURES[g.nature]!, wand: wandFrom(g.wand, g.wr), pet: petFrom(g.pet, g.pr, g.species), spells: [a!, b!, c!] };
    cache.set(k, l);
  }
  return l;
}
function mutate(r: Rng, g: Gene): Gene {
  const n: Gene = { ...g, spells: [...g.spells] };
  for (let k = 0; k < 1 + pick(r, 2); k++) switch (pick(r, 7)) {
    case 0: n.nature = N[pick(r, N.length)]!; break;
    case 1: n.wand = r(); break; // rarity stays put: a climb must not just buy a better wand
    case 2: n.pet = r(); break;
    case 3: n.species = P[pick(r, P.length)]!; break;
    default: {
      const i = pick(r, 3), v = S[pick(r, S.length)]!, j = n.spells.indexOf(v);
      if (j >= 0) n.spells[j] = n.spells[i]!;
      n.spells[i] = v;
    }
  }
  return n;
}
export function rate(a: Loadout, field: readonly Loadout[], games: number, seed: number): number {
  let won = 0;
  for (let i = 0; i < games; i++) {
    const b = field[i % field.length]!;
    won += i % 2 ? Number(duel([b, a], seed + i).winner === 1) : Number(duel([a, b], seed + i).winner === 0);
  }
  return won / games;
}
const tags = (g: Gene) => [g.nature, ...g.spells, g.species, wandFrom(g.wand, g.wr).parts.flame.id];
const near = (a: Gene, b: Gene) => { const y = new Set(tags(b)); return tags(a).filter((k) => !y.has(k)).length < 2; };

function search(rounds: number, seed: number): Gene[] {
  const r = rng(seed * 7919);
  let field = Array.from({ length: 50 }, () => randomGene(r));
  for (let round = 0; round < rounds; round++) {
    const foes = field.map(build), next: Gene[] = [];
    for (let i = 0; i < 30; i++) {
      let g = i < 15 ? field[i]! : randomGene(r), best = rate(build(g), foes, 50, round * 1000);
      for (let k = 0; k < 90; k++) {
        const n = mutate(r, g), v = rate(build(n), foes, 50, round * 1000);
        if (v > best) { g = n; best = v; }
      }
      if (!next.some((o) => near(o, g))) next.push(g);
    }
    field = [...next, ...field.filter((o) => !next.some((g) => near(o, g)))].slice(0, 50);
  }
  return field.slice(0, 30);
}

export const show = (g: Gene) => `${g.nature} [${g.spells.join('>')}] ${g.species}(${g.pr[1]}) | ${g.wr}: ${wandFrom(g.wand, g.wr).lines.map((l) => l.text).join(' ')} | ${wandFrom(g.wand, g.wr).parts.stem.pace}`;

async function main(): Promise<void> {
  if (process.argv[2] === 'worker') { process.stdout.write(JSON.stringify(search(Number(process.argv[3]), Number(process.argv[4])))); return; }
  const t0 = Date.now();
  const jobs = cpus().map((_, i) => new Promise<Gene[]>((ok, no) => execFile(process.execPath, ['--import', 'tsx', process.argv[1]!, 'worker', process.argv[2] ?? '2', String(i + 1)], { maxBuffer: 1e8 }, (e, out) => (e ? no(e) : ok(JSON.parse(out) as Gene[])))));
  const all = await Promise.all(jobs);
  const genes: Gene[] = [];
  for (let i = 0; i < 30; i++) for (const f of all) if (f[i] && !genes.some((o) => near(o, f[i]!))) genes.push(f[i]!);
  const field = genes.map(build), n = field.length;
  const m = field.map((a, i) => field.map((b, j) => (i === j ? 0.5 : rate(a, [b], 16, i * 97 + j * 13))));
  const avg = m.map((row) => row.reduce((x, y) => x + y, 0) / n);
  const idx = avg.map((_, i) => i).sort((a, b) => avg[b]! - avg[a]!);
  const pc = (v: number) => (v * 100).toFixed(0);
  console.log(`field of ${n} good builds, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
  for (const i of idx.slice(0, 12)) {
    const w = m[i]!.reduce((b, v, j) => (v < m[i]![b]! ? j : b), 0);
    console.log(`${pc(avg[i]!)}%  ${show(genes[i]!)}  || worst: ${pc(m[i]![w]!)}% vs #${idx.indexOf(w) + 1}`);
  }
  const report = (label: string, ids: string[], has: (g: Gene, id: string) => boolean) => console.log(`${label}: ` + ids.map((id) => {
    const rs = genes.map((g, i) => (has(g, id) ? avg[i]! : -1)).filter((v) => v >= 0);
    return `${id} ${rs.length}x ${rs.length ? pc(rs.reduce((x, y) => x + y, 0) / rs.length) : '-'}%`;
  }).join(', '));
  console.log('\nUse and win rate among good builds');
  report('natures', N, (g, id) => g.nature === id);
  report('spells', S, (g, id) => g.spells.includes(id));
  report('pets', P, (g, id) => g.species === id);
  report('flames', FLAMES.map((f) => f.id), (g, id) => wandFrom(g.wand, g.wr).parts.flame.id === id);
  report('pace', ['quick', 'steady', 'heavy'], (g, id) => wandFrom(g.wand, g.wr).parts.stem.pace === id);
  report('wand rarity', ['plain', 'strange', 'singular'], (g, id) => g.wr === id);

  // Same build, same foes, only the wand changes: what is each part of a wand really worth?
  const r = rng(4), score = new Map<string, [number, number]>(), fires = new Map<string, [number, number]>();
  const note = (map: typeof score, k: string, v: number) => { const x = map.get(k) ?? [0, 0]; x[0] += v; x[1]++; map.set(k, x); };
  for (let i = 0; i < 4000; i++) for (const wr of i % 4 ? (['plain'] as const) : (['strange', 'singular'] as const)) {
    const g = { ...genes[i % n]!, wand: r(), wr }, l = build(g), { parts } = wandFrom(g.wand, wr);
    const v = rate(l, field, 8, i * 31);
    note(score, 'rarity ' + wr, v);
    if (wr === 'singular') note(score, 'twist ' + parts.twist!.bend, v);
    if (wr !== 'plain') continue;
    note(score, 'pace ' + parts.stem.pace, v);
    note(score, 'flame ' + parts.flame.id, v);
    note(score, 'when ' + parts.habits[0]!.when, v);
    note(score, 'then ' + parts.habits[0]!.then, v);
    const ev = l.wand.lines[1]!.passive!.every ?? 1;
    const f = duel([l, field[i % n]!], i).log.filter((e) => e.k === 'proc' && e.by.kind === 'wand' && e.by.side === 0 && e.by.line === 1).length;
    note(fires, parts.habits[0]!.when, f * ev);
  }
  console.log('\nRandom wand on a good build, win rate by part');
  for (const group of ['rarity', 'twist', 'pace', 'flame', 'when', 'then']) console.log(`${group}: ` + [...score].filter(([k]) => k.startsWith(group + ' ')).map(([k, [t, c]]) => `${k.slice(group.length + 1)} ${pc(t / c)}`).join(', '));
  console.log('trigger rates: ' + [...fires].map(([k, [t, c]]) => `${k} ${(t / c).toFixed(1)}`).join(', '));
  let turns = 0, dark = 0, combo = 0;
  for (let i = 0; i < 600; i++) {
    const res = duel([field[idx[i % 20]!]!, field[idx[(i * 7 + 3) % n]!]!], i);
    turns += res.turns; dark += Number(res.log.some((e) => e.k === 'dark'));
    combo += Math.max(0, ...res.log.map((e) => (e.k === 'proc' ? e.combo : 0)));
  }
  console.log(`turns ${(turns / 600).toFixed(1)}, reach the Dark ${pc(dark / 600)}%, average best combo ${(combo / 600).toFixed(1)}`);
}
if (process.argv[1]?.endsWith('balance.ts')) void main();
