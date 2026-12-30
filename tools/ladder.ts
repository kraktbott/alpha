/** npm run ladder: how each rival feels to a player who has reached them, with random wands and pets. */
import { petFrom } from '../src/content/pets';
import { FIRST_SPELLS, RIVALS } from '../src/content/rivals';
import { FIRST_NATURES, NATURES, SPELLS } from '../src/content/spells';
import { wandFrom } from '../src/content/wands';
import { duel } from '../src/sim/duel';
import { pick, rng, shuffle } from '../src/sim/rng';
import type { Loadout, Rarity } from '../src/sim/types';

const books = (own: string[]) => own.flatMap((a) => own.flatMap((b) => own.filter((c) => a !== b && b !== c && a !== c).map((c) => [a, b, c] as const)));
const win = (l: Loadout, foe: Loadout, games: number) => { let w = 0; for (let i = 0; i < games; i++) w += Number(duel([l, foe], i * 7 + 1).winner === 0); return w / games; };

const r = rng(11);
const own: string[] = [...FIRST_SPELLS];
const PLAYERS = 40;
console.log('rival        first try  solvable as-is  solvable with any nature  books that win  turns  best combo');
for (const [rung, foe] of RIVALS.entries()) {
  let first = 0, asIs = 0, any = 0, good = 0, tried = 0, turns = 0, combo = 0, n = 0;
  const all = books(own);
  for (let p = 0; p < PLAYERS; p++) {
    const rar: Rarity = pick(r, 5) ? 'plain' : 'strange';
    const wand = wandFrom(r(), rar), pet = petFrom(r(), rar), home = FIRST_NATURES[pick(r, 6)]!;
    const make = (nature: string, b: readonly [string, string, string]): Loadout => ({ nature: NATURES[nature]!, wand, pet, spells: [SPELLS[b[0]]!, SPELLS[b[1]]!, SPELLS[b[2]]!] });
    const start = make(home, shuffle(r, all)[0]!);
    first += win(start, foe.loadout, 6);
    const f = duel([start, foe.loadout], p); turns += f.turns; combo += Math.max(0, ...f.log.map((e) => (e.k === 'proc' ? e.combo : 0))); n++;
    const best = (nature: string) => { let hit = false; for (const b of shuffle(r, all).slice(0, 60)) { tried++; if (win(make(nature, b), foe.loadout, 4) >= 0.5) { good++; hit = true; } } return hit; };
    const here = best(home);
    asIs += Number(here);
    any += Number(here || FIRST_NATURES.some((x) => x !== home && best(x)));
  }
  const pc = (v: number) => `${Math.round(v * 100)}%`.padEnd(6);
  console.log(`${rung + 1} ${foe.id.padEnd(10)} ${pc(first / PLAYERS)}     ${pc(asIs / PLAYERS)}          ${pc(any / PLAYERS)}                    ${pc(good / tried)}          ${(turns / n).toFixed(1)}   ${(combo / n).toFixed(1)}`);
  own.push(foe.teaches);
}
