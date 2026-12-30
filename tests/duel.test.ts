import { describe, expect, test } from 'vitest';
import { choose } from '../src/sim/bot';
import { act, begin, blocked, copy, legal, RULES, seenBy, type Duel } from '../src/sim/duel';
import { autoplay, replay } from '../src/sim/play';
import { rng } from '../src/sim/rng';
import type { Action, Bend, Effect, Ev, GuardId, Line, Loadout, Passive, School, Side, Spell } from '../src/sim/types';
import { randomLoadout } from '../tools/balance';

/** Tiny made-up loadouts, so each rule is tested alone and tuning real content never breaks these tests. */
interface Opt { spells?: Effect[][]; costs?: number[]; pet?: Effect[]; trick?: Effect[]; lines?: Line[]; petLines?: Line[]; hp?: number; might?: number; flow?: number; hold?: number; worn?: number }
const p = (when: Passive['when'], effects: Effect[], every?: number): Line => ({ text: '', passive: { when, effects, ...(every ? { every } : {}) } });
const b = (bend: Bend): Line => ({ text: '', bend });
function side(o: Opt = {}): Loadout {
  const s = (i: number): Spell => ({ id: `s${i}`, name: '', text: '', flavor: '', school: 'x', cost: o.costs?.[i] ?? 1, effects: o.spells?.[i] ?? [] });
  const school = (k: number): School => ({ id: `x${k}`, name: '', plan: '', spells: [s(k * 3), s(k * 3 + 1), s(k * 3 + 2)] });
  return {
    nature: { id: 'n', name: '', text: '', flavor: '', traitName: '', line: { text: '' } },
    wand: { key: 'w', name: '', story: '', rarity: 'plain', hp: o.hp ?? 100, hold: o.hold ?? 20, flow: o.flow ?? 4, first: 10, stem: 'thorn', lines: o.lines ?? [] },
    pet: { key: 'p', species: 'soot', name: '', temper: '', rarity: 'plain', act: { text: '', effects: o.pet ?? [] }, trick: { name: '', text: '', effects: o.trick ?? [], rest: 3 }, lines: o.petLines ?? [] },
    schools: [school(0), school(1), school(2)], might: o.might ?? 100, vigor: 100, charms: [], ...(o.worn ? { worn: o.worn } : {}),
  };
}
const give = (status: 'burn' | 'frost' | 'hex' | 'ward' | 'power' | 'thorns', n: number, to: 'me' | 'foe' = 'foe'): Effect => ({ do: 'give', status, n, to });
const hit = (n: number, times?: number): Effect => ({ do: 'hit', n, ...(times ? { times } : {}) });
const of = <K extends Ev['k']>(log: readonly Ev[], k: K) => log.filter((e): e is Extract<Ev, { k: K }> => e.k === k);
const cast = (slot: number): Action => ({ do: 'cast', slot }), end = (guard?: GuardId): Action => ({ do: 'end', ...(guard ? { guard } : {}) });

/** A duel where `mine` always goes first, with a helper that plays actions and returns only what they caused. */
function table(mine: Opt = {}, theirs: Opt = {}) {
  let seed = 1;
  while (begin([side(), side()], seed).duel.turn !== 0) seed++;
  const sides = [side(mine), side(theirs)] as const, { duel, log } = begin(sides, seed);
  return { sides, d: duel, opening: log, go: (...as: Action[]): Ev[] => as.flatMap((a) => { expect(legal(sides, duel, a), JSON.stringify(a)).toBe(true); return act(sides, duel, a); }) };
}
const hits = (log: readonly Ev[], to: Side) => of(log, 'hit').filter((e) => e.to === to).map((e) => e.n);

describe('taking turns', () => {
  test('you may cast as many spells as you can pay for, but each only once a turn', () => {
    const t = table({ costs: [1, 3, 6] });
    expect(t.d.f[0].magic).toBe(14);
    t.go(cast(0), cast(1), cast(2));
    expect(t.d.f[0].magic).toBe(4);
    expect(blocked(t.sides, t.d, 0)).toBe('used');
    expect(act(t.sides, t.d, cast(0))).toEqual([]);
    t.go(end(), end());
    expect(t.d.f[0].magic).toBe(8);
    expect(blocked(t.sides, t.d, 0)).toBe(null);
  });
  test('magic you do not have cannot be spent, and none is held past the brim', () => {
    const t = table({ costs: [15], hold: 14 });
    expect(blocked(t.sides, t.d, 0)).toBe('magic');
    t.go(end(), end());
    expect(t.d.f[0].magic).toBe(14);
  });
  test('whoever goes second begins with a little more magic', () => {
    const t = table();
    expect(t.d.f[1].magic).toBe(10 + RULES.second);
  });
  test('the pet acts when its owner ends a turn, and its trick needs a rest', () => {
    const t = table({ pet: [hit(3)], trick: [hit(7)] });
    expect(hits(t.go({ do: 'trick' }), 1)).toEqual([7]);
    expect(legal(t.sides, t.d, { do: 'trick' })).toBe(false);
    expect(hits(t.go(end()), 1)).toEqual([3]);
    t.go(end(), end(), end());
    expect(legal(t.sides, t.d, { do: 'trick' })).toBe(false);
    t.go(end(), end());
    expect(legal(t.sides, t.d, { do: 'trick' })).toBe(true);
  });
  test('nonsense is refused and changes nothing', () => {
    const t = table(), before = JSON.stringify(t.d);
    for (const a of [cast(9), cast(-1), cast(0.5)]) expect(act(t.sides, t.d, a)).toEqual([]);
    expect(JSON.stringify(t.d)).toBe(before);
  });
});

describe('statuses', () => {
  test('burn bites at the start of a turn, ignores ward, and drops by 1', () => {
    const t = table({ spells: [[give('burn', 3)]] }, { spells: [[give('ward', 40, 'me')]] });
    const one = t.go(cast(0), end());
    expect(hits(one, 1)).toEqual([3]);
    const two = t.go(cast(0), end(), end());
    expect(of(two, 'hit').map((e) => [e.n, e.soaked])).toEqual([[2, 0]]);
    expect(t.d.f[1].st.burn).toBe(1);
  });
  test('ward soaks a hit before health, and halves on its owner\'s turn', () => {
    const t = table({ spells: [[hit(6)]] }, { spells: [[give('ward', 9, 'me')]] });
    t.go(end(), cast(0), end());
    expect(of(t.go(cast(0)), 'hit')[0]).toMatchObject({ to: 1, soaked: 6, n: 0, ward: 3 });
    t.go(end());
    expect(t.d.f[1].st.ward).toBe(1);
  });
  test('hex raises every spell hit and halves every turn', () => {
    const t = table({ spells: [[give('hex', 5)], [hit(1, 2)]], trick: [hit(1)] });
    expect(hits(t.go(cast(0), cast(1), { do: 'trick' }), 1)).toEqual([6, 6, 1]);
    t.go(end());
    expect(t.d.f[1].st.hex).toBe(2);
  });
  test('power raises each hit of the next hitting spell, then is spent', () => {
    const t = table({ spells: [[give('power', 2, 'me')], [give('ward', 1, 'me')], [hit(1, 3)], [hit(1)]] });
    expect(hits(t.go(cast(0), cast(1), cast(2), cast(3)), 1)).toEqual([3, 3, 3, 1]);
  });
  test('thorns answer spells, once for every hit, but not pets or reactions', () => {
    const t = table({ spells: [[], [hit(1, 2)]], trick: [hit(1)], lines: [p({ on: 'cast', who: 'me' }, [hit(1)])] }, { lines: [p({ on: 'start' }, [give('thorns', 2, 'me')])] });
    expect(of(t.go(cast(1), { do: 'trick' }), 'hit').filter((e) => e.by.kind === 'thorns').map((e) => [e.to, e.n])).toEqual([[0, 2], [0, 2]]);
  });
  test('five frost freezes: half the magic and a single spell next turn, and the next freeze is harder', () => {
    const t = table({ spells: [[give('frost', 5)]] }, { flow: 4 });
    const before = t.d.f[1].magic, log = t.go(cast(0), end());
    expect(of(log, 'freeze')).toHaveLength(1);
    expect(t.d.f[1].magic).toBe(before + 2);
    t.go(cast(0));
    expect(blocked(t.sides, t.d, 1)).toBe('frozen');
    expect(of(t.go(end()), 'thaw')).toHaveLength(1);
    expect(of(t.go(cast(0)), 'freeze')).toHaveLength(0);
    expect(t.d.f[1].freezeAt).toBe(RULES.freezeAt + RULES.freezeStep);
  });
});

describe('hidden guards', () => {
  test('a guard costs magic, lasts one turn of theirs, and is hidden from them', () => {
    const t = table();
    t.go(end('door'));
    expect(t.d.f[0].magic).toBe(14 - RULES.guardCost);
    expect(seenBy(t.d, 1).f[0].guard).toBe('unknown');
    expect(seenBy(t.d, 0).f[0].guard).toBe('door');
    expect(JSON.stringify(of(t.go(end()), 'guard'))).not.toContain('door');
    expect(t.d.f[0].guard).toBe(null);
  });
  test('a door halves spell damage all turn, and nothing else', () => {
    const t = table({}, { spells: [[hit(10)], [hit(7)]], trick: [hit(10)] });
    t.go(end('door'));
    const log = t.go(cast(0), cast(1), { do: 'trick' });
    expect(hits(log, 0)).toEqual([5, 3, 10]);
    expect(of(log, 'spring')).toHaveLength(1);
  });
  test('a mirror returns an expensive spell to its owner, and ignores cheap ones', () => {
    const t = table({}, { spells: [[hit(10)], [hit(30)]], costs: [1, 6] });
    t.go(end('mirror'));
    const log = t.go(cast(0), cast(1));
    expect(hits(log, 0)).toEqual([10]);
    expect(hits(log, 1)).toEqual([30]);
  });
  test('a snare stops the second spell and takes the magic spent on it', () => {
    const t = table({}, { spells: [[hit(1)], [hit(50)], [hit(2)]], costs: [1, 3, 1] });
    t.go(end('snare'));
    const had = t.d.f[0].magic;
    expect(hits(t.go(cast(0), cast(1), cast(2)), 0)).toEqual([1, 2]);
    expect(t.d.f[0].magic).toBe(had + 3);
  });
  test('some magic rips a guard away before it springs', () => {
    const t = table({}, { spells: [[{ do: 'unguard' }, hit(10)]] });
    t.go(end('door'));
    const log = t.go(cast(0));
    expect(of(log, 'unguard')).toHaveLength(1);
    expect(hits(log, 0)).toEqual([10]);
  });
});

describe('spells that do odd things', () => {
  test('per-status hits count the status, and can use it up', () => {
    const t = table({ spells: [[give('burn', 4)], [{ do: 'hit', n: 2, per: { status: 'burn', on: 'foe', n: 3, spend: true } }]] });
    expect(hits(t.go(cast(0), cast(1)), 1)).toEqual([14]);
    expect(t.d.f[1].st.burn).toBe(0);
  });
  test('encore repeats the spell before it, and never itself', () => {
    const t = table({ spells: [[{ do: 'previous' }], [hit(5)], [{ do: 'previous' }]] });
    expect(hits(t.go(cast(0), cast(1), cast(2)), 1)).toEqual([5, 5]);
  });
  test('healing stops at full, cleansing clears, draining only takes what is there, and paying never kills', () => {
    const t = table({ spells: [[{ do: 'heal', n: 50 }], [{ do: 'drain', n: 99 }], [{ do: 'pay', n: 500 }], [{ do: 'cleanse' }]], lines: [p({ on: 'start' }, [])] }, { spells: [[give('hex', 4), give('burn', 4)]] });
    expect(of(t.go(cast(0)), 'heal')).toEqual([]);
    t.go(cast(1));
    expect(t.d.f[1].magic).toBe(0);
    t.go(cast(2));
    expect(t.d.f[0].hp).toBe(1);
    t.d.f[0].hp = 50;
    t.go(end());
    t.d.f[1].magic = 1;
    t.go(cast(0), end(), cast(3));
    expect([t.d.f[0].st.burn, t.d.f[0].st.hex]).toEqual([0, 0]);
  });
});

describe('reactions', () => {
  test('a reaction can wait for every 2nd time, and any one line answers only so often a turn', () => {
    const t = table({ spells: Array.from({ length: 9 }, () => []), costs: Array(9).fill(1) as number[], lines: [p({ on: 'cast', who: 'me' }, [hit(1)]), p({ on: 'cast', who: 'me' }, [hit(2)], 2)] });
    const log = t.go(...[0, 1, 2, 3, 4, 5].map(cast));
    expect(hits(log, 1).filter((n) => n === 1)).toHaveLength(RULES.echoes);
    expect(hits(log, 1).filter((n) => n === 2)).toHaveLength(Math.min(3, RULES.echoes));
  });
  test('two lines that feed each other forever still stop', () => {
    const t = table({ spells: [[give('burn', 1)]], lines: [p({ on: 'gain', who: 'foe', status: 'burn' }, [give('hex', 1)]), p({ on: 'gain', who: 'foe', status: 'hex' }, [give('burn', 1)])] });
    expect(of(t.go(cast(0)), 'proc').length).toBeLessThanOrEqual(RULES.echoes * 2);
  });
  test('combos count reactions in a row and start over each turn', () => {
    const t = table({ lines: [p({ on: 'cast', who: 'me' }, [give('ward', 1, 'me')])] });
    expect(of(t.go(cast(0), cast(1)), 'proc').map((e) => e.combo)).toEqual([1, 2]);
    t.go(end(), end());
    expect(of(t.go(cast(0)), 'proc').map((e) => e.combo)).toEqual([1]);
  });
  test('a pet acting sets off lines about pets, not lines about casting', () => {
    const t = table({ petLines: [p({ on: 'cast', who: 'pet' }, [hit(4)]), p({ on: 'cast', who: 'me' }, [hit(9)])] });
    expect(hits(t.go(end()), 1)).toEqual([4]);
  });
});

describe('bent rules', () => {
  test('stay: falls only the second time', () => {
    const t = table({ spells: [[hit(999)], [hit(999)]] }, { lines: [b('stay')] });
    expect(of(t.go(cast(0)), 'stay')[0]!.hp).toBe(RULES.stay);
    expect(t.d.winner).toBe(null);
    t.go(cast(1));
    expect(t.d.winner).toBe(0);
  });
  test('doubled: a cheap opening spell happens twice', () => {
    const t = table({ spells: [[hit(5)], [hit(5)]], lines: [b('doubled')] });
    expect(hits(t.go(cast(0), cast(1)), 1)).toEqual([5, 5, 5]);
  });
  test('slowburn: burn lasts twice as long', () => {
    const t = table({ spells: [[give('burn', 2)]], lines: [b('slowburn')] });
    t.go(cast(0), end());
    expect(t.d.f[1].st.burn).toBe(2);
    t.go(end(), end());
    expect(t.d.f[1].st.burn).toBe(1);
  });
  test('deepcold: always freezes at 4', () => {
    const t = table({ spells: [[give('frost', 4)]], lines: [b('deepcold')] });
    for (let i = 0; i < 3; i++) { expect(of(t.go(cast(0)), 'freeze')).toHaveLength(1); t.go(end(), end()); }
  });
  test('heldpower: half the power stays', () => {
    const t = table({ spells: [[give('power', 6, 'me')], [hit(1)]], lines: [b('heldpower')] });
    t.go(cast(0), cast(1));
    expect(t.d.f[0].st.power).toBe(3);
  });
  test('freeguard and overflow: cheaper guards, and spilled magic becomes ward', () => {
    const t = table({ lines: [b('freeguard'), b('overflow')], hold: 12 });
    expect(t.d.f[0].magic).toBe(12);
    expect(t.d.f[0].st.ward).toBe(2 * 4);
    t.go(end('door'));
    expect(t.d.f[0].magic).toBe(12 - RULES.guardCost + 1);
  });
});

describe('growing without end', () => {
  test('strength scales damage, ward and healing, and wear carries over', () => {
    const t = table({ spells: [[hit(10)], [give('ward', 10, 'me')]], might: 350 }, { hp: 500, worn: 500 });
    expect(t.d.f[1].hp).toBe(250);
    expect(hits(t.go(cast(0), cast(1)), 1)).toEqual([35]);
    expect(t.d.f[0].st.ward).toBe(35);
  });
  test('an equal duel plays out the same at any strength', () => {
    const r = rng(8);
    for (let i = 0; i < 10; i++) {
      const s = [randomLoadout(r), randomLoadout(r)] as const, big = s.map((l) => ({ ...l, might: 1e6, vigor: 1e6 })) as unknown as readonly [Loadout, Loadout];
      const a = autoplay(s, i, [{ wits: 100, nerve: 0 }, { wits: 100, nerve: 0 }]), z = replay(big, i, a.moves);
      const share = (d: Duel) => d.f.map((f) => Math.round((f.hp / f.max) * 20) / 20);
      share(z.duel).forEach((x, k) => expect(Math.abs(x - share(a.duel)[k]!)).toBeLessThanOrEqual(0.21));
    }
  });
});

describe('fair play', () => {
  const styles = [{ wits: 70, nerve: 60 }, { wits: 30, nerve: 60 }] as const;
  test('the same seed and moves always give the same duel, from any point', () => {
    const r = rng(2);
    for (let i = 0; i < 60; i++) {
      const s = [randomLoadout(r), randomLoadout(r)] as const, a = autoplay(s, i, styles), z = replay(s, i, a.moves);
      expect(z.duel).toEqual(a.duel);
      expect(z.log).toEqual(a.log);
      const half = Math.floor(a.moves.length / 2), part = replay(s, i, a.moves.slice(0, half)).duel, saved = JSON.parse(JSON.stringify(part)) as Duel;
      for (const m of a.moves.slice(half)) act(s, saved, m);
      expect(saved).toEqual(a.duel);
    }
  });
  test('every duel ends, whoever plays it, and health and magic stay in bounds', () => {
    const r = rng(11);
    for (let i = 0; i < 400; i++) {
      const { duel, log } = autoplay([randomLoadout(r), randomLoadout(r)], i, styles);
      expect(duel.winner).not.toBe(null);
      expect(log.at(-1)!.k).toBe('end');
      expect(duel.n).toBeLessThan(60);
      for (const f of duel.f) { expect(f.hp).toBeGreaterThanOrEqual(0); expect(f.hp).toBeLessThanOrEqual(f.max); expect(f.magic).toBeGreaterThanOrEqual(0); expect(f.magic).toBeLessThanOrEqual(f.hold); }
    }
  });
  test('two wizards who only pass are still finished off by the Dark', () => {
    const t = table();
    let n = 0;
    while (t.d.winner === null) { t.go(end()); expect(++n).toBeLessThan(60); }
  });
  test('a bot only makes legal moves, and cannot tell which guard it is facing', () => {
    const r = rng(21);
    for (let i = 0; i < 40; i++) {
      const s = [randomLoadout(r), randomLoadout(r)] as const, { duel } = begin(s, i);
      for (let k = 0; k < 12 && duel.winner === null; k++) {
        const me = duel.turn, picks = (['door', 'mirror', 'snare'] as const).map((g) => { const d = copy(duel); if (d.f[me ? 0 : 1].guard) d.f[me ? 0 : 1].guard = g; return JSON.stringify(choose(s, seenBy(d, me), { wits: 100, nerve: 50 }, rng(i * 100 + k))); });
        expect(new Set(picks).size).toBe(1);
        const a = JSON.parse(picks[0]!) as Action;
        expect(legal(s, duel, a)).toBe(true);
        act(s, duel, a);
      }
    }
  });
  test('thinking helps: a sharp bot beats a muddled one, and going first is worth little', () => {
    const r = rng(5);
    let sharp = 0, first = 0;
    const n = 500;
    for (let i = 0; i < n; i++) {
      const s = [randomLoadout(r), randomLoadout(r)] as const;
      sharp += Number(autoplay(s, i, [{ wits: 100, nerve: 40 }, { wits: 0, nerve: 10 }]).duel.winner === 0);
      const even = autoplay(s, i, [{ wits: 80, nerve: 40 }, { wits: 80, nerve: 40 }]);
      first += Number(of(even.log, 'turn')[0]!.s === even.duel.winner);
    }
    expect(sharp / n).toBeGreaterThan(0.55);
    expect(first / n).toBeGreaterThan(0.42); expect(first / n).toBeLessThan(0.58);
  });
});
