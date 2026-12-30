/**
 * Searches for strong teams and reports what is too good, too weak, or has no counter.
 *   npm run balance            search, then report
 * Method: hill-climb many teams against a shifting field, keep a varied set of the best, then play everyone against everyone.
 */
import { execFile } from 'node:child_process';
import { cpus } from 'node:os';
import { CONTENT } from '../src/content/pieces';
import { duel } from '../src/sim/duel';
import { pick, rng, shuffle, type Rng } from '../src/sim/rng';
import type { Team } from '../src/sim/types';

const W = Object.keys(CONTENT.wizards), S = Object.keys(CONTENT.spells), A = Object.keys(CONTENT.artifacts), P = Object.keys(CONTENT.pets);

export function randomTeam(r: Rng): Team {
  const w = shuffle(r, W), s = shuffle(r, S), a = shuffle(r, A);
  return { members: [0, 1, 2].map((i) => ({ wizard: w[i]!, spell: s[i]!, artifact: a[i]! })), pet: P[pick(r, P.length)]! };
}
function mutate(r: Rng, t: Team): Team {
  const n: Team = { members: t.members.map((m) => ({ ...m })), pet: t.pet };
  const steps = 1 + pick(r, 2);
  for (let k = 0; k < steps; k++) {
    const slot = (['wizard', 'spell', 'artifact', 'spell', 'artifact', 'pet'] as const)[pick(r, 6)]!;
    if (slot === 'pet') { n.pet = P[pick(r, P.length)]!; continue; }
    const pool = { wizard: W, spell: S, artifact: A }[slot];
    const m = n.members[pick(r, 3)]!;
    const v = pool[pick(r, pool.length)]!;
    const holder = n.members.find((x) => x[slot] === v);
    if (holder) holder[slot] = m[slot];
    m[slot] = v;
  }
  return n;
}
export const key = (t: Team) => t.members.map((m) => `${m.wizard}/${m.spell}/${m.artifact}`).sort().join(' ') + ' +' + t.pet;

/** Share of games won, sides swapped evenly. */
export function rate(a: Team, field: Team[], games: number, seed: number): number {
  let won = 0;
  for (let i = 0; i < games; i++) {
    const b = field[i % field.length]!;
    won += i % 2 ? Number(duel(CONTENT, [b, a], seed + i).winner === 1) : Number(duel(CONTENT, [a, b], seed + i).winner === 0);
  }
  return won / games;
}
const differ = (a: Team, b: Team) => {
  const f = (t: Team) => new Set([...t.members.flatMap((m) => [m.wizard, m.spell, m.artifact]), t.pet]);
  const x = f(a), y = f(b);
  return [...x].filter((k) => !y.has(k)).length;
};

export function search(rounds: number, seed = 1): Team[] {
  const r = rng(seed);
  let field = Array.from({ length: 60 }, () => randomTeam(r));
  for (let round = 0; round < rounds; round++) {
    const next: Team[] = [];
    for (let i = 0; i < 40; i++) {
      let t = i < 20 ? field[i]! : randomTeam(r);
      let best = rate(t, field, 60, round * 1000);
      for (let k = 0; k < 60; k++) {
        const n = mutate(r, t);
        if (rate(n, field, 20, round * 1000 + 7) < best - 0.1) continue;
        const v = rate(n, field, 60, round * 1000);
        if (v > best) { t = n; best = v; }
      }
      // A field of near-copies teaches nothing: keep only teams at least 3 pieces apart.
      if (!next.some((o) => differ(o, t) < 3)) next.push(t);
    }
    const spare = field.filter((o) => !next.some((t) => differ(o, t) < 3));
    field = [...next, ...spare].slice(0, 60);
  }
  return field;
}

/** Independent searches, one per processor, merged into a varied field. */
async function gather(rounds: number): Promise<Team[]> {
  const jobs = Array.from({ length: Math.max(1, cpus().length) }, (_, i) => new Promise<Team[]>((ok, no) =>
    execFile(process.execPath, ['--import', 'tsx', process.argv[1]!, 'worker', String(rounds), String(i + 1)], { maxBuffer: 1e8 },
      (e, out) => (e ? no(e) : ok(JSON.parse(out) as Team[])))));
  const all = await Promise.all(jobs);
  const field: Team[] = [];
  for (let i = 0; i < 60; i++) for (const f of all) if (f[i] && !field.some((o) => differ(o, f[i]!) < 3)) field.push(f[i]!);
  return field.slice(0, 80);
}

async function main(): Promise<void> {
  if (process.argv[2] === 'worker') {
    process.stdout.write(JSON.stringify(search(Number(process.argv[3]), Number(process.argv[4]))));
    return;
  }
  const t0 = Date.now();
  const field = await gather(Number(process.argv[2] ?? 2));
  const G = 20;
  const n = field.length;
  const m = field.map((a, i) => field.map((b, j) => (i === j ? 0.5 : rate(a, [b], G, i * 97 + j * 13))));
  const avg = m.map((row) => row.reduce((x, y) => x + y, 0) / n);
  const idx = avg.map((_, i) => i).sort((a, b) => avg[b]! - avg[a]!);
  console.log(`field ${n} teams, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  console.log('\nTop teams (win rate vs the field, worst matchup):');
  for (const i of idx.slice(0, 12)) {
    const worst = m[i]!.reduce((b, v, j) => (v < m[i]![b]! ? j : b), 0);
    console.log(`${(avg[i]! * 100).toFixed(0)}%  ${key(field[i]!)}   | loses to #${idx.indexOf(worst) + 1} (${(m[i]![worst]! * 100).toFixed(0)}%)`);
  }
  console.log('\nPieces: use in the top 20, and average win rate of field teams using them');
  const top = idx.slice(0, 20).map((i) => field[i]!);
  for (const [label, pool] of [['wizards', W], ['spells', S], ['artifacts', A], ['pets', P]] as const) {
    console.log(label + ': ' + pool.map((p) => {
      const has = (t: Team) => t.pet === p || t.members.some((x) => x.wizard === p || x.spell === p || x.artifact === p);
      const rs = field.map((t, i) => (has(t) ? avg[i]! : -1)).filter((v) => v >= 0);
      return `${p} ${top.filter(has).length} (${rs.length ? ((rs.reduce((x, y) => x + y, 0) / rs.length) * 100).toFixed(0) : '-'}%)`;
    }).join(', '));
  }
  let turns = 0, dark = 0, combo = 0, c = 0;
  for (let i = 0; i < 400; i++) {
    const res = duel(CONTENT, [field[idx[i % 20]!]!, field[idx[(i * 7 + 3) % n]!]!], i);
    turns += res.turns; dark += Number(res.log.some((e) => e.k === 'dark')); c++;
    combo += Math.max(0, ...res.log.map((e) => (e.k === 'proc' ? e.combo : 0)));
  }
  console.log(`\nturns ${(turns / c).toFixed(1)}, reach the Dark ${((dark / c) * 100).toFixed(0)}%, best combo ${(combo / c).toFixed(1)}`);
}
if (process.argv[1]?.endsWith('balance.ts')) void main();
