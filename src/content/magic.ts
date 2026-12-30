import type { Effect, Line, Status, Trigger } from '../sim/types';

/**
 * The grammar that writes one-of-a-kind magic: "when X" + "do Y", sized to a budget.
 * `rate` is how often X tends to happen in a fight; `worth` is what one unit of Y is worth, in health.
 * Both were measured with `npm run balance -- lines`.
 */
type Theme = Status | 'magic';
interface When { id: string; trigger: Trigger; rate: number; one: string; many: (n: string) => string; themes: Theme[] }
interface Then { id: string; effect: (n: number) => Effect; worth: number; text: (n: number) => string; theme: Theme | null; max: number }

export const WHENS: readonly When[] = [
  { id: 'cast', trigger: { on: 'cast', who: 'me' }, rate: 18, one: 'When you cast', many: (n) => `On every ${n} spell you cast`, themes: [] },
  { id: 'petActs', trigger: { on: 'cast', who: 'pet' }, rate: 11, one: 'When your pet acts', many: (n) => `Every ${n} time your pet acts`, themes: [] },
  { id: 'hurt', trigger: { on: 'hurt', who: 'me' }, rate: 16, one: 'When you are hurt', many: (n) => `Every ${n} time you are hurt`, themes: ['thorns'] },
  { id: 'guarded', trigger: { on: 'guard' }, rate: 1.5, one: 'When your guard springs', many: (n) => `Every ${n} time your guard springs`, themes: [] },
  { id: 'foeCast', trigger: { on: 'cast', who: 'foe' }, rate: 18, one: 'When the foe casts', many: (n) => `On every ${n} spell the foe casts`, themes: [] },
  { id: 'burned', trigger: { on: 'gain', who: 'foe', status: 'burn' }, rate: 11, one: 'When the foe gains {burn}', many: (n) => `Every ${n} time the foe gains {burn}`, themes: ['burn'] },
  { id: 'frosted', trigger: { on: 'gain', who: 'foe', status: 'frost' }, rate: 8, one: 'When the foe gains {frost}', many: (n) => `Every ${n} time the foe gains {frost}`, themes: ['frost'] },
  { id: 'hexed', trigger: { on: 'gain', who: 'foe', status: 'hex' }, rate: 11, one: 'When the foe gains {hex}', many: (n) => `Every ${n} time the foe gains {hex}`, themes: ['hex'] },
  { id: 'warded', trigger: { on: 'gain', who: 'me', status: 'ward' }, rate: 11, one: 'When you gain {ward}', many: (n) => `Every ${n} time you gain {ward}`, themes: ['ward'] },
  { id: 'powered', trigger: { on: 'gain', who: 'me', status: 'power' }, rate: 8, one: 'When you gain {power}', many: (n) => `Every ${n} time you gain {power}`, themes: ['power'] },
  { id: 'frozen', trigger: { on: 'freeze', who: 'foe' }, rate: 1.5, one: 'When the foe freezes', many: (n) => `Every ${n} time the foe freezes`, themes: ['frost'] },
  { id: 'start', trigger: { on: 'start' }, rate: 1, one: 'At the start', many: () => 'At the start', themes: [] },
];

export const THENS: readonly Then[] = [
  { id: 'burn', effect: (n) => ({ do: 'give', status: 'burn', n, to: 'foe' }), worth: 2.6, text: (n) => `the foe gains ${n} {burn}`, theme: 'burn', max: 6 },
  { id: 'frost', effect: (n) => ({ do: 'give', status: 'frost', n, to: 'foe' }), worth: 2, text: (n) => `the foe gains ${n} {frost}`, theme: 'frost', max: 4 },
  { id: 'hex', effect: (n) => ({ do: 'give', status: 'hex', n, to: 'foe' }), worth: 2.8, text: (n) => `the foe gains ${n} {hex}`, theme: 'hex', max: 4 },
  { id: 'ward', effect: (n) => ({ do: 'give', status: 'ward', n, to: 'me' }), worth: 1, text: (n) => `gain ${n} {ward}`, theme: 'ward', max: 12 },
  { id: 'power', effect: (n) => ({ do: 'give', status: 'power', n, to: 'me' }), worth: 1.4, text: (n) => `gain ${n} {power}`, theme: 'power', max: 6 },
  { id: 'thorns', effect: (n) => ({ do: 'give', status: 'thorns', n, to: 'me' }), worth: 2.6, text: (n) => `gain ${n} {thorns}`, theme: 'thorns', max: 5 },
  { id: 'heal', effect: (n) => ({ do: 'heal', n }), worth: 0.9, text: (n) => `heal ${n}`, theme: null, max: 12 },
  { id: 'hit', effect: (n) => ({ do: 'hit', n }), worth: 1.2, text: (n) => `hit the foe for ${n}`, theme: null, max: 12 },
  { id: 'magic', effect: (n) => ({ do: 'magic', n }), worth: 5, text: (n) => `gain ${n} {magic}`, theme: 'magic', max: 3 },
  { id: 'pet', effect: () => ({ do: 'act' }), worth: 5, text: () => 'your pet acts right away', theme: null, max: 1 },
];

const nth = (n: number) => (n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

/** Pairs that would only talk to themselves. */
export const sensible = (when: string, then: string): boolean => {
  const w = WHENS.find((x) => x.id === when)!, t = THENS.find((x) => x.id === then)!;
  if (when === 'petActs' && then === 'pet') return false;
  if (when === 'frozen' && then === 'frost') return false;
  return !(t.theme && w.themes.includes(t.theme) && when !== 'hurt');
};

export function line(when: string, then: string, budget: number): Line {
  const w = WHENS.find((x) => x.id === when)!, t = THENS.find((x) => x.id === then)!;
  const ideal = budget / (w.rate * t.worth);
  let every = 1, n = Math.min(t.max, Math.max(1, Math.round(ideal)));
  if (ideal < 0.75 && when !== 'start') {
    every = Math.min(5, Math.max(2, Math.round(1 / ideal)));
    n = Math.min(t.max, Math.max(1, Math.round(ideal * every)));
  }
  const lead = every > 1 ? w.many(nth(every)) : w.one;
  return { text: `${lead}, ${t.text(n)}.`, passive: { when: w.trigger, ...(every > 1 ? { every } : {}), effects: [t.effect(n)] } };
}
