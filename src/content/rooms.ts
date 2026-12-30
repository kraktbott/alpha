/** Castle rooms. Each one is bought with candle ends, again and again. */
export interface Room { id: string; name: string; about: string; /** What one more level does. */ each: string; base: number; growth: number; max?: number; resident: string }
export const ROOMS: readonly Room[] = [
  { id: 'library', name: 'The Overdue Library', about: 'Every book in it belongs somewhere else.', each: 'Your spells are 5% stronger', base: 24, growth: 1.22, resident: 'pim' },
  { id: 'hearth', name: 'The Grumbling Hearth', about: 'It has opinions about wet boots.', each: 'You have 5% more health', base: 24, growth: 1.22, resident: 'ottoline' },
  { id: 'well', name: 'The Indoor Well', about: 'Nobody dug it. It was simply there one morning, inside.', each: 'You hold 1 more {magic}, and begin with 1 more on every 2nd level', base: 90, growth: 1.9, resident: 'isolde' },
  { id: 'garden', name: 'The Night Garden', about: 'Everything in it opens at dusk and closes if you stare.', each: 'You recover 4% more health between duels', base: 40, growth: 1.35, max: 12, resident: 'loam' },
  { id: 'roost', name: 'The Lamp Roost', about: 'Things come to the light. Not only moths.', each: 'Better odds of strange and singular finds', base: 60, growth: 1.45, max: 15, resident: 'vesper' },
  { id: 'cellar', name: 'The Third Cellar', about: 'There are only two cellars.', each: 'You find 10% more {ends}', base: 40, growth: 1.3, resident: 'tam' },
];
/** A room with its resident at home works as if it were two levels higher. */
export const RESIDENT_BONUS = 2;
export const roomCost = (r: Room, level: number): number => Math.round(r.base * Math.pow(r.growth, level));
