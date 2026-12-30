import { pick, type Rng } from '../sim/rng';
import type { Line } from '../sim/types';
import { line, sensible, THENS, WHENS } from './magic';

/** What you choose between after a win. Everything here lasts for the rest of the climb. */
export interface CharmSpec { when: string; then: string; budget: number }
export type Boon =
  | { id: 'rest' | 'sharp' | 'tough' | 'both' | 'deep' | 'spring' }
  | { id: 'charm'; charm: CharmSpec; name: number };

export const PLAIN_BOONS = {
  rest: { name: 'A Proper Nap', text: 'Recover 60% of your health.' },
  sharp: { name: 'Sharpen the Consonants', text: 'Your spells are 15% stronger.' },
  tough: { name: 'A Second Breakfast', text: 'You have 15% more health.' },
  both: { name: 'Stand Up Straight', text: 'Your spells are 8% stronger, and you have 8% more health.' },
  deep: { name: 'Deeper Pockets', text: 'Hold 3 more {magic}, and begin each duel with 2 more.' },
  spring: { name: 'A Leak in the Moon', text: '1 more {magic} returns every turn.' },
} as const;
const CHARMS = ['A Button That Is Watching', 'Half a Bell', 'The Wrong Key', 'A Tooth, Not Yours', 'Somebody\'s Good Spoon', 'A Jar of Tuesday', 'A Ribbon With a Grudge', 'The Smallest Door', 'A Coin That Lands Twice', 'Warm Pebble', 'A Letter to Nobody', 'One Glove, Waving', 'A Pinch of Attic', 'The Other Sock', 'A Whisper in a Matchbox', 'A Very Old Biscuit'];

export const charmLine = (c: CharmSpec): Line => line(c.when, c.then, c.budget);
export const boonName = (b: Boon): string => (b.id === 'charm' ? CHARMS[b.name % CHARMS.length]! : PLAIN_BOONS[b.id].name);
export const boonText = (b: Boon): string => (b.id === 'charm' ? charmLine(b.charm).text : PLAIN_BOONS[b.id].text);

export function rollSpec(r: Rng, budget: number, then?: string): CharmSpec {
  for (;;) {
    const w = WHENS[pick(r, WHENS.length)]!.id, t = then ?? THENS[pick(r, THENS.length)]!.id;
    if (sensible(w, t)) return { when: w, then: t, budget };
  }
}
/** Three different offers. */
export function rollBoons(r: Rng, won: number, worn: number): Boon[] {
  const out: Boon[] = [];
  const add = (b: Boon) => { if (b.id === 'charm' || !out.some((x) => x.id === b.id)) out.push(b); };
  if (worn < 600 && pick(r, 100) < 60) add({ id: 'rest' });
  while (out.length < 3) {
    const n = pick(r, 100);
    if (n < 45) { if (out.filter((x) => x.id === 'charm').length < 2) add({ id: 'charm', charm: rollSpec(r, 30 + Math.min(30, won)), name: r() }); } else if (n < 60) add({ id: 'sharp' }); else if (n < 75) add({ id: 'tough' }); else if (n < 85) add({ id: 'both' }); else if (n < 95) add({ id: 'deep' }); else if (won >= 2) add({ id: 'spring' });
  }
  return out;
}
