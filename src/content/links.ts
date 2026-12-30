import type { Effect, Line, Loadout, Spell, Status, Trigger } from '../sim/types';

/** Finds which pieces of a loadout set each other off, so the game can point it out in plain words. */
type Signal = Status | 'pet' | 'cast' | 'freeze' | 'hit';
const gives = (effects: readonly Effect[]): Set<Signal> => {
  const s = new Set<Signal>();
  for (const e of effects) { if (e.do === 'give') s.add(e.status); if (e.do === 'give' && e.status === 'frost') s.add('freeze'); if (e.do === 'act') s.add(e.to === 'pet' ? 'pet' : 'cast'); }
  return s;
};
const spellWants = (s: Spell): Set<Signal> => {
  const w = new Set<Signal>();
  for (const e of s.effects) if (e.do === 'hit') { if (e.per) w.add(e.per.status); if ((e.times ?? 1) > 1) { w.add('hex'); w.add('power'); } else if (!e.per) w.add('power'); }
  return w;
};
const lineWants = (l: Line): Set<Signal> => {
  const t: Trigger | undefined = l.passive?.when, w = new Set<Signal>();
  if (t?.on === 'gain') for (const s of typeof t.status === 'string' ? [t.status] : t.status) w.add(s);
  if (t?.on === 'freeze') w.add('freeze');
  if (t?.on === 'cast' && t.who === 'pet') w.add('pet');
  if (l.bend === 'slowburn') w.add('burn');
  if (l.bend === 'deepcold') w.add('frost');
  if (l.bend === 'heldpower') w.add('power');
  return w;
};
export interface Node { name: string; id: string; gives: Set<Signal>; wants: Set<Signal> }
export const spellNode = (s: Spell): Node => ({ name: s.name, id: s.id, gives: gives(s.effects), wants: spellWants(s) });
export function nodes(l: Loadout): Node[] {
  const of = (id: string, name: string, lines: Line[], extra: readonly Effect[] = []): Node => ({
    id, name, gives: new Set([...lines.flatMap((x) => [...gives(x.passive?.effects ?? [])]), ...gives(extra)]), wants: new Set(lines.flatMap((x) => [...lineWants(x)])),
  });
  return [of('nature', `your ${l.nature.name} nature`, [l.nature.line]), of('wand', 'your wand', l.wand.lines), of('pet', l.pet.name, l.pet.lines, l.pet.act.effects), ...l.spells.map(spellNode)];
}
const meets = (a: Set<Signal>, b: Set<Signal>) => [...a].some((x) => b.has(x));
export const partners = (n: Node, l: Loadout): string[] => nodes(l).filter((m) => m.id !== n.id && (meets(n.gives, m.wants) || meets(m.gives, n.wants))).map((m) => m.name);
