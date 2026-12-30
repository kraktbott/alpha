/** npm run climb [players] [climbs]: bots play the whole loop (climb, spend, grow, climb again) and show how far each climb gets. */
import { choose } from '../src/sim/bot';
import { act, begin, seenBy } from '../src/sim/duel';
import { pick, rng } from '../src/sim/rng';
import type { Side } from '../src/sim/types';
import { ROOMS } from '../src/content/rooms';
import { buy, costOf, duelSeed, floorOf, foeOf, luck, maxed, myLoadout, power, settle, startClimb, takeBoon } from '../src/state/climb';
import { fresh, repair, rollPet, rollWand, save, use } from '../src/state/save';

const players = Number(process.argv[2] ?? 12), climbs = Number(process.argv[3] ?? 40), wits = Number(process.argv[4] ?? 70);
const table: { start: number; end: number; won: number; power: number; turns: number }[][] = Array.from({ length: climbs }, () => []);
for (let i = 0; i < players; i++) {
  const s = fresh(), r = rng(i + 1);
  const w = rollWand(), p = rollPet(); w.rarity = 'plain'; p.rarity = 'plain';
  use(repair({ ...s, made: true, wands: [w], pets: [p] }));
  for (let n = 0; n < climbs; n++) {
    const c = startClimb(); let turns = 0, duels = 0;
    while (save.climb) {
      const foe = foeOf(c), sides = [myLoadout(c), foe.loadout] as const, { duel } = begin(sides, duelSeed(c)), mine: boolean[] = [];
      while (duel.winner === null) { const t: Side = duel.turn, a = choose(sides, seenBy(duel, t), t ? foe.style : { wits, nerve: 40 }, r); mine.push(t === 0); c.moves.push(a); act(sides, duel, a); }
      turns += duel.n; duels++;
      if (!settle(c, foe, duel.winner === 0, duel.f[0].hp, duel.f[0].max, (k) => mine[k]!)) break;
      if (c.stage === 'chest') {
        if (pick(r, 2)) save.wands.push(rollWand(luck())); else save.pets.push(rollPet(luck()));
        const rank = { plain: 0, strange: 1, singular: 2 } as const;
        if (rank[save.wands.at(-1)!.rarity] > rank[save.wands[save.wand]!.rarity]) save.wand = save.wands.length - 1;
        if (rank[save.pets.at(-1)!.rarity] > rank[save.pets[save.pet]!.rarity]) save.pet = save.pets.length - 1;
      }
      const o = c.offers; takeBoon(c, (c.worn < 500 && o.find((b) => b.id === 'rest')) || o[pick(r, 3)]!);
      if (c.won > 300) { console.log('runaway climb'); break; }
    }
    table[n]!.push({ start: c.start, end: floorOf(c), won: c.won, power: power(), turns: turns / duels });
    for (;;) { const open = ROOMS.filter((x) => !maxed(x)).sort((a, b) => costOf(a) - costOf(b)); if (!open[0] || !buy(open[0])) break; }
  }
}
const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
for (const [n, row] of table.entries()) if (n < 6 || (n + 1) % 5 === 0) console.log(`climb ${String(n + 1).padStart(3)}  starts ${mid(row.map((x) => x.start))}  ends ${mid(row.map((x) => x.end))}  duels won ${mid(row.map((x) => x.won))} (${Math.min(...row.map((x) => x.won))}-${Math.max(...row.map((x) => x.won))})  power ${mid(row.map((x) => x.power))}  turns ${mid(row.map((x) => Math.round(x.turns)))}`);
