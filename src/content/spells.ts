import type { Nature, Spell } from '../sim/types';

/** Three spells make a book. They are cast in order, over and over, so the order matters. */
const list: Spell[] = [
  { id: 'tallow', name: 'Dripping Tallow', text: 'Give the foe and their pet 4 {burn}.', flavor: 'Smells faintly of other people\'s birthdays.',
    effects: [{ do: 'give', status: 'burn', n: 4, to: 'foes' }] },
  { id: 'snuff', name: 'Snuff the Wick', text: 'Hit the foe for 5, plus 3 for each {burn} on them. Uses up the {burn}.', flavor: 'Two fingers, a little spit, no hard feelings.',
    effects: [{ do: 'hit', n: 5, to: 'foe', per: { status: 'burn', on: 'target', n: 3, spend: true } }] },
  { id: 'grievances', name: 'Five Small Grievances', text: 'Hit the foe 5 times, for 1 each.', flavor: 'None of them matter. All of them count.',
    effects: [{ do: 'hit', n: 1, to: 'foe', times: 5 }] },
  { id: 'shoulder', name: 'Cold Shoulder', text: 'Give the foe 3 {frost}, then hit them for 5.', flavor: 'Best served across a long dinner table.',
    effects: [{ do: 'give', status: 'frost', n: 3, to: 'foe' }, { do: 'hit', n: 5, to: 'foe' }] },
  { id: 'hedge', name: 'A Polite Hedge', text: 'You and your pet gain 9 {ward}.', flavor: 'It says "excuse me" and then it is simply there.',
    effects: [{ do: 'give', status: 'ward', n: 9, to: 'us' }] },
  { id: 'moon', name: 'The Moon, Briefly', text: 'Hit the foe for 16.', flavor: 'It is always put back before anyone checks.',
    effects: [{ do: 'hit', n: 16, to: 'foe' }] },
  { id: 'encore', name: 'Encore', text: 'Cast the spell before this one again, then gain 2 {power}.', flavor: 'Nobody asked for one. That has never stopped it.',
    effects: [{ do: 'previous' }, { do: 'give', status: 'power', n: 2, to: 'me' }] },
  { id: 'broth', name: 'Ghost Broth', text: 'Heal 8 and gain 4 {power}.', flavor: 'The recipe begins "first, ask nicely".',
    effects: [{ do: 'heal', n: 8, to: 'me' }, { do: 'give', status: 'power', n: 4, to: 'me' }] },
  { id: 'whistle', name: 'Two-Fingered Whistle', text: 'Your pet acts right away, 2 times.', flavor: 'Pitched so that only the disobedient can hear it.',
    effects: [{ do: 'act', to: 'pet', times: 2 }] },
  { id: 'gate', name: 'Drop the Gate', text: 'Hit the foe for 4, plus 1 for each {ward} you have.', flavor: 'The castle has been wanting to do this all evening.',
    effects: [{ do: 'hit', n: 4, to: 'foe', per: { status: 'ward', on: 'me', n: 1 } }] },
  { id: 'stare', name: 'The Portrait Stares', text: 'Give the foe 3 {hex}, then hit them for 3.', flavor: 'It has been waiting for you to sit down.',
    effects: [{ do: 'give', status: 'hex', n: 3, to: 'foe' }, { do: 'hit', n: 3, to: 'foe' }] },
  { id: 'briar', name: 'Briar Manners', text: 'Gain 3 {thorns} and 4 {ward}.', flavor: 'Do come in. Mind the everything.',
    effects: [{ do: 'give', status: 'thorns', n: 3, to: 'me' }, { do: 'give', status: 'ward', n: 4, to: 'me' }] },
];

const natures: Nature[] = [
  { id: 'candle', name: 'Candle', traitName: 'It Spreads', text: 'When the foe gains {burn}, hit them for 5.', flavor: 'You have always run a little warm.',
    line: { text: 'When the foe gains {burn}, hit them for 5.', passive: { when: { on: 'gain', who: 'foe', status: 'burn' }, effects: [{ do: 'hit', n: 5, to: 'foe' }] } } },
  { id: 'frost', name: 'Frost', traitName: 'While You Were Out', text: 'When the foe freezes, take a turn right away.', flavor: 'Ponds go quiet when you walk past.',
    line: { text: 'When the foe freezes, take a turn right away.', passive: { when: { on: 'freeze', who: 'foe' }, effects: [{ do: 'act', to: 'me' }] } } },
  { id: 'moss', name: 'Moss', traitName: 'Brambles', text: 'When you gain {ward}, also gain 2 {thorns}.', flavor: 'If you sit still long enough, things nest.',
    line: { text: 'When you gain {ward}, also gain 2 {thorns}.', passive: { when: { on: 'gain', who: 'me', status: 'ward' }, effects: [{ do: 'give', status: 'thorns', n: 2, to: 'me' }] } } },
  { id: 'ink', name: 'Ink', traitName: 'Underlined Twice', text: 'Every 2nd spell you cast happens again.', flavor: 'You talk in your sleep, in footnotes.',
    line: { text: 'Every 2nd spell you cast happens again.', passive: { when: { on: 'cast', who: 'me' }, every: 2, effects: [{ do: 'repeat' }] } } },
  { id: 'moth', name: 'Moth', traitName: 'Drawn to It', text: 'Every 2nd time the foe gains {burn} or {frost}, they also gain 2 {hex}.', flavor: 'You have never once walked past a lit window.',
    line: { text: 'Every 2nd time the foe gains {burn} or {frost}, they also gain 2 {hex}.', passive: { when: { on: 'gain', who: 'foe', status: ['burn', 'frost'] }, every: 2, effects: [{ do: 'give', status: 'hex', n: 2, to: 'foe' }] } } },
  { id: 'burrow', name: 'Burrow', traitName: 'Good Company', text: 'When your pet acts, gain 2 {power}.', flavor: 'Animals tell you things. Mostly complaints.',
    line: { text: 'When your pet acts, gain 2 {power}.', passive: { when: { on: 'cast', who: 'pet' }, effects: [{ do: 'give', status: 'power', n: 2, to: 'me' }] } } },
  { id: 'grave', name: 'Grave', traitName: 'Not On My Shift', text: 'The first time you would fall, stay up with 20 health.', flavor: 'You were very nearly on time for your own funeral.',
    line: { text: 'The first time you would fall, stay up with 20 health.', bend: 'stay' } },
];

const index = <T extends { id: string }>(xs: T[]): Record<string, T> => Object.fromEntries(xs.map((x) => [x.id, x]));
export const SPELLS = index(list);
export const NATURES = index(natures);
/** Natures a new player may choose. The rest are learned in the castle. */
export const FIRST_NATURES = ['candle', 'frost', 'moss', 'ink', 'moth', 'burrow'] as const;
