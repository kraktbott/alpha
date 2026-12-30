import { randomLook, safeLook, type Look } from '../art/you';
import { petFrom, SPECIES } from '../content/pets';
import { FIRST_SPELLS, RIVALS } from '../content/rivals';
import { FIRST_NATURES, NATURES, SPELLS } from '../content/spells';
import { rollRarity, wandFrom } from '../content/wands';
import { rng } from '../sim/rng';
import type { Loadout, Rarity } from '../sim/types';

export interface OwnedWand { seed: number; rarity: Rarity; duels: number; wins: number }
export interface OwnedPet { seed: number; rarity: Rarity; species: string; name?: string }
export interface Save {
  v: 1;
  made: boolean;
  name: string;
  look: Look;
  nature: string;
  wands: OwnedWand[];
  wand: number;
  pets: OwnedPet[];
  pet: number;
  spells: string[];
  book: [string, string, string];
  beaten: string[];
  duels: number;
  /** Wands found since the last singular one. */
  dry: number;
  /** A beaten rival whose gift has not been opened yet, or ''. */
  owed: string;
  settings: { sound: boolean; music: boolean; calm: boolean; fast: boolean };
}

const KEY = 'castle.save';
const RARITIES: readonly Rarity[] = ['plain', 'strange', 'singular'];

export const newSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;

const FIRST = ['Odd', 'Wren', 'Tansy', 'Bracken', 'Hob', 'Marl', 'Quill', 'Sorrel', 'Fennick', 'Dusk', 'Pepper', 'Ansel', 'Merrow', 'Tib', 'Orrin', 'Hazel', 'Crumb', 'Ivo'];
const LAST = ['Underhat', 'Candlewright', 'Nettlebed', 'of the Back Stairs', 'Mothersole', 'Halfmoon', 'Thistlecrook', 'Gloam', 'Pocketwell', 'Oddfellow', 'Lanternjaw', 'Fogg', 'Wickerby', 'Dreadful', 'Teasdale', 'Hush'];
export const randomName = (): string => { const r = rng(newSeed()); return `${FIRST[r() % FIRST.length]} ${LAST[r() % LAST.length]}`; };

export function fresh(): Save {
  const r = rng(newSeed());
  return {
    v: 1, made: false, name: randomName(), look: randomLook(r), nature: FIRST_NATURES[r() % FIRST_NATURES.length]!, wands: [], wand: 0, pets: [], pet: 0,
    spells: [...FIRST_SPELLS], book: ['tallow', 'moon', 'hedge'], beaten: [], duels: 0, dry: 0, owed: '',
    settings: { sound: true, music: true, calm: false, fast: false },
  };
}

/** Rebuild a save from anything: old versions, damaged data, or nothing at all. Never throws. */
export function repair(x: unknown): Save {
  const f = fresh();
  if (!x || typeof x !== 'object') return f;
  const o = x as Record<string, unknown>;
  const int = (v: unknown, lo = 0, hi = 0xffffffff) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : null);
  const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((i): i is Record<string, unknown> => !!i && typeof i === 'object') : []);
  const rarity = (v: unknown): Rarity => (RARITIES.includes(v as Rarity) ? (v as Rarity) : 'plain');
  const strings = (v: unknown, known: object) => [...new Set(Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && Object.hasOwn(known, s)) : [])];

  const wands = list(o.wands).filter((w) => int(w.seed) !== null).map((w): OwnedWand => ({ seed: int(w.seed)!, rarity: rarity(w.rarity), duels: int(w.duels) ?? 0, wins: int(w.wins) ?? 0 }));
  const pets = list(o.pets).filter((p) => int(p.seed) !== null && Object.hasOwn(SPECIES, String(p.species))).map((p): OwnedPet => ({ seed: int(p.seed)!, rarity: rarity(p.rarity), species: String(p.species), ...(typeof p.name === 'string' && p.name ? { name: p.name.slice(0, 24) } : {}) }));
  const beaten = strings(o.beaten, Object.fromEntries(RIVALS.map((r) => [r.id, 1])));
  const spells = [...new Set([...FIRST_SPELLS, ...strings(o.spells, SPELLS), ...RIVALS.filter((r) => beaten.includes(r.id)).map((r) => r.teaches)])];
  const book = strings(o.book, SPELLS).filter((s) => spells.includes(s));
  const s = (o.settings ?? {}) as Record<string, unknown>;
  const flag = (k: keyof Save['settings']) => (typeof s[k] === 'boolean' ? (s[k] as boolean) : f.settings[k]);
  return {
    v: 1,
    // Without a wand and a pet nobody can duel, so send them back through the opening.
    made: o.made === true && wands.length > 0 && pets.length > 0,
    name: typeof o.name === 'string' && o.name.trim() ? o.name.slice(0, 24) : f.name,
    look: o.look && typeof o.look === 'object' ? safeLook(o.look as Partial<Look>) : f.look,
    nature: typeof o.nature === 'string' && Object.hasOwn(NATURES, o.nature) ? o.nature : f.nature,
    wands, wand: int(o.wand, 0, wands.length - 1) ?? 0, pets, pet: int(o.pet, 0, pets.length - 1) ?? 0,
    spells, book: book.length === 3 ? (book as [string, string, string]) : f.book, beaten, duels: int(o.duels) ?? 0, dry: int(o.dry) ?? 0, owed: typeof o.owed === 'string' && beaten.includes(o.owed) ? o.owed : '',
    settings: { sound: flag('sound'), music: flag('music'), calm: flag('calm'), fast: flag('fast') },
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

export const petOf = (p: OwnedPet) => { const x = petFrom(p.seed, p.rarity, p.species); return p.name ? { ...x, name: p.name } : x; };
export const myWand = () => { const w = save.wands[save.wand]!; return wandFrom(w.seed, w.rarity); };
export const myPet = () => petOf(save.pets[save.pet]!);
export function myLoadout(): Loadout {
  return { nature: NATURES[save.nature]!, wand: myWand(), pet: myPet(), spells: [SPELLS[save.book[0]]!, SPELLS[save.book[1]]!, SPELLS[save.book[2]]!] };
}

export function rollWand(): OwnedWand {
  const seed = newSeed(), rarity = rollRarity(rng(seed ^ 0x5bd1e995), save.dry);
  return { seed, rarity, duels: 0, wins: 0 };
}
export function rollPet(): OwnedPet {
  const r = rng(newSeed()), n = r() % 100, have = new Set(save.pets.map((p) => p.species));
  const fresh_ = Object.keys(SPECIES).filter((s) => !have.has(s)), pool = fresh_.length ? fresh_ : Object.keys(SPECIES);
  return { seed: r(), rarity: n < 6 ? 'singular' : n < 26 ? 'strange' : 'plain', species: pool[r() % pool.length]! };
}
