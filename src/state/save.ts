import { randomLook, safeLook, type Look } from '../art/you';
import type { Boon, CharmSpec } from '../content/boons';
import { nameFrom } from '../content/names';
import { petFrom, SPECIES } from '../content/pets';
import { RIVALS } from '../content/rivals';
import { ROOMS } from '../content/rooms';
import { FIRST_SCHOOLS, NATURES, SCHOOL_IDS } from '../content/spells';
import { rollRarity, wandFrom } from '../content/wands';
import { WHENS, THENS } from '../content/magic';
import { pick, rng } from '../sim/rng';
import type { Action, Rarity } from '../sim/types';

/** `grown` holds what a wand has learned from the way you duel; `fed` counts the spells of each school it has cast. */
export interface OwnedWand { seed: number; rarity: Rarity; duels: number; wins: number; grown: CharmSpec[]; fed: Record<string, number> }
export interface OwnedPet { seed: number; rarity: Rarity; species: string; name?: string; wins: number }
/** A climb in progress. Everything needed to pick it up exactly where it was left, even mid-duel. */
export interface Climb {
  seed: number; start: number; won: number; worn: number;
  might: number; vigor: number; hold: number; flow: number; first: number;
  charms: CharmSpec[];
  stage: 'ready' | 'duel' | 'boon' | 'chest';
  moves: Action[];
  offers: Boon[];
  /** A wand the last opponent left behind. */
  drop: { seed: number; rarity: Rarity } | null;
  /** Candle ends found so far, already paid out. Kept for the summary. */
  ends: number;
}
export interface Save {
  v: 2;
  made: boolean;
  name: string; look: Look; nature: string;
  wands: OwnedWand[]; wand: number;
  pets: OwnedPet[]; pet: number;
  /** Schools known, and the three taken into a duel. */
  known: string[]; schools: [string, string, string];
  level: number; xp: number;
  ends: number; rooms: Record<string, number>;
  /** Named wizards who have moved in. */
  residents: string[];
  duels: number; wins: number; climbs: number; best: number;
  /** Wands found since the last singular one. */
  dry: number;
  climb: Climb | null;
  settings: { sound: boolean; music: boolean; calm: boolean; fast: boolean; quick: boolean };
}

const KEY = 'castle.save';
const RARITIES: readonly Rarity[] = ['plain', 'strange', 'singular'];

export const newSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;
export const randomName = (): string => nameFrom(rng(newSeed())).slice(0, 24);
export const newWand = (seed: number, rarity: Rarity): OwnedWand => ({ seed, rarity, duels: 0, wins: 0, grown: [], fed: {} });

export function fresh(): Save {
  const r = rng(newSeed()), natures = Object.keys(FIRST_SCHOOLS), nature = natures[pick(r, natures.length)]!;
  return {
    v: 2, made: false, name: randomName(), look: randomLook(r), nature, wands: [], wand: 0, pets: [], pet: 0,
    known: [...FIRST_SCHOOLS[nature]!], schools: [...FIRST_SCHOOLS[nature]!], level: 1, xp: 0, ends: 0, rooms: {}, residents: [], duels: 0, wins: 0, climbs: 0, best: 0, dry: 0, climb: null,
    settings: { sound: true, music: true, calm: false, fast: false, quick: false },
  };
}

type Raw = Record<string, unknown>;
const int = (v: unknown, lo = 0, hi = Number.MAX_SAFE_INTEGER) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((i): i is Raw => !!i && typeof i === 'object') : []);
const strings = (v: unknown, known: readonly string[]) => [...new Set(Array.isArray(v) ? v.filter((s): s is string => known.includes(s as string)) : [])];
const spec = (x: unknown): CharmSpec[] => list(x).filter((c) => WHENS.some((w) => w.id === c.when) && THENS.some((t) => t.id === c.then) && int(c.budget, 1, 200) !== null).map((c) => ({ when: String(c.when), then: String(c.then), budget: c.budget as number }));
const counts = (x: unknown, known: readonly string[], cap = 1e9): Record<string, number> => Object.fromEntries(Object.entries((x && typeof x === 'object' ? x : {}) as Raw).filter(([k, v]) => known.includes(k) && int(v, 0, cap) !== null)) as Record<string, number>;

function climbFrom(x: unknown): Climb | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Raw, n = (k: string, lo: number) => int(o[k], lo);
  if ([n('seed', 0), n('start', 1), n('won', 0), n('worn', 1), n('might', 1), n('vigor', 1)].includes(null) || !['ready', 'duel', 'boon', 'chest'].includes(String(o.stage))) return null;
  const moves = list(o.moves).filter((m) => ['cast', 'trick', 'end'].includes(String(m.do))) as unknown as Action[];
  const offers = list(o.offers).filter((b) => (b.id === 'charm' ? spec([b.charm]).length === 1 && int(b.name) !== null : ['rest', 'sharp', 'tough', 'both', 'deep', 'spring'].includes(String(b.id)))) as unknown as Boon[];
  const d = o.drop as Raw | null | undefined;
  if (o.stage === 'boon' && offers.length === 0) return null;
  return { seed: n('seed', 0)!, start: n('start', 1)!, won: n('won', 0)!, worn: Math.min(1000, n('worn', 1)!), might: n('might', 1)!, vigor: n('vigor', 1)!, hold: n('hold', 0) ?? 0, flow: n('flow', 0) ?? 0, first: n('first', 0) ?? 0, charms: spec(o.charms), stage: o.stage as Climb['stage'], moves, offers, drop: d && int(d.seed, 0) !== null && RARITIES.includes(d.rarity as Rarity) ? { seed: d.seed as number, rarity: d.rarity as Rarity } : null, ends: n('ends', 0) ?? 0 };
}

/** Rebuild a save from anything: old versions, damaged data, or nothing at all. Never throws. */
export function repair(x: unknown): Save {
  const f = fresh();
  if (!x || typeof x !== 'object') return f;
  const o = x as Raw;
  const rarity = (v: unknown): Rarity => (RARITIES.includes(v as Rarity) ? (v as Rarity) : 'plain');
  const wands = list(o.wands).filter((w) => int(w.seed) !== null).map((w): OwnedWand => ({ seed: int(w.seed)! >>> 0, rarity: rarity(w.rarity), duels: int(w.duels) ?? 0, wins: int(w.wins) ?? 0, grown: spec(w.grown), fed: counts(w.fed, SCHOOL_IDS) }));
  const pets = list(o.pets).filter((p) => int(p.seed) !== null && Object.hasOwn(SPECIES, String(p.species))).map((p): OwnedPet => ({ seed: int(p.seed)! >>> 0, rarity: rarity(p.rarity), species: String(p.species), wins: int(p.wins) ?? 0, ...(typeof p.name === 'string' && p.name ? { name: p.name.slice(0, 24) } : {}) }));
  const nature = typeof o.nature === 'string' && Object.hasOwn(NATURES, o.nature) ? o.nature : f.nature;
  const first = FIRST_SCHOOLS[nature]!, had = strings(o.known, SCHOOL_IDS), known = had.length >= 3 ? had : [...first];
  const schools = strings(o.schools, known);
  const s = (o.settings ?? {}) as Raw;
  const flag = (k: keyof Save['settings']) => (typeof s[k] === 'boolean' ? (s[k] as boolean) : f.settings[k]);
  // Without a wand and a pet nobody can duel, so send them back through the opening.
  const made = o.made === true && wands.length > 0 && pets.length > 0;
  return {
    v: 2, made,
    name: typeof o.name === 'string' && o.name.trim() ? o.name.slice(0, 24) : f.name,
    look: o.look && typeof o.look === 'object' ? safeLook(o.look as Partial<Look>) : f.look,
    nature, wands, wand: int(o.wand, 0, wands.length - 1) ?? 0, pets, pet: int(o.pet, 0, pets.length - 1) ?? 0,
    known, schools: (schools.length === 3 ? schools : known.slice(0, 3)) as [string, string, string],
    level: int(o.level, 1) ?? 1, xp: int(o.xp) ?? 0, ends: int(o.ends) ?? 0, rooms: counts(o.rooms, ROOMS.map((r) => r.id)),
    // Version 1 called them `beaten`.
    residents: strings(o.residents ?? o.beaten, RIVALS.map((r) => r.id)),
    duels: int(o.duels) ?? 0, wins: int(o.wins) ?? 0, climbs: int(o.climbs) ?? 0, best: int(o.best) ?? 0, dry: int(o.dry) ?? 0,
    climb: made ? climbFrom(o.climb) : null,
    settings: { sound: flag('sound'), music: flag('music'), calm: flag('calm'), fast: flag('fast'), quick: flag('quick') },
  };
}

export let save: Save = fresh();
let blocked = false;
export const storageBlocked = (): boolean => blocked;

export function load(): Save {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { blocked = true; }
  let data: unknown = null;
  if (raw) try { data = JSON.parse(raw); } catch {
    // Keep a damaged save aside instead of overwriting it.
    try { localStorage.setItem(KEY + '.damaged', raw); } catch { /* nothing more to do */ }
  }
  save = repair(data);
  return save;
}
export function store(): void {
  try { localStorage.setItem(KEY, JSON.stringify(save)); blocked = false; } catch { blocked = true; }
}
export function wipe(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage is blocked; the fresh save below still works */ }
  save = fresh();
}
/** For tools that play without a browser. */
export function use(s: Save): void { save = s; }

export const petOf = (p: OwnedPet) => { const x = petFrom(p.seed, p.rarity, p.species); return p.name ? { ...x, name: p.name } : x; };
export const wandOf = (w: OwnedWand) => wandFrom(w.seed, w.rarity);
export const myWand = () => wandOf(save.wands[save.wand]!);
export const myPet = () => petOf(save.pets[save.pet]!);

export function rollWand(luck = 0): OwnedWand {
  const seed = newSeed();
  return newWand(seed, rollRarity(rng(seed ^ 0x5bd1e995), save.dry, luck));
}
export function rollPet(luck = 0): OwnedPet {
  const r = rng(newSeed()), n = r() % 100 - luck, have = new Set(save.pets.map((p) => p.species));
  const unseen = Object.keys(SPECIES).filter((s) => !have.has(s)), pool = unseen.length ? unseen : Object.keys(SPECIES);
  return { seed: r(), rarity: n < 6 ? 'singular' : n < 26 ? 'strange' : 'plain', species: pool[r() % pool.length]!, wins: 0 };
}
