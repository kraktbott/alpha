import { describe, expect, test } from 'vitest';
import { petFrom, SPECIES } from '../src/content/pets';
import { FIRST_SPELLS, RIVALS } from '../src/content/rivals';
import { NATURES, SPELLS } from '../src/content/spells';
import { FLAMES, rollRarity, TWISTS, wandFrom } from '../src/content/wands';
import { duel, RULES } from '../src/sim/duel';
import { rng } from '../src/sim/rng';
import type { Bend, Effect, Ev, Line, Loadout, Passive, Result, Spell } from '../src/sim/types';
import { build, randomGene } from '../tools/balance';

/** Tiny made-up loadouts, so each rule is tested alone and tuning real content never breaks these tests. */
interface Opt { spells?: Effect[][]; pet?: Effect[]; lines?: Line[]; petLines?: Line[]; hp?: number; speed?: number; petHp?: number; petSpeed?: number }
const p = (when: Passive['when'], effects: Effect[], every?: number): Line => ({ text: '', passive: { when, effects, ...(every ? { every } : {}) } });
const b = (bend: Bend): Line => ({ text: '', bend });
function side(o: Opt = {}): Loadout {
  const s = (i: number): Spell => ({ id: `s${i}`, name: '', text: '', flavor: '', effects: o.spells?.[i] ?? [] });
  return {
    nature: { id: 'n', name: '', text: '', flavor: '', traitName: '', line: { text: '' } },
    wand: { key: 'w', name: '', story: '', rarity: 'plain', hp: o.hp ?? 100, speed: o.speed ?? 10, stem: 'thorn', lines: o.lines ?? [] },
    pet: { key: 'p', species: 'soot', name: '', temper: '', rarity: 'plain', hp: o.petHp ?? 30, speed: o.petSpeed ?? 1, act: { text: '', effects: o.pet ?? [] }, lines: o.petLines ?? [] },
    spells: [s(0), s(1), s(2)],
  };
}
const run = (a: Opt, z: Opt = {}, seed = 1) => duel([side({ speed: 20, ...a }), side(z)], seed).log;
const of = <K extends Ev['k']>(log: Ev[], k: K) => log.filter((e): e is Extract<Ev, { k: K }> => e.k === k);
const give = (status: 'burn' | 'frost' | 'hex' | 'ward' | 'power' | 'thorns', n: number, to: 'me' | 'foe' | 'foes' = 'foe'): Effect => ({ do: 'give', status, n, to });
const hit = (n: number, times?: number): Effect => ({ do: 'hit', n, to: 'foe', ...(times ? { times } : {}) });

describe('statuses', () => {
  test('burn bites at the start of a turn, ignores ward, and drops by 1', () => {
    const log = run({ spells: [[give('burn', 3)]], speed: 11 }, { lines: [p({ on: 'start' }, [give('ward', 9, 'me')])], speed: 10 });
    expect(of(log, 'hit').filter((e) => e.by.kind === 'burn').slice(0, 3).map((e) => [e.n, e.soaked])).toEqual([[3, 0], [2, 0], [1, 0]]);
  });
  test('ward soaks a hit before health', () => {
    const log = run({ spells: [[hit(6)]] }, { lines: [p({ on: 'start' }, [give('ward', 4, 'me')])] });
    expect(of(log, 'hit')[0]).toMatchObject({ to: 2, soaked: 4, n: 2, hp: 98 });
  });
  test('hex raises every hit and fades by 1 a turn', () => {
    const log = run({ spells: [[give('hex', 3), hit(1, 2)]] });
    expect(of(log, 'hit').slice(0, 2).map((e) => e.n)).toEqual([4, 4]);
    expect(of(log, 'fade').find((e) => e.status === 'hex')!.total).toBe(2);
  });
  test('power raises each hit of the next hitting spell, then is spent', () => {
    const log = run({ spells: [[give('power', 2, 'me')], [], [hit(1, 3)]] });
    expect(of(log, 'hit').slice(0, 4).map((e) => e.n)).toEqual([3, 3, 3, 3]);
    expect(of(log, 'fade').find((e) => e.status === 'power')).toMatchObject({ to: 0, total: 0 });
  });
  test('thorns answer the striker, but not reactions', () => {
    const thorny: Opt = { lines: [p({ on: 'start' }, [give('thorns', 2, 'me')])] };
    expect(of(run({ spells: [[hit(1, 2)]] }, thorny), 'hit').slice(0, 4).map((e) => [e.to, e.by.kind])).toEqual([[2, 'spell'], [0, 'thorns'], [2, 'spell'], [0, 'thorns']]);
    expect(of(run({ lines: [p({ on: 'cast', who: 'me' }, [hit(1)])] }, thorny), 'hit').some((e) => e.by.kind === 'thorns')).toBe(false);
  });
  test('five frost freezes, a frozen wizard loses one turn, and the next freeze is harder', () => {
    const log = run({ spells: [[give('frost', 5)], [give('frost', 5)], [give('frost', 5)]], speed: 12 }, { speed: 5 });
    expect(log.filter((e) => e.k === 'freeze' || (e.k === 'give' && e.status === 'frost') || e.k === 'skip').slice(0, 5).map((e) => e.k)).toEqual(['give', 'freeze', 'give', 'skip', 'give']);
    expect(of(log, 'freeze')[1]!.total).toBe(15 - 2 * RULES.freezeAt - RULES.freezeStep);
  });
});

describe('spells and pets', () => {
  test('the book is read in order, over and over', () => {
    expect(of(run({}), 'cast').filter((e) => e.u === 0).slice(0, 5).map((e) => e.slot)).toEqual([0, 1, 2, 0, 1]);
  });
  test('"previous" repeats the spell before it in the book', () => {
    expect(of(run({ spells: [[hit(1)], [{ do: 'previous' }], []] }), 'cast').filter((e) => e.u === 0).slice(0, 4).map((e) => [e.slot, e.again])).toEqual([[0, false], [1, false], [0, true], [2, false]]);
  });
  test('"repeat" happens again without counting as another cast', () => {
    const log = run({ spells: [[hit(1)], [hit(1)], [hit(1)]], lines: [p({ on: 'cast', who: 'me' }, [{ do: 'repeat' }])] });
    expect(of(log, 'cast').filter((e) => e.u === 0).slice(0, 4).map((e) => [e.slot, e.again])).toEqual([[0, false], [0, true], [1, false], [1, true]]);
  });
  test('a given turn happens at once and cannot give another', () => {
    const log = run({ spells: [[{ do: 'act', to: 'pet', times: 2 }]], petLines: [p({ on: 'cast', who: 'pet' }, [{ do: 'act', to: 'pet' }])] });
    expect(of(log, 'turn').slice(0, 4).map((e) => e.given)).toEqual([false, true, true, false]);
  });
  test('a pet that falls stops acting and its own magic stops, but the duel goes on', () => {
    const log = run({ spells: [[{ do: 'hit', n: 99, to: 'foePet' }]] }, { petSpeed: 9, petLines: [p({ on: 'cast', who: 'me' }, [give('ward', 1, 'me')])] });
    const fall = log.findIndex((e) => e.k === 'fall');
    expect(log[fall]).toMatchObject({ u: 3 });
    expect(log.slice(fall).some((e) => (e.k === 'act' && e.u === 3) || e.k === 'proc')).toBe(false);
    expect(log.slice(fall).some((e) => e.k === 'cast')).toBe(true);
  });
  test('heal stops at full health; cleanse clears bad statuses; spending empties a status', () => {
    for (const e of of(run({ spells: [[{ do: 'heal', n: 50, to: 'me' }]] }, { spells: [[hit(4)]], speed: 15 }), 'heal')) expect(e.hp).toBeLessThanOrEqual(100);
    expect(of(run({ spells: [[give('hex', 9)]] }, { spells: [[{ do: 'cleanse', to: 'me' }]] }), 'fade').some((e) => e.status === 'hex' && e.total === 0)).toBe(true);
    const spend = run({ spells: [[give('burn', 4), { do: 'hit', n: 1, to: 'foe', per: { status: 'burn', on: 'target', n: 2, spend: true } }, hit(1)]] });
    expect(of(spend, 'hit').slice(0, 2).map((e) => e.n)).toEqual([9, 1]);
  });
  test('"every Nth" counts', () => {
    const log = run({ lines: [p({ on: 'cast', who: 'me' }, [give('ward', 1, 'me')], 3)] });
    expect(of(log, 'proc').length).toBe(Math.floor(of(log, 'cast').filter((e) => e.u === 0).length / 3));
  });
});

describe('bent rules', () => {
  test('stay: gets up once', () => {
    const log = run({ spells: [[hit(200)], [hit(200)]] }, { lines: [b('stay')] });
    expect(of(log, 'stay')).toHaveLength(1);
    expect(of(log, 'end')[0]!.winner).toBe(0);
  });
  test('slowburn: burn fades every other turn', () => {
    const log = run({ spells: [[give('burn', 3)], [], []], speed: 11, lines: [b('slowburn')] }, { speed: 40 });
    expect(of(log, 'hit').filter((e) => e.by.kind === 'burn').slice(0, 4).map((e) => e.n)).toEqual([3, 3, 2, 2]);
  });
  test('backwards: reads the book in reverse and goes first', () => {
    const log = run({ speed: 1, lines: [b('backwards')] });
    expect(of(log, 'turn')[0]).toMatchObject({ u: 0, given: true });
    expect(of(log, 'cast').filter((e) => e.u === 0).slice(0, 3).map((e) => e.slot)).toEqual([2, 1, 0]);
  });
  test('doubled: the first spell happens twice', () => {
    expect(of(run({ lines: [b('doubled')] }), 'cast').filter((e) => e.u === 0).slice(0, 5).map((e) => e.slot)).toEqual([0, 0, 1, 2, 0]);
  });
  test('deepcold: always freezes at 4', () => {
    const log = run({ spells: [[give('frost', 4)], [give('frost', 4)], [give('frost', 4)]], speed: 10, lines: [b('deepcold')] }, { speed: 10 });
    expect(of(log, 'freeze').slice(0, 3).map((e) => e.total)).toEqual([0, 0, 0]);
  });
  test('heldpower: keeps half', () => {
    const log = run({ spells: [[give('power', 4, 'me'), hit(1)]], lines: [b('heldpower')] });
    expect(of(log, 'fade').find((e) => e.status === 'power')!.total).toBe(2);
  });
});

describe('guarantees', () => {
  test('a runaway loop is capped', () => {
    const loop = (st: 'burn' | 'hex'): Line => p({ on: 'gain', who: 'foe', status: ['burn', 'hex'] }, [give(st, 1)]);
    const log = run({ spells: [[give('burn', 1)]], lines: [loop('hex'), loop('burn'), loop('hex')] });
    expect(Math.max(...of(log, 'proc').map((e) => e.combo))).toBe(3 * RULES.echoes);
  });
  test('two wizards who do nothing still finish', () => {
    const r = duel([side(), side()], 3);
    expect(r.log.at(-1)!.k).toBe('end');
    expect(r.turns).toBeLessThan(80);
  });
  test('same loadouts and seed, same fight; every random fight ends; neither side has an edge', () => {
    const r = rng(99);
    let first = 0;
    const same = (x: Result, y: Result) => expect(x).toEqual(y);
    for (let i = 0; i < 4000; i++) {
      const pair: [Loadout, Loadout] = [build(randomGene(r)), build(randomGene(r))];
      const f = duel(pair, i);
      if (i < 200) same(duel(pair, i), f);
      first += Number(f.winner === 0);
      expect(f.turns).toBeLessThan(120);
      expect(f.hp[f.winner * 2]).toBeGreaterThan(0);
      expect(f.hp[(1 - f.winner) * 2]).toBe(0);
    }
    expect(Math.abs(first / 4000 - 0.5)).toBeLessThan(0.03);
  });
});

describe('content tells the truth', () => {
  const nums = (effects: readonly Effect[], every?: number) => [...effects.flatMap((e) => ['n' in e ? e.n : 0, 'times' in e ? e.times ?? 0 : 0, 'per' in e && e.per ? e.per.n : 0]), every ?? 0].filter((n) => n > 0);
  const check = (text: string, list: number[]) => { for (const n of list) expect(text).toMatch(new RegExp(`(^|\\D)${n}(\\D|$)`)); for (const m of text.matchAll(/\{(\w+)\}/g)) expect(['burn', 'frost', 'hex', 'ward', 'power', 'thorns']).toContain(m[1]); };
  test('every number in the rules is in the text', () => {
    for (const s of Object.values(SPELLS)) check(s.text, nums(s.effects));
    for (const s of Object.values(SPECIES)) check(s.act.text, nums(s.act.effects));
    const lines = [...Object.values(NATURES).map((n) => n.line), ...RIVALS.flatMap((v) => [...v.loadout.wand.lines, ...v.loadout.pet.lines])];
    for (let i = 0; i < 500; i++) lines.push(...wandFrom(i, 'strange').lines, ...petFrom(i, 'plain').lines);
    for (const l of lines) if (l.passive) check(l.text, nums(l.passive.effects, l.passive.every).filter((n) => !(l.passive!.effects[0]!.do === 'act' && n === 1)));
    expect(NATURES.grave!.text).toContain(String(RULES.stay));
  });
  test('wands and pets grow from their seed, and are as good as never alike', () => {
    expect(wandFrom(123, 'plain')).toEqual(wandFrom(123, 'plain'));
    expect(petFrom(123, 'plain')).toEqual(petFrom(123, 'plain'));
    const seen = new Set(Array.from({ length: 2000 }, (_, i) => { const w = wandFrom(i * 7919, 'plain'); return w.lines.map((l) => l.text).join() + w.stem + w.name + w.story; }));
    expect(seen.size).toBe(2000);
  });
  test('every flame and twist can be found, and a singular wand always turns up in time', () => {
    const r = rng(1), flames = new Set<string>(), twists = new Set<string>();
    for (let i = 0; i < 800; i++) { const w = wandFrom(r(), 'singular'); flames.add(w.parts.flame.id); twists.add(w.parts.twist!.bend); }
    expect(flames.size).toBe(FLAMES.length);
    expect(twists.size).toBe(TWISTS.length);
    expect(rollRarity(() => 99, 20)).toBe('singular');
  });
  test('rivals teach every spell the player does not start with, once', () => {
    expect([...FIRST_SPELLS, ...RIVALS.map((v) => v.teaches)].sort()).toEqual(Object.keys(SPELLS).sort());
  });
});
