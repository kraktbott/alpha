/** npm run openings: which starting book shows off each nature best, with random first wands and pets. */
import { petFrom } from '../src/content/pets';
import { FIRST_SPELLS, RIVALS } from '../src/content/rivals';
import { FIRST_NATURES, NATURES, SPELLS } from '../src/content/spells';
import { wandFrom } from '../src/content/wands';
import { duel } from '../src/sim/duel';
const S = [...FIRST_SPELLS];
const books = S.flatMap((a) => S.flatMap((b) => S.filter((c) => a !== b && b !== c && a !== c).map((c) => [a, b, c] as const)));
for (const nature of FIRST_NATURES) {
  const rows = books.map((b) => {
    let turns = 0, combo = 0, tam = 0, pim = 0; const n = 50;
    for (let i = 0; i < n; i++) {
      const me = { nature: NATURES[nature]!, wand: wandFrom(i * 97 + 3, 'plain'), pet: petFrom(i * 31 + 5, 'plain'), spells: [SPELLS[b[0]]!, SPELLS[b[1]]!, SPELLS[b[2]]!] as const };
      const a = duel([me, RIVALS[0]!.loadout] as never, i); tam += Number(a.winner === 0); turns += a.turns;
      combo += Math.max(0, ...a.log.map((e) => (e.k === 'proc' && !!e.combo ? e.combo : 0)));
      pim += Number(duel([me, RIVALS[1]!.loadout] as never, i).winner === 0);
    }
    return { b, tam: tam / n, pim: pim / n, turns: turns / n, combo: combo / n };
  }).filter((x) => x.tam >= 0.9).sort((x, y) => y.combo * 0.6 - y.turns * 0.12 + y.pim * 2 - (x.combo * 0.6 - x.turns * 0.12 + x.pim * 2));
  console.log(nature); for (const x of rows.slice(0, 4)) console.log('  ', x.b.join(' > ').padEnd(32), `tam ${x.tam} pim ${x.pim} turns ${x.turns.toFixed(1)} combo ${x.combo.toFixed(1)}`);
}
