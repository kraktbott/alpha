import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RIVALS } from '../src/content/rivals';
import { fresh, load, repair, save, store, wipe } from '../src/state/save';

const box = new Map<string, string>();
beforeEach(() => {
  box.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });
});
const played = () => ({ ...fresh(), made: true, name: 'Odd Hush', wands: [{ seed: 5, rarity: 'strange' as const, duels: 4, wins: 2 }], pets: [{ seed: 9, rarity: 'plain' as const, species: 'soot' }], beaten: ['tam'], spells: ['tallow', 'snuff', 'moon', 'hedge', 'broth', 'grievances', 'gate'] });

describe('saving', () => {
  it('keeps everything across a reload', () => {
    const s = played();
    expect(repair(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('survives storing and loading', () => {
    load(); save.name = 'Tib Fogg'; store();
    expect(load().name).toBe('Tib Fogg');
  });
  it('never throws, whatever it is given', () => {
    for (const x of [null, undefined, 7, 'x', [], {}, { wands: 'no' }, { wands: [null, 3, {}], pets: [{ seed: 1, species: 'constructor' }], book: ['tallow', 'tallow', 'nope'], nature: '__proto__', look: { hat: 999 }, wand: -4, settings: 5, beaten: [1, 'nobody'] }]) {
      const s = repair(x);
      expect(s.book).toHaveLength(3); expect(s.made).toBe(false); expect(s.spells.length).toBeGreaterThan(5);
    }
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
  it('gives back any spell a beaten rival should have taught', () => {
    const s = repair({ ...played(), spells: [], beaten: RIVALS.map((r) => r.id) });
    for (const r of RIVALS) expect(s.spells).toContain(r.teaches);
  });
  it('remembers an unopened gift, but only from someone beaten', () => {
    expect(repair({ ...played(), owed: 'tam' }).owed).toBe('tam');
    expect(repair({ ...played(), owed: 'isolde' }).owed).toBe('');
  });
});
