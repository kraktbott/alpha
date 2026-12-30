import { choose, type Style } from './bot';
import { act, begin, seenBy, type Duel } from './duel';
import { rng } from './rng';
import type { Action, Ev, Loadout, Side } from './types';

/** Plays a whole duel with a bot on each side. Used by the balance tools and tests. */
export function autoplay(sides: readonly [Loadout, Loadout], seed: number, styles: readonly [Style, Style]): { duel: Duel; log: Ev[]; moves: Action[] } {
  const { duel, log } = begin(sides, seed), r = rng(seed ^ 0x9e3779b9), moves: Action[] = [];
  while (duel.winner === null) {
    const s: Side = duel.turn, a = choose(sides, seenBy(duel, s), styles[s], r);
    moves.push(a);
    log.push(...act(sides, duel, a));
    if (moves.length > 2000) throw new Error('A duel would not end');
  }
  return { duel, log, moves };
}
/** Rebuilds a duel from its seed and moves: where it stands, everything that happened, and who made each move. This is how an interrupted duel resumes, and how a live one will be checked. */
export function replay(sides: readonly [Loadout, Loadout], seed: number, moves: readonly Action[]): { duel: Duel; log: Ev[]; by: Side[] } {
  const { duel, log } = begin(sides, seed), by: Side[] = [];
  for (const m of moves) { by.push(duel.turn); log.push(...act(sides, duel, m)); }
  return { duel, log, by };
}
