import { pick, rng, type Rng } from '../sim/rng';
import type { Bend, Line, Rarity, Wand } from '../sim/types';
import { line, sensible, THENS, WHENS } from './magic';

/**
 * A wand is three things: a stem (how it carries you), a flame (its main magic) and habits (its own oddities).
 * Everything about it, down to its name and history, grows from one seed.
 */
export interface Stem { id: string; name: string; hp: number; hold: number; flow: number; first: number; pace: 'quick' | 'steady' | 'heavy'; from: string[] }
const QUICK = { hp: 160, hold: 8, flow: 4, first: 3, pace: 'quick' } as const, STEADY = { hp: 174, hold: 10, flow: 4, first: 1, pace: 'steady' } as const, HEAVY = { hp: 200, hold: 13, flow: 3, first: 3, pace: 'heavy' } as const;

export const STEMS: readonly Stem[] = [
  { id: 'thorn', name: 'blackthorn', ...QUICK, from: ['Cut from a hedge that has since moved away', 'Grew through a locked door to reach someone'] },
  { id: 'bone', name: 'heron bone', ...QUICK, from: ['Left on a windowsill by a heron, as payment', 'Found standing upright in wet sand, pointing inland'] },
  { id: 'glass', name: 'blown glass', ...QUICK, from: ['Blown by a glassmaker with the hiccups', 'Used for years as a very disappointing thermometer'] },
  { id: 'drift', name: 'driftwood', ...STEADY, from: ['Washed up forty miles from any sea', 'Pulled from a river that asked for it back'] },
  { id: 'root', name: 'arguing root', ...STEADY, from: ['Dug up mid-sentence', 'Won in a debate with a turnip field'] },
  { id: 'icicle', name: 'unmelted ice', ...STEADY, from: ['Snapped off a roof in August', 'Has declined to melt on four separate occasions'] },
  { id: 'brass', name: 'stair-rod brass', ...HEAVY, from: ['Taken from the one stair that nobody trips on', 'Polished nightly by someone who does not work here'] },
  { id: 'chair', name: 'chair leg', ...HEAVY, from: ['From a chair that was always already warm', 'The chair is fine. The chair has not noticed'] },
];

export interface Flame { id: string; name: string; when: string; then: string; budget: number; theme: 'burn' | 'frost' | 'hex' | 'ward' | 'power' | 'thorns'; nouns: string[] }
/** Main magics. `budget` is tuned so that all of them are worth chasing. */
export const FLAMES: readonly Flame[] = [
  { id: 'grudge', name: 'Grudgeflame', when: 'hurt', then: 'burn', budget: 24, theme: 'burn', nouns: ['Grudge', 'Reproach', 'Last Word'] },
  { id: 'ember', name: 'Emberlight', when: 'cast', then: 'burn', budget: 33, theme: 'burn', nouns: ['Matchstick', 'Supper Bell', 'Chimney'] },
  { id: 'rime', name: 'Rimelight', when: 'cast', then: 'frost', budget: 26, theme: 'frost', nouns: ['Draught', 'January', 'Long Pause'] },
  { id: 'watch', name: 'Watchlight', when: 'foeCast', then: 'frost', budget: 26, theme: 'frost', nouns: ['Curfew', 'Night Watch', 'Raised Eyebrow'] },
  { id: 'spite', name: 'Spitelight', when: 'cast', then: 'hex', budget: 39, theme: 'hex', nouns: ['Second Opinion', 'Whisper', 'Unkind Letter'] },
  { id: 'moth', name: 'Mothlight', when: 'petActs', then: 'hex', budget: 36, theme: 'hex', nouns: ['Lullaby', 'Wardrobe', 'Lampshade'] },
  { id: 'hearth', name: 'Hearthlight', when: 'cast', then: 'ward', budget: 30, theme: 'ward', nouns: ['Doorstop', 'Eiderdown', 'Good Fence'] },
  { id: 'brood', name: 'Broodlight', when: 'hurt', then: 'power', budget: 24, theme: 'power', nouns: ['Temper', 'Kettle', 'Deep Breath'] },
  { id: 'pack', name: 'Packlight', when: 'petActs', then: 'power', budget: 27, theme: 'power', nouns: ['Leash', 'Biscuit Tin', 'Dinner Whistle'] },
  { id: 'briar', name: 'Briarlight', when: 'hurt', then: 'thorns', budget: 33, theme: 'thorns', nouns: ['Rosebush', 'Handshake', 'Hatpin'] },
];
export const HABIT = { budget: 15 };

interface Twist { bend: Bend; text: string; names: string[] }
/** Rule-breaking magic, on singular wands only. */
export const TWISTS: readonly Twist[] = [
  { bend: 'slowburn', text: '{burn} you give fades half as fast.', names: ['The Candle That Outlived the Family', 'Nineteen Winters and No Smoke'] },
  { bend: 'freeguard', text: 'Your guards cost 1 {magic} less.', names: ['Goodbye, Then Hello', 'The Tuesday Before Last'] },
  { bend: 'doubled', text: 'If your first spell of a turn costs 1 {magic}, it happens twice.', names: ['What the Echo Said First', 'Both of Mrs. Alder\'s Husbands'] },
  { bend: 'overflow', text: '{magic} you have no room for becomes 4 {ward} each.', names: ['The Cup That Would Not Say When', 'Rather Too Much Rain'] },
  { bend: 'deepcold', text: 'Your foe always freezes at 4 {frost}, however often they thaw.', names: ['The Lake With Someone\'s Boots In It', 'A Winter Kept in a Drawer'] },
  { bend: 'heldpower', text: 'You keep half of your {power} after hitting with it.', names: ['The Breath Held Since Autumn', 'Thunder, Folded Twice'] },
];

const OWNERS = ['Aunt Marrow', 'the Ferryman', 'Widow Tansy', 'a Polite Burglar', 'the Third Bell-ringer', 'Little Osk', 'the Under-Butler', 'Doctor Hemlow', 'nobody\'s Uncle', 'the Lighthouse Twins', 'Bishop Crake', 'the Night Baker'];
const ADJ: Record<string, string[]> = {
  cast: ['Talkative', 'Overeager'], petActs: ['Tame', 'Well-Fed'], hurt: ['Sore', 'Unforgiving'], guarded: ['Protective', 'Motherly'], foeCast: ['Jealous', 'Nosy'],
  burned: ['Singed', 'Smouldering'], frosted: ['Shivering', 'Blue-Lipped'], hexed: ['Crooked', 'Muttering'], warded: ['Buttoned-Up', 'Respectable'],
  powered: ['Swaggering', 'Impatient'], frozen: ['Patient', 'Wintering'], start: ['Early', 'Punctual'],
};
const DETAIL = [
  'It hums when someone lies in the next room', 'It is always slightly wetter than the weather', 'Moths are polite to it', 'It has been buried twice, never by the same person',
  'Left alone, it turns to face north-by-regret', 'It smells of rain on a Sunday', 'Someone has scratched "NOT YOURS" on it, then "sorry"', 'Dogs pretend not to see it',
  'It is one inch longer after dark', 'It once stopped a clock and has not said why', 'It rolls uphill, if you let it', 'It has a favorite chair', 'Children dream about it before they meet it',
  'It leaves a ring on tables, though it is dry', 'It will not be put down facing a mirror',
];
const BUYERS = ['Last carried by', 'Returned, twice, by', 'Borrowed without asking from', 'Mentioned in the will of', 'Outlived'];

const any = <T>(r: Rng, xs: readonly T[]): T => xs[pick(r, xs.length)]!;

export function habit(r: Rng, avoid: readonly string[], budget = HABIT.budget): { line: Line; when: string; then: string } {
  for (;;) {
    const w = any(r, WHENS).id, t = any(r, THENS).id;
    if (!avoid.includes(w) && sensible(w, t)) return { line: line(w, t, budget), when: w, then: t };
  }
}

/** Looks are drawn from the same seed, so the picture is as unique as the magic. See `src/art/wand.ts`. */
export interface WandParts { stem: Stem; flame: Flame; habits: { when: string; then: string }[]; twist: Twist | null; look: number }

export function wandFrom(seed: number, rarity: Rarity): Wand & { parts: WandParts } {
  const r = rng(seed);
  const stem = any(r, STEMS), flame = any(r, FLAMES);
  const lines: Line[] = [line(flame.when, flame.then, flame.budget)];
  const h1 = habit(r, [flame.when]);
  lines.push(h1.line);
  const habits = [h1];
  let twist: Twist | null = null;
  if (rarity === 'strange') { const h2 = habit(r, [flame.when, h1.when]); lines.push(h2.line); habits.push(h2); }
  if (rarity === 'singular') { twist = any(r, TWISTS); lines.push({ text: twist.text, bend: twist.bend }); }
  const owner = any(r, OWNERS), adj = any(r, ADJ[h1.when]!), noun = any(r, flame.nouns);
  const name = twist ? any(r, twist.names) : rarity === 'strange' || pick(r, 2) ? `${owner[0]!.toUpperCase()}${owner.slice(1)}${owner.endsWith('s') ? '\'' : '\'s'} ${adj} ${noun}` : `The ${adj} ${noun}`;
  const story = `${any(r, stem.from)}. ${any(r, BUYERS)} ${any(r, OWNERS.filter((o) => o !== owner))}. ${any(r, DETAIL)}.`;
  return { key: `w${seed.toString(36)}-${rarity[1]}`, name, story, rarity, hp: stem.hp, hold: stem.hold, flow: stem.flow, first: stem.first, stem: stem.id, lines, parts: { stem, flame, habits, twist, look: r() } };
}

/** About one wand in six is strange and one in twenty-five is singular. `dry` counts finds since the last singular. */
export function rollRarity(r: Rng, dry: number, luck = 0): Rarity {
  const n = pick(r, 100) - luck;
  if (n < 4 || dry >= 20) return 'singular';
  return n < 21 ? 'strange' : 'plain';
}
