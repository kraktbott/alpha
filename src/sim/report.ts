import { spellAt } from './duel';
import type { Cause, Ev, Loadout, Side, Status } from './types';

/** After a duel: what happened, why, and one idea to try. Pure logic, read from the fight's own log. */
export interface Report {
  won: boolean;
  combo: { n: number; mine: boolean; names: string[] };
  /** What hurt the losing wizard most, biggest first. */
  causes: { name: string; n: number }[];
  why: string;
  tip: string;
}

export function causeName(by: Cause, sides: readonly [Loadout, Loadout]): string {
  switch (by.kind) {
    case 'spell': return sides.flatMap((l) => l.schools.flatMap((s) => s.spells)).find((s) => s.id === by.id)?.name ?? 'A spell';
    case 'nature': return sides[by.side].nature.traitName;
    case 'wand': return sides[by.side].wand.name;
    case 'charm': return by.side === 0 ? 'Your charm' : 'Their charm';
    case 'pet': case 'act': return sides[by.side].pet.name;
    case 'trick': return sides[by.side].pet.trick.name;
    case 'burn': return 'Burn';
    case 'thorns': return 'Thorns';
    case 'dark': return 'The Dark';
  }
}

export function report(sides: readonly [Loadout, Loadout], log: readonly Ev[], winner: Side, me: Side = 0): Report {
  const foe: Side = me === 0 ? 1 : 0, won = winner === me, loser: Side = won ? foe : me;
  const best: { n: number; names: string[] }[] = [{ n: 0, names: [] }, { n: 0, names: [] }], dealt = new Map<string, number>();
  let names: string[] = [], turn: Side = 0, turns = 0, big = 0, sprung = 0, theirSprung = 0, frozen = 0, unspent = 0, magic = 0, theirSoak = 0, thorns = 0, dark = 0, guards = 0;
  const statusHurt: Partial<Record<Status, number>> = {};
  let lead = 0, turned = '', actor = '';
  const share = [sides[0].worn ?? 1000, sides[1].worn ?? 1000].map((x) => x / 1000), max = sides.map((l) => Math.max(1, Math.round((l.wand.hp * l.vigor) / 100)));
  const add = (n: string) => { if (!names.includes(n)) names.push(n); };
  for (const e of log) {
    if (e.k === 'turn') { if (turn === me) unspent += Math.max(0, magic - 4); turn = e.s; if (e.s === me) turns++; names = []; }
    if (e.k === 'magic' && e.to === me) magic = e.magic;
    if (e.k === 'cast') { const s = spellAt(sides[e.s], e.slot)?.id === e.spell ? spellAt(sides[e.s], e.slot) : null; actor = s?.name ?? causeName({ kind: 'spell', id: e.spell, side: e.s }, sides); add(actor); if (e.s === me) { magic = e.magic; if (!e.again && (s?.cost ?? 0) >= 6) big++; } }
    if (e.k === 'act') { actor = sides[e.s].pet.name; add(actor); }
    if (e.k === 'proc') { add(causeName(e.by, sides)); if (e.combo > best[turn]!.n) best[turn] = { n: e.combo, names: [...names] }; }
    if (e.k === 'guard' && e.s === me) { guards++; magic = e.magic; }
    if (e.k === 'spring') { if (e.s === me) sprung++; else theirSprung++; }
    if (e.k === 'freeze' && e.to === me) frozen++;
    if (e.k === 'give' && e.to === me && e.status !== 'ward') statusHurt[e.status] = (statusHurt[e.status] ?? 0) + e.n;
    if (e.k === 'hit') {
      if (e.to === foe) theirSoak += e.soaked;
      if (e.to === me && e.by.kind === 'thorns') thorns += e.n;
      if (e.by.kind === 'dark') dark++;
      if (e.to === loser) { const n = causeName(e.by, sides); dealt.set(n, (dealt.get(n) ?? 0) + e.n); }
      share[e.to] = e.hp / max[e.to]!;
      const now = Math.sign(share[me]! - share[foe]!);
      if (now && now !== lead) { lead = now; turned = e.by.kind === 'burn' || e.by.kind === 'thorns' || e.by.kind === 'dark' ? causeName(e.by, sides) : actor; }
    }
    if (e.k === 'heal') share[e.to] = e.hp / max[e.to]!;
  }
  const causes = [...dealt].map(([name, n]) => ({ name, n })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n), total = causes.reduce((a, c) => a + c.n, 0) || 1;
  const top = causes[0], pct = top ? Math.round((top.n / total) * 100) : 0;
  const why = `${top ? `${top.name} did ${pct}% of the damage` : 'It was over quickly'}${turned && turned !== top?.name ? `, and ${turned} turned the duel` : ''}.`;
  const side: Side = best[me]!.n >= best[foe]!.n || won ? me : foe;

  const spells = new Set(sides[foe].schools.flatMap((s) => s.spells.map((x) => x.name)));
  const has = (id: string) => sides[me].schools.some((s) => s.id === id);
  const ideas: [boolean, string][] = [
    [frozen >= 2, `They froze you ${frozen} times. Visitors, from the Grave school, clears your Frost.`],
    [thorns / total > 0.2, 'Their Thorns answer every hit. One big spell suffers far less than many small ones.'],
    [theirSprung >= 2, 'Their guards caught you out. When a guard is up, lead with a cheap spell to find out what it is.'],
    [dark > 1, 'The Dark finished it. Long duels favor nobody, so save up for expensive spells and end it sooner.'],
    [theirSoak > total * 0.7, `They hid behind a lot of Ward. ${has('candle') ? 'Your Burn ignores it, so lean on that.' : 'Burn, from the Candle school, ignores it.'}`],
    [big === 0 && turns >= 3, 'You never cast an expensive spell. Saving magic for one turn can pay off twice over.'],
    [unspent > 12, 'You ended turns with plenty of magic left. Spend some of it on a hidden guard.'],
    [guards === 0 && turns >= 3, 'You never set a guard. For 2 magic you can halve, bounce or trip whatever comes next.'],
    [sprung === 0 && guards > 1, 'None of your guards sprang. Shut the Door works against anything they throw.'],
    [(statusHurt.hex ?? 0) > 8, 'They stacked Hex on you, which makes many small hits brutal. It halves every turn, so hide behind Ward while it fades.'],
    [(statusHurt.burn ?? 0) > 10, 'Burn did its work slowly. Visitors, from the Grave school, puts it out.'],
  ];
  const tip = won ? '' : ideas.find(([x]) => x)?.[1] ?? (top && pct > 40 ? (spells.has(top.name) ? `Most of it was ${top.name}. Shut the Door would have halved it.` : `Most of it was ${top.name}, which answers what happens in a duel. Look closer before the next one to see what sets it off.`) : 'It was close. A stronger room in the castle, or a different third school, could tip it.');
  return { won, combo: { n: best[side]!.n, mine: side === me, names: best[side]!.names.slice(0, 5) }, causes, why, tip };
}
