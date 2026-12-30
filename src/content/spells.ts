import type { Effect, GuardId, Nature, School, Spell } from '../sim/types';

const give = (status: 'burn' | 'frost' | 'hex' | 'ward' | 'power' | 'thorns', n: number): Effect => ({ do: 'give', status, n, to: status === 'burn' || status === 'frost' || status === 'hex' ? 'foe' : 'me' });
const hit = (n: number, times?: number): Effect => ({ do: 'hit', n, ...(times ? { times } : {}) });
type Raw = [id: string, name: string, cost: number, text: string, flavor: string, effects: Effect[]];
const school = (id: string, name: string, plan: string, ...raw: [Raw, Raw, Raw]): School => ({ id, name, plan, spells: raw.map(([sid, sname, cost, text, flavor, effects]): Spell => ({ id: sid, name: sname, cost, text, flavor, effects, school: id })) as unknown as School['spells'] });

/** Seven schools. You take three into a duel. Each has a cheap, a medium and an expensive spell. */
const list: School[] = [
  school('candle', 'Candle', 'Sets things on fire. Burn ignores Ward.',
    ['tallow', 'Dripping Tallow', 1, 'Give the foe 2 {burn}.', 'Smells faintly of other people\'s birthdays.', [give('burn', 2)]],
    ['snuff', 'Snuff the Wick', 3, 'Hit for 10, plus 3 for each {burn} on the foe. Uses up the {burn}.', 'Two fingers, a little spit, no hard feelings.', [{ do: 'hit', n: 10, per: { status: 'burn', on: 'foe', n: 3, spend: true } }]],
    ['furniture', 'Burn the Furniture', 6, 'Hit for 22 and give the foe 6 {burn}.', 'Start with the chairs. Nobody was using the chairs.', [hit(22), give('burn', 6)]]),
  school('frost', 'Frost', 'Slows the foe down until they freeze.',
    ['window', 'Shut That Window', 1, 'Give the foe 1 {frost} and hit for 3.', 'Were you born in a barn? Were you born in a glacier?', [give('frost', 1), hit(3)]],
    ['shoulder', 'Cold Shoulder', 3, 'Give the foe 3 {frost}, then hit for 12.', 'Best served across a long dinner table.', [give('frost', 3), hit(12)]],
    ['lake', 'Invite the Lake In', 6, 'Hit for 38, plus 4 for each {frost} on the foe.', 'It wipes its feet. It is only feet.', [{ do: 'hit', n: 38, per: { status: 'frost', on: 'foe', n: 4 } }]]),
  school('moss', 'Moss', 'Hides behind Ward, and prickles.',
    ['hedge', 'A Polite Hedge', 1, 'Gain 7 {ward}.', 'It says "excuse me" and then it is simply there.', [give('ward', 7)]],
    ['briar', 'Briar Manners', 3, 'Gain 10 {ward} and 3 {thorns}.', 'Do come in. Mind the everything.', [give('ward', 10), give('thorns', 3)]],
    ['gate', 'Drop the Gate', 6, 'Hit for 38, plus 1 for each {ward} you have.', 'The castle has been wanting to do this all evening.', [{ do: 'hit', n: 38, per: { status: 'ward', on: 'me', n: 1 } }]]),
  school('ink', 'Ink', 'Finds extra magic, and says everything twice.',
    ['dip', 'Borrowed Ink', 0, 'Lose 18 health and gain 2 {magic}.', 'You will give it back. You have always meant to.', [{ do: 'pay', n: 18 }, { do: 'magic', n: 2 }]],
    ['encore', 'Encore', 4, 'The spell you cast before this one, this turn, happens again.', 'Nobody asked for one. That has never stopped it.', [{ do: 'previous' }]],
    ['grievances', 'Five Small Grievances', 6, 'Hit 5 times, for 6 each.', 'None of them matter. All of them count.', [hit(6, 5)]]),
  school('moth', 'Moth', 'Stacks Hex, so every hit hurts more.',
    ['moths', 'A Few Moths', 1, 'Give the foe 1 {hex} and hit for 2.', 'You said a few. This is what a few looks like.', [give('hex', 1), hit(2)]],
    ['stare', 'The Portrait Stares', 3, 'Give the foe 2 {hex}, then hit 2 times, for 4 each.', 'It has been waiting for you to sit down.', [give('hex', 2), hit(4, 2)]],
    ['moon', 'The Moon, Briefly', 6, 'Hit for 38, plus 4 for each {hex} on the foe.', 'It is always put back before anyone checks.', [{ do: 'hit', n: 38, per: { status: 'hex', on: 'foe', n: 4 } }]]),
  school('burrow', 'Burrow', 'Saves up Power, and lets the pet do the work.',
    ['whistle', 'Two-Fingered Whistle', 1, 'Your pet acts right away.', 'Pitched so that only the disobedient can hear it.', [{ do: 'act' }]],
    ['digin', 'Dig In', 3, 'Gain 5 {power} and 5 {ward}.', 'Down here, nobody can see you making the face.', [give('power', 5), give('ward', 5)]],
    ['stampede', 'Everybody Out', 6, 'Hit for 30, then your pet acts 2 times.', 'There were more of them in there than you thought.', [hit(30), { do: 'act', times: 2 }]]),
  school('grave', 'Grave', 'Heals, and takes what it is owed.',
    ['broth', 'Ghost Broth', 1, 'Heal 3 and gain 1 {power}.', 'The recipe begins "first, ask nicely".', [{ do: 'heal', n: 3 }, give('power', 1)]],
    ['shovel', 'Borrow a Shovel', 3, 'Hit for 13, heal 4, and take 1 {magic} from the foe.', 'It comes back heavier.', [hit(13), { do: 'heal', n: 4 }, { do: 'drain', n: 1 }]],
    ['visitors', 'Visitors', 6, 'Hit for 28 and heal 12. Clears your {burn}, {frost} and {hex}.', 'Put the kettle on. Put all the kettles on.', [hit(28), { do: 'heal', n: 12 }, { do: 'cleanse' }]]),
];

const nature = (id: string, traitName: string, text: string, flavor: string, line: Omit<Nature['line'], 'text'>): Nature => ({ id, name: id[0]!.toUpperCase() + id.slice(1), traitName, text, flavor, line: { text, ...line } });
const natures: Nature[] = [
  nature('candle', 'It Spreads', 'When the foe gains {burn}, hit them for 2.', 'You have always run a little warm.', { passive: { when: { on: 'gain', who: 'foe', status: 'burn' }, effects: [hit(2)] } }),
  nature('frost', 'While You Were Out', 'When the foe freezes, gain 3 {magic}.', 'Ponds go quiet when you walk past.', { passive: { when: { on: 'freeze', who: 'foe' }, effects: [{ do: 'magic', n: 3 }] } }),
  nature('moss', 'Brambles', 'When you gain {ward}, also gain 1 {thorns}.', 'If you sit still long enough, things nest.', { passive: { when: { on: 'gain', who: 'me', status: 'ward' }, effects: [give('thorns', 1)] } }),
  nature('ink', 'Underlined Twice', 'Every 6th spell you cast happens again.', 'You talk in your sleep, in footnotes.', { passive: { when: { on: 'cast', who: 'me' }, every: 6, effects: [{ do: 'repeat' }] } }),
  nature('moth', 'Drawn to It', 'Every 2nd time the foe gains {burn} or {frost}, they also gain 2 {hex}.', 'You have never once walked past a lit window.', { passive: { when: { on: 'gain', who: 'foe', status: ['burn', 'frost'] }, every: 2, effects: [give('hex', 2)] } }),
  nature('burrow', 'Good Company', 'When your pet acts, gain 2 {power}.', 'Animals tell you things. Mostly complaints.', { passive: { when: { on: 'cast', who: 'pet' }, effects: [give('power', 2)] } }),
  nature('grave', 'Not On My Shift', 'The first time you would fall, stay up with 5% health.', 'You were very nearly on time for your own funeral.', { bend: 'stay' }),
];

export interface Guard { id: GuardId; name: string; text: string; short: string }
export const GUARD: Record<GuardId, Guard> = {
  door: { id: 'door', name: 'Shut the Door', short: 'Halves spell damage', text: 'Halves all spell damage on their next turn.' },
  mirror: { id: 'mirror', name: 'Hold Up a Mirror', short: 'Bounces a big spell', text: 'Their next expensive spell happens to them instead.' },
  snare: { id: 'snare', name: 'Tie Their Laces', short: 'Trips the 2nd spell', text: 'The second spell they cast fails, and you take the magic they spent on it.' },
};

const index = <T extends { id: string }>(xs: readonly T[]): Record<string, T> => Object.fromEntries(xs.map((x) => [x.id, x]));
export const SCHOOLS = index(list);
export const SPELLS = index(list.flatMap((s) => s.spells as readonly Spell[]));
export const NATURES = index(natures);
export const SCHOOL_IDS = list.map((s) => s.id);
/** The three schools each nature starts with. */
export const FIRST_SCHOOLS: Record<string, readonly [string, string, string]> = {
  candle: ['candle', 'ink', 'moss'], frost: ['frost', 'moss', 'grave'], moss: ['moss', 'candle', 'grave'], ink: ['ink', 'moth', 'candle'],
  moth: ['moth', 'frost', 'ink'], burrow: ['burrow', 'moss', 'moth'], grave: ['grave', 'burrow', 'frost'],
};
