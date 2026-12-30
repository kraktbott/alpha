import { beforeEach, describe, expect, it } from 'vitest';
import { ROOMS } from '../src/content/rooms';
import { choose } from '../src/sim/bot';
import { act, seenBy } from '../src/sim/duel';
import { rng } from '../src/sim/rng';
import { answer, BOSS_EVERY, buy, costOf, floorOf, foeOf, GROWS_EVERY, isBoss, levelFrom, myLoadout, power, resume, roomLevel, settle, startClimb, startFloor, takeBoon } from '../src/state/climb';
import { fresh, newWand, repair, save, use, type Climb } from '../src/state/save';

const newcomer = (seed = 1, more: object = {}) => use(repair({ ...fresh(), nature: 'moss', known: [], schools: [], made: true, wands: [newWand(seed, 'plain')], pets: [{ seed, rarity: 'plain', species: 'soot', wins: 0 }], ...more }));
beforeEach(() => newcomer());

/** Plays the current duel to its end the way the app does. */
function duel(c: Climb, wits = 80) {
  const foe = foeOf(c), { sides, duel: d } = resume(c, foe), r = rng(4);
  c.stage = 'duel';
  while (d.winner === null) { const a = d.turn ? answer(c, foe, sides, d) : choose(sides, seenBy(d, 0), { wits, nerve: 40 }, r); c.moves.push(a); act(sides, d, a); }
  return { foe, d };
}
/** A climb against pushovers, for checking what winning does. */
const strong = () => { save.level = 60; const c = startClimb(5); c.start = 1; return c; };

describe('a climb', () => {
  it('meets somebody new each time, with a boss every fifth duel', () => {
    const c = strong(), met = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const { foe } = duel(c);
      met.add(foe.name + foe.loadout.wand.key);
      expect(foe.boss).toBe((i + 1) % BOSS_EVERY === 0);
      expect(foe.boss).toBe(foe.rival !== null);
      expect(settle(c, foe)).not.toBe(null);
      expect(c.stage === 'chest').toBe(foe.boss || c.drop !== null);
      expect(c.offers).toHaveLength(3);
      takeBoon(c, c.offers[0]!);
      expect(c.stage).toBe('ready');
    }
    expect(met.size).toBe(12); expect(c.won).toBe(12); expect(save.best).toBe(12);
  });
  it('resumes a half-played duel exactly, and the bot does not change its mind', () => {
    const c = startClimb(77), foe = foeOf(c);
    const { d } = duel(c), all = [...c.moves];
    for (const cut of [1, Math.floor(all.length / 2), all.length - 1]) {
      const again: Climb = JSON.parse(JSON.stringify({ ...c, moves: all.slice(0, cut) }));
      const { duel: half, sides } = resume(again, foe);
      for (const m of all.slice(cut)) { if (half.turn === 1) expect(answer(again, foe, sides, half)).toEqual(m); again.moves.push(m); act(sides, half, m); }
      expect(half).toEqual(d);
    }
  });
  it('ends with a loss, but everything found is kept', () => {
    save.ends = 30;
    const c = startClimb(5); c.start = 40;
    const { foe, d } = duel(c);
    expect(d.winner).toBe(1);
    expect(settle(c, foe)).toBe(null);
    expect(save.climb).toBe(null); expect(save.ends).toBe(30); expect(save.wands).toHaveLength(1); expect(save.wins).toBe(0);
  });
  it('carries wounds from duel to duel', () => {
    const c = strong(), { foe, d } = duel(c), left = d.f[0].hp / d.f[0].max;
    settle(c, foe);
    expect(c.worn / 1000).toBeGreaterThanOrEqual(left - 0.001); expect(c.worn).toBeLessThanOrEqual(1000);
    c.worn = 500;
    expect(resume(c, foeOf(c)).sides[0].worn).toBe(500);
  });
  it('gives a boon that lasts the climb and no longer', () => {
    const c = startClimb(5), before = myLoadout(c).might;
    takeBoon(c, { id: 'sharp' }); takeBoon(c, { id: 'spring' }); takeBoon(c, { id: 'charm', charm: { when: 'cast', then: 'ward', budget: 20 }, name: 1 });
    expect(myLoadout(c).might).toBeGreaterThan(before); expect(myLoadout(c).extraFlow).toBe(1); expect(myLoadout(c).charms).toHaveLength(1);
    expect(myLoadout(startClimb(6))).toMatchObject({ might: before, extraFlow: 0, charms: [] });
  });
});

describe('getting better and better', () => {
  it('teaches new schools with the first levels', () => {
    const c = strong(); save.level = 1; save.rooms = { library: 40, hearth: 40 };
    let n = 0;
    while (save.known.length < 7 && n++ < 40) { const { foe } = duel(c); settle(c, foe); takeBoon(c, c.offers[0]!); }
    expect(save.known).toHaveLength(7); expect(n).toBeLessThan(25);
  });
  it('lets the bonded wand learn from what you cast', () => {
    newcomer(3, { schools: ['moth', 'candle', 'frost'], known: ['moth', 'candle', 'frost'] });
    const c = strong(), own = save.wands[0]!;
    while (levelFrom(own.wins).level < GROWS_EVERY) { const { foe } = duel(c); settle(c, foe); takeBoon(c, c.offers[0]!); }
    expect(own.grown).toHaveLength(1);
    expect(['hex', 'burn', 'frost']).toContain(own.grown[0]!.then);
    expect(myLoadout(null).wand.lines).toHaveLength(3);
  });
  it('sells rooms for candle ends, dearer each time, and only when you can pay', () => {
    const hearth = ROOMS.find((r) => r.id === 'hearth')!, before = power(), price = costOf(hearth);
    expect(buy(hearth)).toBe(false);
    save.ends = price + 1;
    expect(buy(hearth)).toBe(true);
    expect(save.ends).toBe(1); expect(costOf(hearth)).toBeGreaterThan(price); expect(power()).toBeGreaterThan(before);
  });
  it('gives a room two free levels when its resident moves in', () => {
    const c = strong();
    for (let i = 0; i < 4; i++) { const { foe } = duel(c); settle(c, foe); takeBoon(c, c.offers[0]!); }
    expect(isBoss(c)).toBe(true);
    const { foe } = duel(c), got = settle(c, foe)!;
    expect(got.movedIn).toBe(foe.rival!.id); expect(save.residents).toEqual([foe.rival!.id]);
    expect(roomLevel(ROOMS.find((r) => r.resident === foe.rival!.id)!.id)).toBe(2);
  });
  it('starts later climbs higher, never past your strength', () => {
    expect(startFloor()).toBe(1);
    save.level = 40;
    const high = startFloor();
    expect(high).toBeGreaterThan(5);
    const c = startClimb(2);
    expect(floorOf(c)).toBe(high);
    expect(foeOf(c).loadout.might).toBeLessThan(power());
  });
  it('gives any newcomer a fair first duel, whatever nature they pick', () => {
    let won = 0, n = 0;
    for (const nature of ['candle', 'frost', 'moss', 'ink', 'moth', 'burrow', 'grave']) for (let i = 0; i < 14; i++) {
      newcomer(i * 31 + 1, { nature }); const c = startClimb(i * 7 + 2), { d } = duel(c, 30); n++; won += Number(d.winner === 0);
    }
    expect(won / n).toBeGreaterThan(0.85);
  });
});
