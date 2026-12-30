import type { Effect, Line, Loadout, Pet, Rarity, Trigger, Wand } from '../sim/types';
import { petFrom, SPECIES, type PetLook } from './pets';
import { NATURES, SPELLS } from './spells';

export interface Rival {
  id: string; name: string; title: string; about: string;
  /** What to expect, in one line. */
  plan: string;
  hello: string; win: string; lose: string;
  /** The spell they teach you when they move in. */
  teaches: string;
  gift: 'wand' | 'pet';
  loadout: Loadout;
}

const say = (text: string, when: Trigger, effects: Effect[], every?: number): Line => ({ text, passive: { when, ...(every ? { every } : {}), effects } });
const wand = (id: string, name: string, story: string, hp: number, speed: number, stem: string, lines: Line[], rarity: Rarity = 'strange'): Wand => ({ key: id, name, story, rarity, hp, speed, stem, lines });
const pet = (species: string, name: string, temper: string, line: Line, look: Partial<PetLook>): Pet & { look: PetLook } => {
  const s = SPECIES[species]!;
  return { key: 'rival-' + name, species, name, temper, rarity: 'plain', hp: s.hp, speed: s.speed, act: s.act, lines: [line], look: { ...petFrom(7, 'plain', species).look, ...look } };
};
const book = (a: string, b: string, c: string) => [SPELLS[a]!, SPELLS[b]!, SPELLS[c]!] as const;

/** In ladder order. No hidden bonuses: rivals follow exactly the rules the player does. */
export const RIVALS: readonly Rival[] = [
  {
    id: 'tam', name: 'Old Tam Barrow', title: 'the Gravekeeper', about: 'Has buried the same man eleven times and is starting to take it personally.',
    plan: 'Slow and sturdy. Hides behind Ward, and gets back up once.',
    hello: 'Mind the third grave. It minds you.', win: 'Down you go. I will keep the plot warm.', lose: 'Huh. Put me down as "resting".',
    teaches: 'gate', gift: 'pet',
    loadout: {
      nature: NATURES.grave!, spells: book('hedge', 'gate', 'moon'),
      wand: wand('r-tam', 'The Handle of the Good Shovel', 'The bad shovel is still down there.', 50, 8, 'chair', [say('On every 2nd spell you cast, hit the foe for 4.', { on: 'cast', who: 'me' }, [{ do: 'hit', n: 4, to: 'foe' }], 2)], 'plain'),
      pet: pet('parapet', 'Eventually', 'Patient', say('When your pet is hurt, gain 2 {ward}.', { on: 'hurt', who: 'pet' }, [{ do: 'give', status: 'ward', n: 2, to: 'me' }]), { coat: 1, marking: 1 }),
    },
  },
  {
    id: 'pim', name: 'Pim Quill', title: 'the Overdue Apprentice', about: 'Eleven years late returning one book. The book has started bringing friends.',
    plan: 'Very quick. Saves up Power, then spends it all on many small hits.',
    hello: 'Is this going to be on the test? Is this the test?', win: 'I won! I should write that down. I should give back this pen.', lose: 'That is fine. I learn best from disasters.',
    teaches: 'encore', gift: 'wand',
    loadout: {
      nature: NATURES.burrow!, spells: book('broth', 'grievances', 'encore'),
      wand: wand('r-pim', 'A Quill From No Known Bird', 'The library would like it back. The bird would like it back more.', 84, 12, 'bone', [say('When you cast, gain 1 {power}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'power', n: 1, to: 'me' }])], 'plain'),
      pet: pet('soot', 'Footnote', 'Nosy', say('Every 2nd time your pet acts, heal 3.', { on: 'cast', who: 'pet' }, [{ do: 'heal', n: 3, to: 'me' }], 2), { coat: 0, marking: 2 }),
    },
  },
  {
    id: 'ottoline', name: 'Ottoline Wick', title: 'the Candle Witch', about: 'Her hat has been burning for nineteen years. She says it is nearly finished.',
    plan: 'Piles up Burn, then snuffs it all out at once.',
    hello: 'Do stand closer. The light is so much better on you.', win: 'There. Out like a you-know-what.', lose: 'How embarrassing. I have gone out.',
    teaches: 'snuff', gift: 'pet',
    loadout: {
      nature: NATURES.candle!, spells: book('tallow', 'encore', 'snuff'),
      wand: wand('r-ott', 'Nineteen Years and Counting', 'Trimmed every Sunday. It grows back by Monday.', 108, 10, 'drift', [say('When you cast, the foe gains 1 {burn}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'burn', n: 1, to: 'foe' }])]),
      pet: pet('cinder', 'Hot Gerald', 'Greedy', say('Every 3rd time the foe gains {burn}, gain 3 {ward}.', { on: 'gain', who: 'foe', status: 'burn' }, [{ do: 'give', status: 'ward', n: 3, to: 'me' }], 3), { coat: 0, marking: 0 }),
    },
  },
  {
    id: 'loam', name: 'Grandfather Loam', title: 'the Moss Hermit', about: 'Sat down for a moment in the year of the two comets.',
    plan: 'Covered in Thorns. Every hit you land hurts you back.',
    hello: 'Mm? Oh. Go on, then. Hit me. You will see.', win: 'Told you. Nobody ever listens to a hill.', lose: 'Well, well. I may have to stand up.',
    teaches: 'briar', gift: 'wand',
    loadout: {
      nature: NATURES.moss!, spells: book('briar', 'hedge', 'gate'),
      wand: wand('r-loam', 'The Root of the Matter', 'Still attached to something. Best not to pull.', 112, 8, 'root', [say('Every 2nd time you are hurt, gain 1 {thorns}.', { on: 'hurt', who: 'me' }, [{ do: 'give', status: 'thorns', n: 1, to: 'me' }], 2)]),
      pet: pet('parapet', 'Landlord', 'Cozy', say('When you gain {ward}, heal 1.', { on: 'gain', who: 'me', status: 'ward' }, [{ do: 'heal', n: 1, to: 'me' }]), { coat: 2, marking: 3 }),
    },
  },
  {
    id: 'vesper', name: 'Mother Vesper', title: 'the Moth Bride', about: 'She was left at the altar. The altar was left at the lamp.',
    plan: 'Stacks Hex until even small hits are enormous.',
    hello: 'You left a light on for me. How forward.', win: 'Hush now. Fold your wings.', lose: 'Oh, I do like you. That is unlucky for one of us.',
    teaches: 'stare', gift: 'pet',
    loadout: {
      nature: NATURES.moth!, spells: book('stare', 'tallow', 'grievances'),
      wand: wand('r-vesper', 'The Something Borrowed', 'She has not said from whom. They have not said they are missing.', 110, 10, 'glass', [
        say('When you cast, the foe gains 1 {hex}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'hex', n: 1, to: 'foe' }]),
        say('Every 2nd time the foe gains {hex}, the foe gains 1 {burn}.', { on: 'gain', who: 'foe', status: 'hex' }, [{ do: 'give', status: 'burn', n: 1, to: 'foe' }], 2)]),
      pet: pet('soot', 'Mrs. Spill', 'Superstitious', say('When the foe gains {hex}, gain 1 {ward}.', { on: 'gain', who: 'foe', status: 'hex' }, [{ do: 'give', status: 'ward', n: 1, to: 'me' }]), { coat: 2, marking: 1 }),
    },
  },
  {
    id: 'isolde', name: 'Isolde Rime', title: 'the Winter Tutor', about: 'Taught the lake to hold still. It has not forgiven her.',
    plan: 'Freezes you, and takes an extra turn whenever she does.',
    hello: 'Late. Sit down. Do not touch the water.', win: 'Dismissed.', lose: 'Adequate. Do not let it go to your head. I live there now.',
    teaches: 'whistle', gift: 'wand',
    loadout: {
      nature: NATURES.frost!, spells: book('shoulder', 'encore', 'moon'),
      wand: wand('r-isolde', 'The Lake\'s Apology', 'Handed over in one piece, with both hands, very slowly.', 108, 10, 'icicle', [
        say('When you cast, the foe gains 1 {frost}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'frost', n: 1, to: 'foe' }]),
        say('When the foe gains {frost}, gain 1 {ward}.', { on: 'gain', who: 'foe', status: 'frost' }, [{ do: 'give', status: 'ward', n: 1, to: 'me' }]),
        say('When the foe freezes, the foe gains 3 {hex}.', { on: 'freeze', who: 'foe' }, [{ do: 'give', status: 'hex', n: 3, to: 'foe' }])], 'singular'),
      pet: pet('soot', 'Smudge', 'Cold-pawed', say('Every 2nd time your pet acts, the foe gains 1 {frost}.', { on: 'cast', who: 'pet' }, [{ do: 'give', status: 'frost', n: 1, to: 'foe' }], 2), { coat: 1, marking: 3 }),
    },
  },
];

/** The book each nature starts with: shows the nature working, and leaves the best order to be discovered. */
export const FIRST_BOOKS: Record<string, readonly [string, string, string]> = {
  candle: ['tallow', 'moon', 'grievances'], frost: ['shoulder', 'moon', 'grievances'], moss: ['hedge', 'moon', 'grievances'],
  ink: ['moon', 'tallow', 'grievances'], moth: ['tallow', 'grievances', 'moon'], burrow: ['moon', 'grievances', 'hedge'],
};
export const FIRST_SPELLS = ['tallow', 'shoulder', 'moon', 'hedge', 'broth', 'grievances'] as const;
