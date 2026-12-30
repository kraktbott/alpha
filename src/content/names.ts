import type { Rng } from '../sim/rng';

/** Names and small talk for wizards nobody has met before. */
const FIRST = ['Odd', 'Wren', 'Tansy', 'Bracken', 'Hob', 'Marl', 'Quill', 'Sorrel', 'Fennick', 'Dusk', 'Pepper', 'Ansel', 'Merrow', 'Tib', 'Orrin', 'Hazel', 'Crumb', 'Ivo', 'Nettie', 'Barnaby', 'Sexton', 'Clove', 'Mabel', 'Grist', 'Ottmar', 'Pansy', 'Wick', 'Thessaly', 'Bodkin', 'Lark', 'Gudrun', 'Moss', 'Ebb', 'Cuthbert', 'Saffron', 'Drizzle'];
const LAST = ['Underhat', 'Candlewright', 'Nettlebed', 'of the Back Stairs', 'Mothersole', 'Halfmoon', 'Thistlecrook', 'Gloam', 'Pocketwell', 'Oddfellow', 'Lanternjaw', 'Fogg', 'Wickerby', 'Dreadful', 'Teasdale', 'Hush', 'Cobbleby', 'of No Fixed Tower', 'Rainwater', 'Grimshaw', 'Puddleby', 'Saltmarsh', 'Bellweather', 'the Damp', 'Mildew', 'Fishwife', 'Pennyroyal', 'Umber', 'Snodgrass', 'Tatterby'];
const BEEN = [
  'Once lost an argument to a coat stand', 'Has been late to three different funerals, all of them private', 'Pays rent to a badger', 'Is wanted in two villages, politely', 'Has never been seen eating soup',
  'Keeps a second shadow for best', 'Learned magic from the back of a jar', 'Was told there would be cake', 'Cannot be photographed, but can be sketched', 'Owes the moon a favor', 'Is not allowed near the bell any more',
  'Collects other people\'s doorknobs', 'Married a lighthouse, briefly', 'Has a map of somewhere that has not happened yet', 'Whistles in a key that upsets geese', 'Only came in to ask for directions', 'Is somebody\'s least favorite uncle, professionally', 'Has been struck by lightning and found it rude',
];
const HELLO = ['I was told you would be taller.', 'Is this going to take long? I left something on the stove.', 'Oh good, a volunteer.', 'I have practiced this on a scarecrow.', 'Do not worry. It only stings until it stops.', 'You look tired. Let me help with that.', 'My mother says I have to be home by dark.', 'I brought my own chair, for afterward.', 'We could just talk. No? Lovely.', 'Everybody says that hat is brave.', 'I have beaten better. I have also beaten carpets.', 'Shall we pretend we have not met?'];
const WIN = ['There, there. Lie down properly.', 'I should have charged for that.', 'You were very nearly very good.', 'Same time tomorrow?', 'I will tell people it was close.', 'Mind the step on your way down. You are on your way down.', 'Goodness. Are you always that flammable?', 'I will water your plants.'];
const LOSE = ['Ow. Yes. All right.', 'I would like to speak to whoever wrote that spell.', 'Best of three hundred?', 'My good teeth!', 'Tell the badger I tried.', 'I meant to do that. Most of that.', 'Well, now I have to walk home.', 'You will be hearing from my scarecrow.', 'Fine. Keep the hill.', 'I think I will have that cake now.'];
const any = <T>(r: Rng, xs: readonly T[]): T => xs[r() % xs.length]!;
export const nameFrom = (r: Rng): string => `${any(r, FIRST)} ${any(r, LAST)}`;
export const chatFrom = (r: Rng) => ({ about: `${any(r, BEEN)}.`, hello: any(r, HELLO), win: any(r, WIN), lose: any(r, LOSE) });
