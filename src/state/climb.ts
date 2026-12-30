import { charmLine, rollBoons, rollSpec, type Boon } from '../content/boons';
import { foeAt, STEP, type Foe } from '../content/foes';
import { RIVALS } from '../content/rivals';
import { RESIDENT_BONUS, roomCost, ROOMS, type Room } from '../content/rooms';
import { NATURES, SCHOOL_IDS, SCHOOLS } from '../content/spells';
import { replay } from '../sim/play';
import { pick, rng, seedFrom } from '../sim/rng';
import { choose } from '../sim/bot';
import { seenBy, type Duel } from '../sim/duel';
import type { Action, Loadout } from '../sim/types';
import { myPet, myWand, newSeed, save, type Climb, type OwnedPet, type OwnedWand } from './save';

/** Every fifth duel of a climb is a boss, with a chest behind them. */
export const BOSS_EVERY = 5;

// ---------------------------------------------------------------- lasting power
export const roomLevel = (id: string): number => {
  const own = save.rooms[id] ?? 0, r = ROOMS.find((x) => x.id === id)!;
  return Math.min(own + (save.residents.includes(r.resident) ? RESIDENT_BONUS : 0), (r.max ?? Infinity) + RESIDENT_BONUS);
};
export const costOf = (r: Room): number => roomCost(r, save.rooms[r.id] ?? 0);
export const maxed = (r: Room): boolean => r.max !== undefined && (save.rooms[r.id] ?? 0) >= r.max;
export function buy(r: Room): boolean {
  const c = costOf(r);
  if (save.ends < c || maxed(r)) return false;
  save.ends -= c;
  save.rooms[r.id] = (save.rooms[r.id] ?? 0) + 1;
  return true;
}

/** Wands and pets level up from wins. Each level takes one more win than the last. */
export function levelFrom(wins: number): { level: number; into: number; need: number } {
  let level = 1, need = 2, into = wins;
  while (into >= need) { into -= need; level++; need++; }
  return { level, into, need };
}
export const xpNeed = (level: number): number => Math.round(30 * Math.pow(1.16, level - 1));
/** Winning higher up is worth more, so later climbs always pay better than early ones. */
export const xpFor = (floor: number, boss: boolean): number => Math.round(14 * Math.pow(1.06, floor - 1) * (boss ? 2 : 1));
export const endsFor = (floor: number, boss: boolean): number => Math.round(7 * Math.pow(1.07, floor - 1) * (boss ? 3 : 1) * (1 + roomLevel('cellar') * 0.1));

export const myMight = (): number => Math.round(100 * Math.pow(1.04, save.level - 1) * Math.pow(1.05, roomLevel('library')) * Math.pow(1.03, levelFrom(save.wands[save.wand]?.wins ?? 0).level - 1));
export const myVigor = (): number => Math.round(100 * Math.pow(1.04, save.level - 1) * Math.pow(1.05, roomLevel('hearth')) * Math.pow(1.03, levelFrom(save.pets[save.pet]?.wins ?? 0).level - 1));
/** One number for how strong you are. Live duels will match on this. */
export const power = (): number => Math.round(Math.sqrt(myMight() * myVigor()));

export function myLoadout(c: Climb | null = save.climb): Loadout {
  const well = roomLevel('well'), w = myWand(), own = save.wands[save.wand]!;
  return {
    nature: NATURES[save.nature]!, wand: { ...w, lines: [...w.lines, ...own.grown.map(charmLine)] }, pet: myPet(), schools: [SCHOOLS[save.schools[0]]!, SCHOOLS[save.schools[1]]!, SCHOOLS[save.schools[2]]!],
    might: Math.round((myMight() * (c?.might ?? 100)) / 100), vigor: Math.round((myVigor() * (c?.vigor ?? 100)) / 100), charms: (c?.charms ?? []).map(charmLine), worn: c?.worn ?? 1000,
    extraHold: well + (c?.hold ?? 0), extraFlow: c?.flow ?? 0, extraFirst: Math.floor(well / 2) + (c?.first ?? 0),
  };
}

// ---------------------------------------------------------------- the climb
/** Climbs begin where opponents are a fair warm-up for how strong you are now. */
export const startFloor = (): number => Math.max(1, 1 + Math.floor(Math.log(power() / 100) / Math.log(STEP)));
export function startClimb(seed = newSeed()): Climb {
  save.climbs++;
  return (save.climb = { seed, start: startFloor(), won: 0, worn: 1000, might: 100, vigor: 100, hold: 0, flow: 0, first: 0, charms: [], stage: 'ready', moves: [], offers: [], drop: null, ends: 0 });
}
export const floorOf = (c: Climb): number => c.start + c.won;
export const isBoss = (c: Climb): boolean => (c.won + 1) % BOSS_EVERY === 0;
const step = (c: Climb, what: string): number => seedFrom(`${c.seed}:${c.won}:${what}`);

export function foeOf(c: Climb): Foe {
  const boss = isBoss(c), r = rng(step(c, 'who'));
  // Named wizards are bosses. Those who have not moved in yet are likelier to turn up.
  const away = RIVALS.filter((x) => !save.residents.includes(x.id)), pool = away.length && pick(r, 4) ? away : RIVALS;
  return foeAt(floorOf(c), step(c, 'foe'), boss, boss ? pool[pick(r, pool.length)]!.id : null);
}
export const duelSeed = (c: Climb): number => step(c, 'duel');
/** The duel as it stands, rebuilt from the moves made so far. */
export const resume = (c: Climb, foe: Foe) => { const sides = [myLoadout(c), foe.loadout] as const; return { sides, ...replay(sides, duelSeed(c), c.moves) }; };
/** What a bot does next. It depends only on the duel so far, so closing the game never changes its mind. */
export const answer = (c: Climb, foe: Foe, sides: readonly [Loadout, Loadout], d: Duel): Action => choose(sides, seenBy(d, d.turn), foe.style, rng(duelSeed(c) ^ Math.imul(c.moves.length + 1, 0x9e3779b1)));

export interface Spoils { ends: number; xp: number; levels: number[]; learned: string[]; wand: { from: number; to: number; grew: string | null }; pet: { from: number; to: number }; movedIn: string | null }

/** What a wand learns depends on what you have been casting with it. */
const LEARNS: Record<string, string> = { candle: 'burn', frost: 'frost', moss: 'ward', ink: 'magic', moth: 'hex', burrow: 'power', grave: 'heal' };
export const GROWS_EVERY = 4;
function feed(moves: readonly Action[], by: readonly number[], own: OwnedWand): void {
  moves.forEach((m, i) => { if (m.do === 'cast' && by[i] === 0) { const s = save.schools[Math.floor(m.slot / 3)]!; own.fed[s] = (own.fed[s] ?? 0) + 1; } });
}
function grow(own: OwnedWand, level: number): string | null {
  if (level % GROWS_EVERY !== 0 || own.grown.length >= 6) return null;
  const top = Object.entries(own.fed).sort((a, b) => b[1] - a[1])[0]?.[0] ?? save.schools[0];
  const c = rollSpec(rng(own.seed ^ (level * 7919)), 30 + own.grown.length * 5, LEARNS[top]!);
  own.grown.push(c);
  // Start counting again, so a change of habits changes what it learns next.
  own.fed = {};
  return charmLine(c).text;
}

/** Settles a finished duel: rewards, growth, and what comes next. */
export function settle(c: Climb, foe: Foe): Spoils | null {
  const { duel, by } = resume(c, foe), won = duel.winner === 0, { hp: hpLeft, max: hpMax } = duel.f[0];
  const own: OwnedWand = save.wands[save.wand]!, pet: OwnedPet = save.pets[save.pet]!, floor = floorOf(c);
  save.duels++; own.duels++;
  feed(c.moves, by, own);
  c.moves = [];
  if (!won) { save.climb = null; return null; }
  save.wins++;
  save.best = Math.max(save.best, floor);
  const ends = endsFor(floor, foe.boss), xp = xpFor(floor, foe.boss), levels: number[] = [], learned: string[] = [];
  save.ends += ends; c.ends += ends; save.xp += xp;
  while (save.xp >= xpNeed(save.level)) {
    save.xp -= xpNeed(save.level); save.level++; levels.push(save.level);
    // The first few levels each teach a new school.
    const next = SCHOOL_IDS.find((s) => !save.known.includes(s));
    if (next) { save.known.push(next); learned.push(next); }
  }
  const w0 = levelFrom(own.wins).level, w1 = levelFrom(++own.wins).level, p0 = levelFrom(pet.wins).level, p1 = levelFrom(++pet.wins).level;
  const grew = w1 > w0 ? grow(own, w1) : null;
  let movedIn: string | null = null;
  if (foe.rival && !save.residents.includes(foe.rival.id)) { save.residents.push(foe.rival.id); movedIn = foe.rival.id; }
  // Some health comes back between duels; the garden helps.
  const left = Math.max(1, Math.round((hpLeft / hpMax) * 1000));
  c.worn = Math.min(1000, Math.round(left + (1000 - left) * (0.4 + 0.04 * roomLevel('garden'))));
  c.won++;
  c.offers = rollBoons(rng(step(c, 'boon')), c.won, c.worn);
  // Bosses guard a chest. Anyone else drops the very wand they fought with, now and then.
  c.drop = !foe.boss && foe.prize && pick(rng(step(c, 'drop')), 100) < 9 + luck() / 2 ? foe.prize : null;
  c.stage = foe.boss || c.drop ? 'chest' : 'boon';
  return { ends, xp, levels, learned, wand: { from: w0, to: w1, grew }, pet: { from: p0, to: p1 }, movedIn };
}

export function takeBoon(c: Climb, b: Boon): void {
  if (b.id === 'charm') c.charms.push(b.charm);
  if (b.id === 'rest') c.worn = Math.min(1000, c.worn + 600);
  if (b.id === 'sharp') c.might = Math.round(c.might * 1.15);
  if (b.id === 'tough') c.vigor = Math.round(c.vigor * 1.15);
  if (b.id === 'both') { c.might = Math.round(c.might * 1.08); c.vigor = Math.round(c.vigor * 1.08); }
  if (b.id === 'deep') { c.hold += 3; c.first += 2; }
  if (b.id === 'spring') c.flow += 1;
  c.offers = [];
  c.stage = 'ready';
}
/** Better odds from the roost, in points out of 100. */
export const luck = (): number => Math.min(20, roomLevel('roost'));
