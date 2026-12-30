import { pick, rng, type Rng } from '../sim/rng';
import type { Pet, Rarity } from '../sim/types';
import { line, sensible, THENS } from './magic';

export interface Species { id: string; name: string; about: string; act: Pet['act']; trick: Pet['trick']; names: string[] }
export const SPECIES: Record<string, Species> = {
  soot: { id: 'soot', name: 'Inkcat', about: 'A cat-shaped spill. Nobody spilled it.',
    act: { text: 'Hits the foe for 4 and gives them 1 {hex}.', effects: [{ do: 'give', status: 'hex', n: 1, to: 'foe' }, { do: 'hit', n: 4 }] },
    trick: { name: 'Knock It Off', text: 'Knocks away the foe\'s guard and hits for 10.', effects: [{ do: 'unguard' }, { do: 'hit', n: 10 }], rest: 3 }, names: ['Blot', 'Smudge', 'Comma', 'Midnight, Probably', 'Mrs. Spill', 'Footnote'] },
  parapet: { id: 'parapet', name: 'Tower Snail', about: 'Its shell is a very small tower. There is a light on upstairs.',
    act: { text: 'You gain 5 {ward}.', effects: [{ do: 'give', status: 'ward', n: 5, to: 'me' }] },
    trick: { name: 'Everyone Inside', text: 'You gain 18 {ward}.', effects: [{ do: 'give', status: 'ward', n: 18, to: 'me' }], rest: 3 }, names: ['Parapet', 'Sir Pace', 'Buttress', 'Eventually', 'Landlord', 'Gable'] },
  cinder: { id: 'cinder', name: 'Coal Toad', about: 'Swallowed a hot coal once and has been smug ever since.',
    act: { text: 'Gives the foe 1 {burn}.', effects: [{ do: 'give', status: 'burn', n: 1, to: 'foe' }] },
    trick: { name: 'Cough It Up', text: 'You gain 2 {magic}.', effects: [{ do: 'magic', n: 2 }], rest: 3 }, names: ['Clinker', 'Hot Gerald', 'Hearthly', 'Bishop', 'Scorch', 'Aunt Coal'] },
};

const TEMPERS: Record<string, string> = {
  cast: 'Jealous', petActs: 'Busy', hurt: 'Loyal', guarded: 'Dramatic', foeCast: 'Nosy', burned: 'Greedy', frosted: 'Cold-pawed', hexed: 'Superstitious', warded: 'Cozy', powered: 'Boastful', frozen: 'Sly', start: 'Early-rising',
};
const PET_WHENS = Object.keys(TEMPERS);

export interface PetLook { coat: number; marking: number; mutation: 'none' | 'glow' | 'twotails' | 'crown'; seed: number }
export const PET_BUDGET = { plain: 12, strange: 18, singular: 24 } as const;

export function petFrom(seed: number, rarity: Rarity, speciesId?: string): Pet & { look: PetLook } {
  const r: Rng = rng(seed);
  const ids = Object.keys(SPECIES);
  const rolled = ids[pick(r, ids.length)]!;
  const s = SPECIES[speciesId ?? rolled]!;
  for (;;) {
    const w = PET_WHENS[pick(r, PET_WHENS.length)]!, t = THENS[pick(r, THENS.length)]!.id;
    if (!sensible(w, t)) continue;
    return {
      key: `p${seed.toString(36)}-${rarity[1]}-${s.id}`, species: s.id, name: s.names[pick(r, s.names.length)]!, temper: TEMPERS[w]!, rarity, act: s.act, trick: s.trick,
      lines: [line(w, t, PET_BUDGET[rarity])],
      look: { coat: rarity === 'plain' ? pick(r, 3) : 3 + pick(r, 3), marking: pick(r, 4), mutation: rarity === 'plain' ? 'none' : rarity === 'strange' ? 'glow' : (['twotails', 'crown'] as const)[pick(r, 2)]!, seed: r() },
    };
  }
}
