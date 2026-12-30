import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fresh, load, newWand, repair, save, store, wipe, type Save } from '../src/state/save';

const box = new Map<string, string>();
beforeEach(() => {
  box.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });
});
const played = (): Save => ({
  ...fresh(), made: true, name: 'Odd Hush', wands: [{ ...newWand(5, 'strange'), duels: 4, wins: 2, grown: [{ when: 'cast', then: 'hex', budget: 14 }], fed: { moth: 3 } }], pets: [{ seed: 9, rarity: 'plain', species: 'soot', wins: 3 }], residents: ['tam'], ends: 44, rooms: { hearth: 2 }, level: 3, xp: 5, best: 7,
  climb: { seed: 3, start: 2, won: 4, worn: 610, might: 115, vigor: 100, hold: 3, flow: 0, first: 2, charms: [{ when: 'hurt', then: 'ward', budget: 20 }], stage: 'duel', moves: [{ do: 'cast', slot: 4 }, { do: 'end', guard: 'door' }], offers: [{ id: 'rest' }], drop: { seed: 8, rarity: 'plain' }, ends: 12 },
});

describe('saving', () => {
  it('keeps everything across a reload, even halfway through a duel', () => {
    const s = played();
    expect(repair(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('survives storing and loading', () => {
    load(); save.name = 'Tib Fogg'; store();
    expect(load().name).toBe('Tib Fogg');
  });
  it('never throws, whatever it is given', () => {
    for (const x of [null, undefined, 7, 'x', [], {}, { wands: 'no' }, { wands: [null, 3, {}], pets: [{ seed: 1, species: 'constructor' }], known: ['candle', 'candle', 'nope'], schools: [1, 2], nature: '__proto__', look: { hat: 999 }, wand: -4, settings: 5, residents: [1, 'nobody'], rooms: { attic: 3, hearth: -1 }, climb: { seed: 'x' } }]) {
      const s = repair(x);
      expect(s.schools).toHaveLength(3); expect(new Set(s.schools).size).toBe(3); expect(s.made).toBe(false); expect(s.climb).toBe(null); expect(s.rooms).toEqual({});
    }
  });
  it('drops a climb it cannot understand but keeps everything else', () => {
    const s = repair({ ...played(), climb: { seed: 1, stage: 'nowhere' } });
    expect(s.climb).toBe(null); expect(s.wands).toHaveLength(1); expect(s.ends).toBe(44);
  });
  it('sets a damaged save aside and starts fresh', () => {
    box.set('castle.save', '{"v":1,"nam');
    expect(load().made).toBe(false);
    expect(box.get('castle.save.damaged')).toBe('{"v":1,"nam');
  });
  it('keeps playing when the browser refuses to store', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } });
    expect(() => { load(); store(); wipe(); }).not.toThrow();
  });
  it('brings a version 1 player along: wizard, wands and pets stay, and beaten rivals have moved in', () => {
    const s = repair({ v: 1, made: true, name: 'Wren', nature: 'moss', look: { hat: 3 }, book: ['briar', 'hedge', 'gate'], spells: ['tallow'], beaten: ['tam', 'pim'], owed: '', wands: [{ seed: 1, rarity: 'singular', duels: 9, wins: 4 }], wand: 0, pets: [{ seed: 3, rarity: 'strange', species: 'parapet', name: 'Gable' }], pet: 0, duels: 20, dry: 2, settings: { sound: false, music: true, calm: false, fast: true } });
    expect(s).toMatchObject({ v: 2, made: true, name: 'Wren', nature: 'moss', residents: ['tam', 'pim'], duels: 20, level: 1, climb: null, settings: { sound: false, fast: true } });
    expect(s.look.hat).toBe(3);
    expect(s.wands[0]).toMatchObject({ seed: 1, rarity: 'singular', wins: 4, grown: [] });
    expect(s.pets[0]).toMatchObject({ name: 'Gable', wins: 0 });
    expect(s.schools[0]).toBe('moss');
  });
});
