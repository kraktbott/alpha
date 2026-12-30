/** The whole vocabulary of a duel. Content is data written in these words; `duel.ts` interprets it. */

export const STATUSES = ['burn', 'frost', 'hex', 'ward', 'power', 'thorns'] as const;
export type Status = (typeof STATUSES)[number];

/** Always from the owner's point of view. `foe` is the rival wizard; `foes` is the wizard and their pet. */
export type Target = 'me' | 'pet' | 'us' | 'foe' | 'foePet' | 'foes' | 'randomFoe' | 'subject';
export type Who = 'me' | 'pet' | 'us' | 'foe' | 'foePet' | 'foes' | 'anyone';

export type Effect =
  /** A hit: raised by Power (your own spells only) and the target's Hex, soaked by Ward, answered by Thorns. */
  | { do: 'hit'; n: number; to: Target; times?: number; per?: { status: Status; on: 'me' | 'target'; n: number; spend?: boolean } }
  | { do: 'give'; status: Status; n: number; to: Target }
  | { do: 'heal'; n: number; to: Target }
  | { do: 'cleanse'; to: Target }
  /** Takes a turn right away. Does nothing during a turn that was itself given. */
  | { do: 'act'; to: 'me' | 'pet'; times?: number }
  /** The spell just cast happens again. */
  | { do: 'repeat' }
  /** The spell before this one in the book happens again. */
  | { do: 'previous' };

export type Trigger =
  | { on: 'start' }
  /** A wizard casts, or a pet acts. */
  | { on: 'cast'; who: Who }
  | { on: 'hurt'; who: Who; by?: 'burn' }
  | { on: 'freeze'; who: Who }
  | { on: 'gain'; who: Who; status: Status | readonly Status[] };

export interface Passive { when: Trigger; every?: number; effects: readonly Effect[] }

/** Rule-breaking magic that no trigger could express. The engine knows each one by name. */
export const BENDS = ['stay', 'slowburn', 'backwards', 'doubled', 'deepcold', 'heldpower'] as const;
export type Bend = (typeof BENDS)[number];

/** One line of magic: a reaction or a bent rule. */
export interface Line { text: string; passive?: Passive; bend?: Bend }

export interface Piece { id: string; name: string; text: string; flavor: string }
export interface Nature extends Piece { line: Line; traitName: string }
export interface Spell extends Piece { effects: readonly Effect[] }

export type Rarity = 'plain' | 'strange' | 'singular';

/** A finished wand, whether generated from a seed or written by hand for a rival. */
export interface Wand {
  key: string;
  name: string;
  story: string;
  rarity: Rarity;
  hp: number;
  speed: number;
  stem: string;
  lines: Line[];
}
export interface Pet {
  key: string;
  species: string;
  name: string;
  temper: string;
  rarity: Rarity;
  hp: number;
  speed: number;
  /** What it does on its turn. */
  act: { text: string; effects: readonly Effect[] };
  lines: Line[];
}

/** Everything one side brings to a duel. */
export interface Loadout { nature: Nature; wand: Wand; pet: Pet; spells: readonly [Spell, Spell, Spell] }

export type Side = 0 | 1;
/** 0 my wizard, 1 my pet, 2 rival wizard, 3 rival pet. */
export type UnitId = 0 | 1 | 2 | 3;

export type Cause =
  | { kind: 'spell'; id: string; unit: UnitId }
  | { kind: 'nature' | 'wand' | 'pet'; side: Side; line: number }
  /** The pet's own action. */
  | { kind: 'act'; unit: UnitId }
  | { kind: 'burn' | 'thorns' | 'dark' };

/** The fight, as a list of facts. The battle view only ever reads this. */
export type Ev =
  | { k: 'turn'; u: UnitId; time: number; given: boolean }
  | { k: 'cast'; u: UnitId; spell: string; slot: number; again: boolean }
  | { k: 'act'; u: UnitId }
  | { k: 'proc'; by: Cause; combo: number }
  | { k: 'hit'; by: Cause; to: UnitId; n: number; soaked: number; hp: number; ward: number }
  | { k: 'give'; by: Cause; to: UnitId; status: Status; n: number; total: number }
  | { k: 'fade'; to: UnitId; status: Status; total: number }
  | { k: 'heal'; by: Cause; to: UnitId; n: number; hp: number }
  | { k: 'freeze'; to: UnitId; total: number }
  | { k: 'skip'; u: UnitId }
  | { k: 'fall'; u: UnitId; by: Cause }
  | { k: 'stay'; u: UnitId; hp: number }
  | { k: 'dark'; n: number }
  | { k: 'end'; winner: Side };

export interface Result { winner: Side; turns: number; log: Ev[]; hp: number[] }
