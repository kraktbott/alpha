import type { Effect, Line, Loadout, Pet, Rarity, Trigger, Wand } from '../sim/types';
import { petFrom, SPECIES, type PetLook } from './pets';
import { NATURES, SCHOOLS } from './spells';

/** The six named wizards. They turn up as rare bosses along a climb, and move into the castle when beaten. */
export interface Rival {
  id: string; name: string; title: string; about: string;
  /** What to expect, in one line. */
  plan: string;
  hello: string; win: string; lose: string;
  /** The castle room they look after once they move in. */
  room: string;
  loadout: Loadout;
}

const say = (text: string, when: Trigger, effects: Effect[], every?: number): Line => ({ text, passive: { when, ...(every ? { every } : {}), effects } });
const wand = (id: string, name: string, story: string, hp: number, magic: [hold: number, flow: number, first: number], stem: string, lines: Line[], rarity: Rarity = 'strange'): Wand => ({ key: id, name, story, rarity, hp, hold: magic[0], flow: magic[1], first: magic[2], stem, lines });
const pet = (species: string, name: string, temper: string, line: Line, look: Partial<PetLook>): Pet & { look: PetLook } => {
  const s = SPECIES[species]!;
  return { key: 'rival-' + name, species, name, temper, rarity: 'plain', act: s.act, trick: s.trick, lines: [line], look: { ...petFrom(7, 'plain', species).look, ...look } };
};
const kit = (nature: string, a: string, b: string, c: string) => ({ nature: NATURES[nature]!, schools: [SCHOOLS[a]!, SCHOOLS[b]!, SCHOOLS[c]!] as const, might: 100, vigor: 100, charms: [] });

export const RIVALS: readonly Rival[] = [
  {
    id: 'tam', name: 'Old Tam Barrow', title: 'the Gravekeeper', about: 'Has buried the same man eleven times and is starting to take it personally.',
    plan: 'Slow and sturdy. Heals, hides behind Ward, and gets back up once.',
    hello: 'Mind the third grave. It minds you.', win: 'Down you go. I will keep the plot warm.', lose: 'Huh. Put me down as "resting".',
    room: 'cellar',
    loadout: {
      ...kit('grave', 'grave', 'moss', 'candle'),
      wand: wand('r-tam', 'The Handle of the Good Shovel', 'The bad shovel is still down there.', 200, [13, 3, 3], 'chair', [say('On every 2nd spell you cast, hit the foe for 4.', { on: 'cast', who: 'me' }, [{ do: 'hit', n: 4 }], 2)], 'plain'),
      pet: pet('parapet', 'Eventually', 'Patient', say('When your guard springs, gain 2 {magic}.', { on: 'guard' }, [{ do: 'magic', n: 2 }]), { coat: 1, marking: 1 }),
    },
  },
  {
    id: 'pim', name: 'Pim Quill', title: 'the Overdue Apprentice', about: 'Eleven years late returning one book. The book has started bringing friends.',
    plan: 'Finds magic where there is none, then spends it all at once.',
    hello: 'Is this going to be on the test? Is this the test?', win: 'I won! I should write that down. I should give back this pen.', lose: 'That is fine. I learn best from disasters.',
    room: 'library',
    loadout: {
      ...kit('ink', 'ink', 'burrow', 'moth'),
      wand: wand('r-pim', 'A Quill From No Known Bird', 'The library would like it back. The bird would like it back more.', 160, [8, 4, 3], 'bone', [say('When you cast, gain 1 {power}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'power', n: 1, to: 'me' }])], 'plain'),
      pet: pet('soot', 'Footnote', 'Nosy', say('Every 2nd time your pet acts, heal 3.', { on: 'cast', who: 'pet' }, [{ do: 'heal', n: 3 }], 2), { coat: 0, marking: 2 }),
    },
  },
  {
    id: 'ottoline', name: 'Ottoline Wick', title: 'the Candle Witch', about: 'Her hat has been burning for nineteen years. She says it is nearly finished.',
    plan: 'Piles up Burn, then snuffs it out in one go.',
    hello: 'Do stand closer. The light is so much better on you.', win: 'There. Out like a you-know-what.', lose: 'How embarrassing. I have gone out.',
    room: 'hearth',
    loadout: {
      ...kit('candle', 'candle', 'ink', 'moth'),
      wand: wand('r-ott', 'Nineteen Years and Counting', 'Trimmed every Sunday. It grows back by Monday.', 174, [10, 4, 1], 'drift', [say('When you cast, the foe gains 1 {burn}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'burn', n: 1, to: 'foe' }])]),
      pet: pet('cinder', 'Hot Gerald', 'Greedy', say('Every 3rd time the foe gains {burn}, gain 3 {ward}.', { on: 'gain', who: 'foe', status: 'burn' }, [{ do: 'give', status: 'ward', n: 3, to: 'me' }], 3), { coat: 0, marking: 0 }),
    },
  },
  {
    id: 'loam', name: 'Grandfather Loam', title: 'the Moss Hermit', about: 'Sat down for a moment in the year of the two comets.',
    plan: 'Covered in Thorns. Every spell that hits him hurts you back.',
    hello: 'Mm? Oh. Go on, then. Hit me. You will see.', win: 'Told you. Nobody ever listens to a hill.', lose: 'Well, well. I may have to stand up.',
    room: 'garden',
    loadout: {
      ...kit('moss', 'moss', 'grave', 'burrow'),
      wand: wand('r-loam', 'The Root of the Matter', 'Still attached to something. Best not to pull.', 210, [13, 3, 3], 'root', [say('Every 2nd time you are hurt, gain 1 {thorns}.', { on: 'hurt', who: 'me' }, [{ do: 'give', status: 'thorns', n: 1, to: 'me' }], 2)]),
      pet: pet('parapet', 'Landlord', 'Cozy', say('When you gain {ward}, heal 1.', { on: 'gain', who: 'me', status: 'ward' }, [{ do: 'heal', n: 1 }]), { coat: 2, marking: 3 }),
    },
  },
  {
    id: 'vesper', name: 'Mother Vesper', title: 'the Moth Bride', about: 'She was left at the altar. The altar was left at the lamp.',
    plan: 'Stacks Hex until even small hits are enormous.',
    hello: 'You left a light on for me. How forward.', win: 'Hush now. Fold your wings.', lose: 'Oh, I do like you. That is unlucky for one of us.',
    room: 'roost',
    loadout: {
      ...kit('moth', 'moth', 'candle', 'frost'),
      wand: wand('r-vesper', 'The Something Borrowed', 'She has not said from whom. They have not said they are missing.', 174, [10, 4, 1], 'glass', [
        say('When you cast, the foe gains 1 {hex}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'hex', n: 1, to: 'foe' }]),
        say('Every 2nd time the foe gains {hex}, the foe gains 1 {burn}.', { on: 'gain', who: 'foe', status: 'hex' }, [{ do: 'give', status: 'burn', n: 1, to: 'foe' }], 2)]),
      pet: pet('soot', 'Mrs. Spill', 'Superstitious', say('When the foe gains {hex}, gain 1 {ward}.', { on: 'gain', who: 'foe', status: 'hex' }, [{ do: 'give', status: 'ward', n: 1, to: 'me' }]), { coat: 2, marking: 1 }),
    },
  },
  {
    id: 'isolde', name: 'Isolde Rime', title: 'the Winter Tutor', about: 'Taught the lake to hold still. It has not forgiven her.',
    plan: 'Freezes you, then punishes you for standing still.',
    hello: 'Late. Sit down. Do not touch the water.', win: 'Dismissed.', lose: 'Adequate. Do not let it go to your head. I live there now.',
    room: 'well',
    loadout: {
      ...kit('frost', 'frost', 'moth', 'grave'),
      wand: wand('r-isolde', 'The Lake\'s Apology', 'Handed over in one piece, with both hands, very slowly.', 174, [11, 4, 2], 'icicle', [
        say('When you cast, the foe gains 1 {frost}.', { on: 'cast', who: 'me' }, [{ do: 'give', status: 'frost', n: 1, to: 'foe' }]),
        say('When the foe gains {frost}, gain 1 {ward}.', { on: 'gain', who: 'foe', status: 'frost' }, [{ do: 'give', status: 'ward', n: 1, to: 'me' }]),
        say('When the foe freezes, the foe gains 3 {hex}.', { on: 'freeze', who: 'foe' }, [{ do: 'give', status: 'hex', n: 3, to: 'foe' }])], 'singular'),
      pet: pet('soot', 'Smudge', 'Cold-pawed', say('Every 2nd time your pet acts, the foe gains 1 {frost}.', { on: 'cast', who: 'pet' }, [{ do: 'give', status: 'frost', n: 1, to: 'foe' }], 2), { coat: 1, marking: 3 }),
    },
  },
];
