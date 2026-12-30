/** The whole vocabulary of a duel. Content is data written in these words; `duel.ts` interprets it. */

export const STATUSES = ['burn', 'frost', 'hex', 'ward', 'power', 'thorns'] as const;
export type Status = (typeof STATUSES)[number];

/** Who an effect lands on. `subject` is whoever the trigger happened to. */
export type Target =
  | 'self' | 'subject' | 'allies' | 'otherAllies' | 'weakestAlly' | 'quickestOtherAlly'
  | 'foes' | 'weakestFoe' | 'healthiestFoe' | 'quickestFoe' | 'randomFoe' | 'otherFoe' | 'mostBurnedFoe' | 'mostHexedFoe';

export type Effect =
  /** A hit: raised by the caster's Power (spells only) and the target's Hex, soaked by Ward, answered by Thorns. */
  | { do: 'hit'; n: number; to: Target; times?: number; /** extra damage per stack of a status */ per?: { status: Status; on: 'self' | 'target'; n: number; spend?: boolean } }
  | { do: 'give'; status: Status; n: number; to: Target }
  | { do: 'heal'; n: number; to: Target }
  | { do: 'cleanse'; to: Target }
  /** Takes a turn right away. Does nothing during a turn that was itself given. */
  | { do: 'act'; to: Target }
  | { do: 'rise'; n: number; to: 'subject' };

export type Who = 'self' | 'ally' | 'otherAlly' | 'foe' | 'anyone';

export type Trigger =
  | { on: 'start' }
  | { on: 'cast'; who: Who }
  | { on: 'hurt'; who: Who }
  | { on: 'fall'; who: Who }
  | { on: 'freeze'; who: Who }
  | { on: 'wardBreak'; who: Who }
  | { on: 'gain'; who: Who; status: Status | readonly Status[] };

export interface Passive {
  when: Trigger;
  /** Fires on every Nth time. */
  every?: number;
  /** Fires once per fight. */
  once?: boolean;
  effects: readonly Effect[];
}

export interface Piece {
  id: string;
  name: string;
  /** Exact rules text. `{burn}` style words become status chips. */
  text: string;
  /** One strange detail. */
  flavor: string;
}
export interface Wizard extends Piece { title: string; hp: number; speed: number; traitName: string; trait: Passive }
export interface Spell extends Piece { effects: readonly Effect[] }
export interface Artifact extends Piece { passive: Passive }
export interface Pet extends Piece { passive: Passive }

export interface Member { wizard: string; spell: string; artifact: string }
export interface Team { members: Member[]; pet: string }

export interface Content {
  wizards: Record<string, Wizard>;
  spells: Record<string, Spell>;
  artifacts: Record<string, Artifact>;
  pets: Record<string, Pet>;
}

export type Side = 0 | 1;
/** Units are numbered 0-2 (side 0) and 3-5 (side 1). */
export type UnitId = number;

/** What caused something, for the log and the after-fight report. */
export type Cause =
  | { kind: 'spell' | 'trait' | 'artifact'; id: string; unit: UnitId }
  | { kind: 'pet'; id: string; side: Side }
  | { kind: 'burn' | 'thorns' | 'dark' };

/** The fight, as a list of facts. The battle view only ever reads this. */
export type Ev =
  | { k: 'turn'; u: UnitId; time: number; given: boolean }
  | { k: 'cast'; u: UnitId; spell: string }
  | { k: 'proc'; by: Cause; combo: number }
  | { k: 'hit'; by: Cause; to: UnitId; n: number; soaked: number; hp: number; ward: number }
  | { k: 'give'; by: Cause; to: UnitId; status: Status; n: number; total: number }
  | { k: 'fade'; to: UnitId; status: Status; total: number }
  | { k: 'heal'; by: Cause; to: UnitId; n: number; hp: number }
  | { k: 'freeze'; to: UnitId; total: number }
  | { k: 'skip'; u: UnitId }
  | { k: 'fall'; u: UnitId; by: Cause }
  | { k: 'rise'; u: UnitId; hp: number; by: Cause }
  | { k: 'dark'; n: number }
  | { k: 'end'; winner: Side };

export interface Result { winner: Side; turns: number; log: Ev[]; hp: number[] }
