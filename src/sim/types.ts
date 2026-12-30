/** The whole vocabulary of a duel. Content is data written in these words; `duel.ts` interprets it. */

export const STATUSES = ['burn', 'frost', 'hex', 'ward', 'power', 'thorns'] as const;
export type Status = (typeof STATUSES)[number];
/** Always from the owner's point of view. Pets help, but nobody can target them. */
export type Target = 'me' | 'foe';
export type Who = 'me' | 'pet' | 'foe';

export type Effect =
  /** A hit: from your own spell it is raised by Power and the target's Hex; soaked by Ward, answered by Thorns. */
  | { do: 'hit'; n: number; times?: number; per?: { status: Status; on: Target; n: number; spend?: boolean } }
  | { do: 'give'; status: Status; n: number; to: Target }
  | { do: 'heal'; n: number }
  /** Gain magic, up to what you can hold. */
  | { do: 'magic'; n: number }
  /** Take magic from the foe. */
  | { do: 'drain'; n: number }
  /** Costs the caster health. Never the last of it. */
  | { do: 'pay'; n: number }
  | { do: 'cleanse' }
  /** The pet does its usual thing again. */
  | { do: 'act'; times?: number }
  /** The spell just cast happens again. */
  | { do: 'repeat' }
  /** The spell cast before this one, this turn, happens again. */
  | { do: 'previous' }
  /** Rips away a guard before it can spring. */
  | { do: 'unguard' };

export type Trigger =
  | { on: 'start' }
  | { on: 'guard' }
  | { on: 'cast'; who: Who }
  | { on: 'hurt'; who: Target; by?: 'burn' }
  | { on: 'freeze'; who: Target }
  | { on: 'gain'; who: Target; status: Status | readonly Status[] };

export interface Passive { when: Trigger; every?: number; effects: readonly Effect[] }

/** Rule-breaking magic that no trigger could express. The engine knows each one by name. */
export const BENDS = ['stay', 'slowburn', 'doubled', 'deepcold', 'heldpower', 'freeguard', 'overflow'] as const;
export type Bend = (typeof BENDS)[number];
/** One line of magic: a reaction or a bent rule. */
export interface Line { text: string; passive?: Passive; bend?: Bend }

export interface Piece { id: string; name: string; text: string; flavor: string }
export interface Nature extends Piece { line: Line; traitName: string }
export interface Spell extends Piece { school: string; cost: number; effects: readonly Effect[] }
export interface School { id: string; name: string; plan: string; spells: readonly [Spell, Spell, Spell] }

/** Hidden guards, bought at the end of your turn and sprung during theirs. */
export const GUARDS = ['door', 'mirror', 'snare'] as const;
export type GuardId = (typeof GUARDS)[number];

export type Rarity = 'plain' | 'strange' | 'singular';
export interface Wand {
  key: string; name: string; story: string; rarity: Rarity; stem: string;
  hp: number;
  /** The most magic you can hold, how much returns each turn, and how much you begin with. */
  hold: number; flow: number; first: number;
  lines: Line[];
}
export interface Pet {
  key: string; species: string; name: string; temper: string; rarity: Rarity;
  /** What it does by itself at the end of your turn. */
  act: { text: string; effects: readonly Effect[] };
  /** What it does when you ask. Free, but it needs `rest` turns between. */
  trick: { name: string; text: string; effects: readonly Effect[]; rest: number };
  lines: Line[];
}

/** Everything one side brings to a duel. `might` scales what you deal, block and heal; `vigor` scales health. 100 is normal. */
export interface Loadout {
  nature: Nature; wand: Wand; pet: Pet; schools: readonly [School, School, School];
  might: number; vigor: number;
  /** Extra lines picked up along a climb. */
  charms: readonly Line[];
  /** Health to begin with, out of 1000, when a climb has worn you down. */
  worn?: number;
  extraHold?: number; extraFlow?: number; extraFirst?: number;
}

export type Side = 0 | 1;
export type Action = { do: 'cast'; slot: number } | { do: 'trick' } | { do: 'end'; guard?: GuardId };

export type Cause =
  | { kind: 'spell'; id: string; side: Side }
  | { kind: 'nature' | 'wand' | 'pet' | 'charm'; side: Side; line: number }
  | { kind: 'act' | 'trick'; side: Side }
  | { kind: 'burn' | 'thorns' | 'dark' };

/** What happened, as a list of facts. The battle view only ever reads this. */
export type Ev =
  | { k: 'turn'; s: Side; n: number; magic: number }
  | { k: 'cast'; s: Side; spell: string; slot: number; again: boolean; magic: number }
  | { k: 'act' | 'trick'; s: Side }
  | { k: 'proc'; by: Cause; combo: number }
  | { k: 'hit'; by: Cause; to: Side; n: number; soaked: number; hp: number; ward: number; halved: boolean }
  | { k: 'give'; by: Cause; to: Side; status: Status; n: number; total: number }
  | { k: 'fade'; to: Side; status: Status; total: number }
  | { k: 'pay'; s: Side; n: number; hp: number }
  | { k: 'heal'; by: Cause; to: Side; n: number; hp: number }
  | { k: 'magic'; by: Cause | null; to: Side; n: number; magic: number }
  | { k: 'freeze'; to: Side; total: number }
  | { k: 'thaw'; s: Side }
  | { k: 'guard'; s: Side; magic: number }
  | { k: 'spring'; s: Side; guard: GuardId; spell: string }
  | { k: 'unguard'; s: Side; guard: GuardId | null }
  | { k: 'fall'; s: Side; by: Cause }
  | { k: 'stay'; s: Side; hp: number }
  | { k: 'dark'; n: number }
  | { k: 'end'; winner: Side };
