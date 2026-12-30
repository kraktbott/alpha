import type { Cause, Ev, Loadout, Result, Side, Status } from './types';

/** After a duel: what happened, why, and one idea to try. Pure logic, read from the fight's own log. */
export interface Report {
  won: boolean;
  combo: { n: number; mine: boolean; names: string[] };
  /** Share of damage to the losing wizard, biggest first. */
  causes: { name: string; n: number }[];
  why: string;
  tip: string;
}

export function causeName(by: Cause, sides: readonly [Loadout, Loadout]): string {
  switch (by.kind) {
    case 'spell': return sides[by.unit < 2 ? 0 : 1].spells.find((s) => s.id === by.id)?.name ?? 'a spell';
    case 'nature': return sides[by.side].nature.traitName;
    case 'wand': return sides[by.side].wand.name;
    case 'pet': return sides[by.side].pet.name;
    case 'act': return sides[by.unit < 2 ? 0 : 1].pet.name;
    case 'burn': return 'Burn';
    case 'thorns': return 'Thorns';
    case 'dark': return 'The Dark';
  }
}

export function report(sides: readonly [Loadout, Loadout], res: Result, me: Side = 0): Report {
  const { log } = res, foe: Side = me === 0 ? 1 : 0, won = res.winner === me;
  const mine = me * 2, theirs = foe * 2;
  const loser = won ? theirs : mine;

  // Biggest chain
  const best: { n: number; names: string[] }[] = [{ n: 0, names: [] }, { n: 0, names: [] }];
  let names: string[] = [], side: Side = me;
  const add = (n: string) => { if (names.at(-1) !== n && !names.includes(n)) names.push(n); };
  const dealt = new Map<string, number>();
  let skips = 0, theirSoak = 0, toThorns = 0, hexed = 0, snuffs = 0, snuffDamage = 0, last: Ev | null = null, darkHits = 0;
  let lead = 0, turnedAt = '';
  const hp: number[] = sides.flatMap((s) => [s.wand.hp, s.pet.hp]);
  const max = [...hp];
  let actor = '';
  let myBurn = 0;
  for (const e of log) {
    if (e.k === 'turn') { if (!e.given) { names = []; side = (e.u < 2 ? 0 : 1); } }
    if (e.k === 'cast') { const n = sides[e.u < 2 ? 0 : 1].spells[e.slot]!.name; add(n); actor = n; if (e.u === mine && e.spell === 'snuff') snuffs++; }
    if (e.k === 'act') { actor = sides[e.u < 2 ? 0 : 1].pet.name; add(actor); }
    if (e.k === 'proc') { add(causeName(e.by, sides)); if (e.combo > best[side]!.n) best[side] = { n: e.combo, names: [...names] }; }
    if (e.k === 'skip' && e.u === mine) skips++;
    if (e.k === 'give' && e.status === 'burn' && e.to === theirs) myBurn += e.n;
    if (e.k === 'hit') {
      if (e.to === theirs) theirSoak += e.soaked;
      if (e.to === mine && e.by.kind === 'thorns') toThorns += e.n;
      if (e.by.kind === 'dark') darkHits++;
      if (e.to === theirs && e.by.kind === 'spell' && e.by.id === 'snuff') snuffDamage += e.n + e.soaked;
      if (e.to === loser) { const n = causeName(e.by, sides); dealt.set(n, (dealt.get(n) ?? 0) + e.n); }
      if (e.to === mine && last?.k === 'give' && last.status === 'hex') hexed++;
      hp[e.to] = e.hp;
      const now = Math.sign(hp[mine]! / max[mine]! - hp[theirs]! / max[theirs]! || 0);
      if (now && now !== lead) { lead = now; turnedAt = e.by.kind === 'burn' || e.by.kind === 'thorns' ? causeName(e.by, sides) : actor; }
    }
    if (e.k === 'heal') hp[e.to] = e.hp;
    last = e;
  }
  const causes = [...dealt].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 3);
  const total = [...dealt.values()].reduce((a, b) => a + b, 0) || 1, top = causes[0] ?? { name: 'Bad luck', n: 0 };
  const pct = Math.round((top.n / total) * 100);
  const rival = sides[foe];
  const status = (s: Status) => rival.wand.lines.concat(rival.nature.line, ...rival.pet.lines).some((l) => l.passive?.effects.some((x) => x.do === 'give' && x.status === s)) || rival.spells.some((x) => x.effects.some((y) => y.do === 'give' && y.status === s));

  const why = won
    ? `${top.name} did ${pct}% of the work.${turnedAt === top.name && lead === 1 ? ' That is what turned it.' : turnedAt && lead === 1 ? ` You pulled ahead with ${turnedAt}.` : ''}`
    : skips >= 2 ? `You lost ${skips} turns to Frost, and ${top.name} did ${pct}% of the damage.`
      : `${top.name} did ${pct}% of the damage.${turnedAt === top.name && lead === -1 ? ' You never quite recovered.' : turnedAt && lead === -1 ? ` It slipped away at ${turnedAt}.` : ''}`;

  const my = sides[me], has = (id: string) => my.spells.some((s) => s.id === id);
  const spends = my.spells.some((s) => s.effects.some((x) => x.do === 'hit'));
  let tip: string;
  if (won) tip = '';
  else if (!spends && !my.spells.some((s) => s.effects.some((x) => x.do === 'give' && x.status === 'burn'))) tip = 'Your book has no way to hurt anyone. Swap one spell for something ruder.';
  else if (snuffs >= 1 && snuffDamage / snuffs < 10) tip = `Snuff the Wick found almost no Burn to use. ${has('tallow') ? 'Cast Dripping Tallow just before it.' : 'It needs a spell that gives Burn before it.'}`;
  else if (toThorns >= 14) tip = `You lost ${toThorns} health to their Thorns. Many small hits are a bad idea here. Try one big hit, or Burn.`;
  else if (skips >= 2) tip = 'Your wand and pet still work while you are frozen. Lean on them, or win before the cold sets in.';
  else if (theirSoak >= 45 && myBurn < 12) tip = `Their Ward soaked ${theirSoak} damage. Burn ignores Ward completely.`;
  else if (top.name === 'Burn' || (status('burn') && (dealt.get('Burn') ?? 0) > total * 0.3)) tip = 'Burn ignores Ward, so do not hide from it. Heal, or finish the duel sooner.';
  else if (has('gate') && !has('hedge') && !has('briar')) tip = 'Drop the Gate wants Ward first. A Polite Hedge just before it would help.';
  else if (has('encore') && my.spells[(my.spells.findIndex((s) => s.id === 'encore') + 2) % 3]!.effects.every((x) => x.do !== 'hit' && !(x.do === 'give' && x.status === 'burn'))) tip = 'Encore repeats the spell before it. Put your strongest one there.';
  else if (top.name === 'Five Small Grievances' || status('hex')) tip = 'Small hits add up when you carry Hex. Ward soaks them, and Thorns punish every single one.';
  else if (has('broth')) tip = 'Power is spent on your next hitting spell, once for every hit. Follow Ghost Broth with Five Small Grievances.';
  else if (darkHits) tip = 'It went on so long that the Dark got involved. Bring something that ends it.';
  else tip = 'Look at what your wand reacts to, then pick spells that set it off more often.';
  // Winners hear about their own best moment. Losers hear about whichever was bigger.
  const own = best[me]!, other = best[foe]!, mineShown = own.n > 1 && (won || own.n >= other.n), shown = mineShown || won ? own : other;
  return { won, combo: { n: shown.n, mine: shown === own, names: shown.names.slice(0, 3) }, causes, why, tip };
}
