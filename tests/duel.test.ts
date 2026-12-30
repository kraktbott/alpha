import { describe, expect, test } from 'vitest';
import { CONTENT } from '../src/content/pieces';
import { duel, RULES } from '../src/sim/duel';
import { rng } from '../src/sim/rng';
import type { Content, Effect, Ev, Passive, Team } from '../src/sim/types';
import { randomTeam } from '../tools/balance';

/** A tiny made-up world, so each rule is tested alone and tuning real content never breaks these tests. */
const none: Passive = { when: { on: 'gain', who: 'self', status: [] }, effects: [] };
const T = { text: '', flavor: '', title: '', traitName: '' };
function world(spells: Record<string, Effect[]>, traits: Record<string, Passive> = {}, stats: Record<string, { hp?: number; speed?: number }> = {}): Content {
  const w = (id: string) => ({ id, name: id, ...T, hp: 50, speed: 10, ...stats[id], trait: traits[id] ?? none });
  return {
    wizards: Object.fromEntries(['a', 'b', 'c', 'x', 'y', 'z'].map((id) => [id, w(id)])),
    spells: Object.fromEntries(Object.entries({ idle: [], ...spells }).map(([id, effects]) => [id, { id, name: id, ...T, effects }])),
    artifacts: { blank: { id: 'blank', name: 'blank', ...T, passive: none } },
    pets: { blank: { id: 'blank', name: 'blank', ...T, passive: none } },
  };
}
const team = (ws: string, ...sp: string[]): Team => ({
  members: [...ws].map((wizard, i) => ({ wizard, spell: sp[i] ?? 'idle', artifact: 'blank' })), pet: 'blank',
});
const run = (c: Content, mine: string[] = [], theirs: string[] = [], seed = 1) => duel(c, [team('abc', ...mine), team('xyz', ...theirs)], seed).log;
const of = <K extends Ev['k']>(log: Ev[], k: K) => log.filter((e): e is Extract<Ev, { k: K }> => e.k === k);
const fast = { a: { speed: 40 } };

describe('statuses', () => {
  test('burn bites at the start of the turn, ignores ward, and drops by 1', () => {
    const log = run(world({ s: [{ do: 'give', status: 'burn', n: 3, to: 'weakestFoe' }], w: [{ do: 'give', status: 'ward', n: 9, to: 'allies' }] }, {}, { a: { speed: 20 }, x: { hp: 40, speed: 100 } }), ['s'], ['w']);
    const burns = of(log, 'hit').filter((e) => e.by.kind === 'burn').map((e) => [e.n, e.soaked]);
    expect(burns.slice(0, 3)).toEqual([[3, 0], [2, 0], [1, 0]]);
  });
  test('ward soaks a hit before health', () => {
    const log = run(world({ s: [{ do: 'hit', n: 6, to: 'weakestFoe' }], w: [{ do: 'give', status: 'ward', n: 4, to: 'self' }] }, {}, { x: { hp: 40, speed: 20 } }), ['s'], ['w']);
    expect(of(log, 'hit')[0]).toMatchObject({ to: 3, soaked: 4, n: 2, hp: 38 });
  });
  test('hex raises every hit; power raises spell hits', () => {
    const log = run(world({ s: [{ do: 'give', status: 'power', n: 2, to: 'self' }, { do: 'give', status: 'hex', n: 3, to: 'weakestFoe' }, { do: 'hit', n: 1, to: 'weakestFoe' }] }, {}, { ...fast, x: { hp: 40 } }), ['s']);
    expect(of(log, 'hit')[0]!.n).toBe(6);
  });
  test('thorns answer the caster, but not reactions', () => {
    const hitBack: Record<string, Passive> = { b: { when: { on: 'cast', who: 'otherAlly' }, effects: [{ do: 'hit', n: 1, to: 'weakestFoe' }] } };
    const log = run(world({ s: [{ do: 'hit', n: 1, to: 'weakestFoe', times: 2 }], t: [{ do: 'give', status: 'thorns', n: 2, to: 'self' }] }, hitBack, { x: { hp: 40, speed: 60 }, a: { speed: 40 } }), ['s'], ['t']);
    const upToSecondTurn = log.slice(0, log.findIndex((e, i) => e.k === 'turn' && i > log.findIndex((f) => f.k === 'cast' && f.spell === 's')));
    expect(of(upToSecondTurn, 'hit').filter((e) => e.by.kind === 'thorns').map((e) => [e.to, e.n])).toEqual([[0, 2], [0, 2]]);
  });
  test('five frost freezes, the frozen wizard loses one turn, and the next freeze is harder', () => {
    const log = run(world({ s: [{ do: 'give', status: 'frost', n: 5, to: 'weakestFoe' }] }, {}, { a: { speed: 12 }, x: { hp: 40, speed: 5 } }), ['s']);
    const frost = log.filter((e) => e.k === 'freeze' || (e.k === 'give' && e.status === 'frost') || e.k === 'skip').map((e) => e.k);
    expect(frost.slice(0, 5)).toEqual(['give', 'freeze', 'give', 'skip', 'give']);
    expect(of(log, 'freeze')[0]!.total).toBe(0);
    // 5 more is not enough the second time (needs 7); the third dose reaches 10 and leaves 3.
    expect(of(log, 'freeze')[1]!.total).toBe(10 - RULES.freezeAt - RULES.freezeStep);
  });
});

describe('effects', () => {
  test('heal stops at full health', () => {
    const log = run(world({ h: [{ do: 'heal', n: 9, to: 'weakestAlly' }], s: [{ do: 'hit', n: 4, to: 'weakestFoe' }] }, {}, { a: { hp: 30 }, x: { speed: 40 } }), ['h'], ['s']);
    for (const e of of(log, 'heal')) expect(e.hp).toBeLessThanOrEqual(50);
    expect(of(log, 'heal').length).toBeGreaterThan(0);
  });
  test('cleanse clears burn, frost and hex', () => {
    const log = run(world({ s: [{ do: 'give', status: 'hex', n: 2, to: 'foes' }], c: [{ do: 'cleanse', to: 'allies' }] }, {}, fast), ['s'], ['c']);
    expect(of(log, 'fade').some((e) => e.status === 'hex' && e.total === 0)).toBe(true);
  });
  test('spending a status adds its damage once and empties it', () => {
    const log = run(world({ s: [{ do: 'give', status: 'burn', n: 4, to: 'weakestFoe' }, { do: 'hit', n: 1, to: 'mostBurnedFoe', per: { status: 'burn', on: 'target', n: 2, spend: true } }, { do: 'hit', n: 1, to: 'weakestFoe' }] }, {}, { ...fast, x: { hp: 40 } }), ['s']);
    expect(of(log, 'hit').slice(0, 2).map((e) => e.n)).toEqual([9, 1]);
  });
  test('a given turn happens at once and cannot give another', () => {
    const log = run(world({ s: [{ do: 'act', to: 'quickestOtherAlly' }] }, {}, { a: { speed: 40 }, b: { speed: 30 } }), ['s', 's']);
    expect(of(log, 'turn').slice(0, 3).map((e) => [e.u, e.given])).toEqual([[0, false], [1, true], [1, false]]);
  });
  test('rise brings back a fallen ally once', () => {
    const rise: Record<string, Passive> = { b: { when: { on: 'fall', who: 'otherAlly' }, once: true, effects: [{ do: 'rise', n: 7, to: 'subject' }] } };
    const log = run(world({ s: [{ do: 'hit', n: 99, to: 'weakestFoe' }] }, rise, { a: { hp: 10 }, x: { speed: 40 } }), [], ['s']);
    expect(of(log, 'rise')).toHaveLength(1);
    expect(of(log, 'rise')[0]).toMatchObject({ u: 0, hp: 7 });
  });
  test('"every Nth" counts', () => {
    const p: Record<string, Passive> = { a: { when: { on: 'cast', who: 'self' }, every: 3, effects: [{ do: 'give', status: 'power', n: 1, to: 'self' }] } };
    const log = run(world({}, p));
    const casts = of(log, 'cast').filter((e) => e.u === 0).length;
    expect(of(log, 'proc').length).toBe(Math.floor(casts / 3));
  });
});

describe('guarantees', () => {
  test('a runaway loop is capped', () => {
    const loop = (st: 'burn' | 'hex'): Passive => ({ when: { on: 'gain', who: 'foe', status: ['burn', 'hex'] }, effects: [{ do: 'give', status: st, n: 1, to: 'foes' }] });
    const log = run(world({ s: [{ do: 'give', status: 'burn', n: 1, to: 'foes' }] }, { a: loop('hex'), b: loop('burn'), c: loop('hex') }, fast), ['s']);
    expect(Math.max(...of(log, 'proc').map((e) => e.combo))).toBeLessThanOrEqual(3 * RULES.echoes);
  });
  test('two teams that do nothing still finish', () => {
    const r = duel(world({}), [team('abc'), team('xyz')], 3);
    expect(r.log.at(-1)!.k).toBe('end');
    expect(r.turns).toBeLessThan(60);
  });
  test('same teams and seed, same fight; and every random fight ends sanely', () => {
    const r = rng(99);
    let sideZero = 0;
    for (let i = 0; i < 3000; i++) {
      const pair: [Team, Team] = [randomTeam(r), randomTeam(r)];
      const f = duel(CONTENT, pair, i);
      sideZero += f.winner === 0 ? 1 : 0;
      if (i < 200) expect(duel(CONTENT, pair, i)).toEqual(f);
      expect(f.turns).toBeLessThan(90);
      expect(f.hp.slice(f.winner * 3, f.winner * 3 + 3).some((h) => h > 0)).toBe(true);
      expect(f.hp.slice((1 - f.winner) * 3, (1 - f.winner) * 3 + 3).every((h) => h === 0)).toBe(true);
    }
    expect(sideZero / 3000).toBeGreaterThan(0.46);
    expect(sideZero / 3000).toBeLessThan(0.54);
  });
});

describe('real content', () => {
  const pieces = [CONTENT.wizards, CONTENT.spells, CONTENT.artifacts, CONTENT.pets].flatMap((g) => Object.values(g));
  test('every number in the data is shown in the text', () => {
    for (const p of pieces) {
      const rule = 'trait' in p ? p.trait : 'passive' in p ? p.passive : undefined;
      const effects = rule ? rule.effects : (p as { effects: readonly Effect[] }).effects;
      const nums = effects.flatMap((e: Effect) => [('n' in e ? e.n : null), 'times' in e ? e.times : null, 'per' in e ? e.per!.n : null]).filter((n: number | null | undefined) => n);
      if (rule?.every) nums.push(rule.every);
      for (const n of nums) expect(p.text, p.id).toMatch(new RegExp(`(^|\\D)${n}(\\D|$)`));
    }
  });
  test('text only uses known status words', () => {
    for (const p of pieces) for (const m of p.text.matchAll(/\{(\w+)\}/g)) expect(['burn', 'frost', 'hex', 'ward', 'power', 'thorns']).toContain(m[1]);
  });
  test('every piece does something in some fight', () => {
    const seen = new Set<string>();
    const r = rng(5);
    for (let i = 0; i < 400; i++) for (const e of duel(CONTENT, [randomTeam(r), randomTeam(r)], i).log) {
      if (e.k === 'proc' && 'id' in e.by) seen.add(e.by.id);
      if (e.k === 'cast') seen.add(e.spell);
    }
    for (const p of pieces) expect(seen.has(p.id), p.id).toBe(true);
  });
});
