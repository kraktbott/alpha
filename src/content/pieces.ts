import type { Artifact, Content, Pet, Spell, Wizard } from '../sim/types';

/** Numbers here are tuned with `npm run balance`. A test checks that every number in the data appears in its text. */

const wizards: Wizard[] = [
  {
    id: 'ottoline', name: 'Ottoline Wick', title: 'the Candle Witch', hp: 24, speed: 10,
    traitName: 'It Spreads',
    text: 'When a foe gains {burn}, a different foe gains 1 {burn}.',
    flavor: 'Her hat has been burning for nineteen years. She says it is nearly finished.',
    trait: { when: { on: 'gain', who: 'foe', status: 'burn' }, effects: [{ do: 'give', status: 'burn', n: 1, to: 'otherFoe' }] },
  },
  {
    id: 'tam', name: 'Old Tam Barrow', title: 'the Gravekeeper', hp: 32, speed: 7,
    traitName: 'Not On My Shift',
    text: 'The first time another ally falls, they get back up with 12 health.',
    flavor: 'Has buried the same man eleven times and is starting to take it personally.',
    trait: { when: { on: 'fall', who: 'otherAlly' }, once: true, effects: [{ do: 'rise', n: 12, to: 'subject' }] },
  },
  {
    id: 'isolde', name: 'Isolde Rime', title: 'the Winter Tutor', hp: 26, speed: 10,
    traitName: 'Class Dismissed',
    text: 'When a foe freezes, hit every foe for 5.',
    flavor: 'Taught the lake to hold still. It has not forgiven her.',
    trait: { when: { on: 'freeze', who: 'foe' }, effects: [{ do: 'hit', n: 5, to: 'foes' }] },
  },
  {
    id: 'loam', name: 'Grandfather Loam', title: 'the Moss Hermit', hp: 34, speed: 6,
    traitName: 'Brambles',
    text: 'When an ally gains {ward}, they also gain 1 {thorns}.',
    flavor: 'Sat down for a moment in the year of the two comets.',
    trait: { when: { on: 'gain', who: 'ally', status: 'ward' }, effects: [{ do: 'give', status: 'thorns', n: 1, to: 'subject' }] },
  },
  {
    id: 'pim', name: 'Pim Quill', title: 'the Overdue Apprentice', hp: 20, speed: 13,
    traitName: 'Taking Notes',
    text: 'When another ally casts, gain 1 {power}.',
    flavor: 'Eleven years late returning one book. The book has started bringing friends.',
    trait: { when: { on: 'cast', who: 'otherAlly' }, effects: [{ do: 'give', status: 'power', n: 1, to: 'self' }] },
  },
  {
    id: 'vesper', name: 'Mother Vesper', title: 'the Moth Bride', hp: 25, speed: 9,
    traitName: 'Drawn to It',
    text: 'When a foe gains {burn} or {frost}, they also gain 1 {hex}.',
    flavor: 'She was left at the altar. The altar was left at the lamp.',
    trait: { when: { on: 'gain', who: 'foe', status: ['burn', 'frost'] }, effects: [{ do: 'give', status: 'hex', n: 1, to: 'subject' }] },
  },
];

const spells: Spell[] = [
  {
    id: 'tallow', name: 'Dripping Tallow', text: 'Hit every foe for 1 and give them 2 {burn}.',
    flavor: 'Smells faintly of other people\'s birthdays.',
    effects: [{ do: 'hit', n: 1, to: 'foes' }, { do: 'give', status: 'burn', n: 2, to: 'foes' }],
  },
  {
    id: 'snuff', name: 'Snuff the Wick', text: 'Hit the foe with the most {burn} for 5, plus 3 for each {burn}. Uses up the {burn}.',
    flavor: 'Two fingers, a little spit, no hard feelings.',
    effects: [{ do: 'hit', n: 5, to: 'mostBurnedFoe', per: { status: 'burn', on: 'target', n: 3, spend: true } }],
  },
  {
    id: 'grievances', name: 'Six Small Grievances', text: 'Hit a random foe for 1, 6 times.',
    flavor: 'None of them matter. All of them count.',
    effects: [{ do: 'hit', n: 1, to: 'randomFoe', times: 6 }],
  },
  {
    id: 'shoulder', name: 'Cold Shoulder', text: 'Hit the foe who acts next for 5 and give them 3 {frost}.',
    flavor: 'Best served across a long dinner table.',
    effects: [{ do: 'give', status: 'frost', n: 3, to: 'quickestFoe' }, { do: 'hit', n: 5, to: 'quickestFoe' }],
  },
  {
    id: 'hedge', name: 'A Polite Hedge', text: 'Give every ally 5 {ward}.',
    flavor: 'It says "excuse me" and then it is simply there.',
    effects: [{ do: 'give', status: 'ward', n: 5, to: 'allies' }],
  },
  {
    id: 'moon', name: 'The Moon, Briefly', text: 'Hit the healthiest foe for 10.',
    flavor: 'It is always put back before anyone checks.',
    effects: [{ do: 'hit', n: 10, to: 'healthiestFoe' }],
  },
  {
    id: 'encore', name: 'Encore', text: 'Hit the weakest foe for 3. Your quickest other ally takes a turn right away.',
    flavor: 'Nobody asked for one. That has never stopped it.',
    effects: [{ do: 'hit', n: 3, to: 'weakestFoe' }, { do: 'act', to: 'quickestOtherAlly' }],
  },
  {
    id: 'broth', name: 'Ghost Broth', text: 'Heal your weakest ally for 9 and give them 2 {power}.',
    flavor: 'The recipe begins "first, ask nicely".',
    effects: [{ do: 'give', status: 'power', n: 2, to: 'weakestAlly' }, { do: 'heal', n: 9, to: 'weakestAlly' }],
  },
];

const artifacts: Artifact[] = [
  {
    id: 'inkwell', name: 'Leaky Inkwell', text: 'When the holder casts, a random foe gains 3 {hex}.',
    flavor: 'Whatever it spells, it spells about you.',
    passive: { when: { on: 'cast', who: 'self' }, effects: [{ do: 'give', status: 'hex', n: 3, to: 'randomFoe' }] },
  },
  {
    id: 'kettle', name: 'Furious Kettle', text: 'When the holder is hurt, a random foe gains 1 {burn}.',
    flavor: 'It was a wedding gift. It did not approve of the wedding.',
    passive: { when: { on: 'hurt', who: 'self' }, effects: [{ do: 'give', status: 'burn', n: 1, to: 'randomFoe' }] },
  },
  {
    id: 'hourglass', name: 'Impatient Hourglass', text: 'At the start, the holder takes a turn right away.',
    flavor: 'The sand taps on the glass when you are late.',
    passive: { when: { on: 'start' }, effects: [{ do: 'act', to: 'self' }] },
  },
  {
    id: 'globe', name: 'Snow Globe of Nowhere', text: 'When any ally casts, a random foe gains 1 {frost}.',
    flavor: 'The tiny village inside has started putting up curtains.',
    passive: { when: { on: 'cast', who: 'ally' }, effects: [{ do: 'give', status: 'frost', n: 1, to: 'randomFoe' }] },
  },
  {
    id: 'bell', name: 'Secondhand Funeral Bell', text: 'When anyone falls, the holder gains 2 {power} and takes a turn right away.',
    flavor: 'One careful owner.',
    passive: { when: { on: 'fall', who: 'anyone' }, effects: [{ do: 'give', status: 'power', n: 2, to: 'self' }, { do: 'act', to: 'self' }] },
  },
  {
    id: 'brooch', name: 'Hedgehog Brooch', text: 'At the start, every ally gains 2 {thorns}.',
    flavor: 'Asleep since autumn. Please do not wear it over anything important.',
    passive: { when: { on: 'start' }, effects: [{ do: 'give', status: 'thorns', n: 2, to: 'allies' }] },
  },
];

const pets: Pet[] = [
  {
    id: 'soot', name: 'Soot', text: 'On every 2nd ally cast, all allies gain 1 {power}.',
    flavor: 'A cat-shaped spill of ink. Nobody spilled it.',
    passive: { when: { on: 'cast', who: 'ally' }, every: 2, effects: [{ do: 'give', status: 'power', n: 1, to: 'allies' }] },
  },
  {
    id: 'parapet', name: 'Parapet', text: 'On every 5th time an ally is hurt, all allies gain 2 {ward}.',
    flavor: 'A snail whose shell is a very small tower. There is a light on upstairs.',
    passive: { when: { on: 'hurt', who: 'ally' }, every: 5, effects: [{ do: 'give', status: 'ward', n: 2, to: 'allies' }] },
  },
];

const index = <T extends { id: string }>(xs: T[]): Record<string, T> => Object.fromEntries(xs.map((x) => [x.id, x]));

export const CONTENT: Content = { wizards: index(wizards), spells: index(spells), artifacts: index(artifacts), pets: index(pets) };
