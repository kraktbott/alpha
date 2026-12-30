import { describe, expect, it } from 'vitest';
import { drawAppIcon, drawFrame, drawNature } from '../src/art/frames';
import { drawNumber } from '../src/art/numbers';
import type { Paint } from '../src/art/paint';
import { drawPet } from '../src/art/pets';
import { drawIcon, drawMark } from '../src/art/things';
import { drawWand, lookOf } from '../src/art/wand';
import { drawWizard, POSES } from '../src/art/wizards';
import { drawYou, randomLook } from '../src/art/you';
import { boonText, charmLine, rollBoons, rollSpec } from '../src/content/boons';
import { foeAt, strengthAt } from '../src/content/foes';
import { petFrom, SPECIES } from '../src/content/pets';
import { RIVALS } from '../src/content/rivals';
import { FIRST_SCHOOLS, GUARD, NATURES, SCHOOL_IDS, SCHOOLS, SPELLS } from '../src/content/spells';
import { FLAMES, rollRarity, TWISTS, wandFrom } from '../src/content/wands';
import { autoplay } from '../src/sim/play';
import { report } from '../src/sim/report';
import { rng } from '../src/sim/rng';
import type { Effect, Line } from '../src/sim/types';
import { fromThem, scaleText, short } from '../src/ui/words';
import { randomLoadout } from '../tools/balance';

const filled = (p: Paint) => { const d = p.rgba(); let n = 0; for (let i = 3; i < d.length; i += 4) n += Number(d[i]! > 0); return n / (p.w * p.h); };

describe('art', () => {
  it('draws every spell, guard, mark, nature, rival, frame and number', () => {
    for (const id of [...Object.keys(SPELLS), ...Object.keys(GUARD)]) expect(filled(drawIcon(id)), id).toBeGreaterThan(0.15);
    for (const id of ['burn', 'frost', 'hex', 'ward', 'power', 'thorns', 'magic', 'ends']) expect(filled(drawMark(id)), id).toBeGreaterThan(0.2);
    for (const id of [...Object.keys(NATURES), ...SCHOOL_IDS]) expect(filled(drawNature(id)), id).toBeGreaterThan(0.15);
    for (const r of RIVALS) for (const pose of POSES) expect(filled(drawWizard(r.id, pose)), r.id).toBeGreaterThan(0.2);
    expect(filled(drawFrame('panel'))).toBeGreaterThan(0.9);
    expect(filled(drawAppIcon())).toBe(1);
    expect(filled(drawNumber('+1234567890', '#ffffff'))).toBeGreaterThan(0.4);
  });
  it('draws any wizard, wand and pet that can exist', () => {
    const r = rng(4);
    for (let i = 0; i < 60; i++) {
      const w = wandFrom(r(), i % 3 ? 'strange' : 'singular'), l = lookOf(w.parts, w.rarity), p = petFrom(r(), i % 2 ? 'plain' : 'singular');
      expect(filled(drawWand(l, i % 4))).toBeGreaterThan(0.05);
      expect(filled(drawYou(randomLook(r), l, POSES[i % POSES.length]!))).toBeGreaterThan(0.2);
      expect(filled(drawPet(p.species, p.look, i % 4))).toBeGreaterThan(0.2);
    }
  });
});

const numbers = (es: readonly Effect[]): number[] => es.flatMap((e) => ['cleanse', 'repeat', 'previous', 'unguard'].includes(e.do) ? [] : e.do === 'act' ? (e.times ? [e.times] : []) : e.do === 'hit' ? [e.n, ...(e.times ? [e.times] : []), ...(e.per ? [e.per.n] : [])] : 'n' in e ? [e.n] : []);
const says = (text: string, ns: number[]) => ns.forEach((n) => expect(text.match(/\d+/g)?.map(Number) ?? [], text).toContain(n));
const lineSays = (l: Line) => { if (l.passive) says(l.text, [...numbers(l.passive.effects), ...(l.passive.every ? [l.passive.every] : [])]); };

describe('words', () => {
  it('states every number a rule uses', () => {
    for (const s of Object.values(SPELLS)) says(s.text, numbers(s.effects));
    for (const n of Object.values(NATURES)) lineSays(n.line);
    for (const s of Object.values(SPECIES)) { says(s.act.text, numbers(s.act.effects)); says(s.trick.text, numbers(s.trick.effects)); }
    for (const r of RIVALS) [...r.loadout.wand.lines, ...r.loadout.pet.lines].forEach(lineSays);
    const r = rng(6);
    for (let i = 0; i < 400; i++) { wandFrom(r(), 'strange').lines.forEach(lineSays); lineSays(charmLine(rollSpec(r, 8 + (i % 40)))); }
  });
  it('shows damage, ward and healing as strong as the wizard really is', () => {
    expect(scaleText('Hit for 10, plus 3 for each {burn} on the foe.', 250)).toBe('Hit for 25, plus 8 for each {burn} on the foe.');
    expect(scaleText('Give the foe 2 {hex}, then hit 2 times, for 4 each.', 200)).toBe('Give the foe 2 {hex}, then hit 2 times, for 8 each.');
    expect(scaleText('Hit for 38, plus 1 for each {ward} you have.', 200)).toBe('Hit for 76, plus 1 for each {ward} you have.');
    expect(scaleText('Gain 10 {ward} and 3 {thorns}.', 300)).toBe('Gain 30 {ward} and 3 {thorns}.');
    expect(scaleText('Lose 18 health and gain 2 {magic}.', 150)).toBe('Lose 27 health and gain 2 {magic}.');
  });
  it('turns a spell around for the one it is aimed at', () => {
    expect(fromThem(SPELLS.lake!.text)).toBe('Hits for 38, plus 4 for each {frost} on you.');
    expect(fromThem(SPELLS.gate!.text)).toBe('Hits for 38, plus 1 for each {ward} they have.');
    expect(fromThem(SPELLS.shovel!.text)).toBe('Hits for 13, heals 4, and takes 1 {magic} from you.');
    expect(fromThem(SPELLS.whistle!.text)).toBe('Their pet acts right away.');
    for (const s of Object.values(SPELLS)) expect(fromThem(s.text)).not.toMatch(/the foe|\byour\b/i);
  });
  it('keeps numbers of any size short enough for a phone', () => {
    expect([950, 9999, 12345, 123456, 4560000, 7.2e12].map(short)).toEqual(['950', '9999', '12.3k', '123k', '4.5m', '7.2t']);
    for (let n = 1; n < 1e60; n *= 7.3) expect(short(Math.round(n)).length).toBeLessThanOrEqual(6);
  });
});

describe('wands and pets', () => {
  it('grow from a seed, always the same, and hardly ever alike', () => {
    expect(wandFrom(7, 'strange')).toEqual(wandFrom(7, 'strange'));
    expect(petFrom(7, 'plain')).toEqual(petFrom(7, 'plain'));
    const r = rng(1), seen = new Set(Array.from({ length: 3000 }, () => { const w = wandFrom(r(), 'strange'); return w.stem + w.lines.map((l) => l.text).join() + w.parts.look; }));
    expect(seen.size).toBeGreaterThan(2990);
  });
  it('uses every flame and twist, and makes rare things rare but reachable', () => {
    const r = rng(3), flames = new Set<string>(), twists = new Set<string>();
    for (let i = 0; i < 400; i++) { const w = wandFrom(r(), 'singular'); flames.add(w.parts.flame.id); twists.add(w.parts.twist!.bend); }
    expect(flames.size).toBe(FLAMES.length); expect(twists.size).toBe(TWISTS.length);
    const n = 4000, count = { plain: 0, strange: 0, singular: 0 };
    for (let i = 0; i < n; i++) count[rollRarity(r, 0)]++;
    expect(count.singular / n).toBeGreaterThan(0.025); expect(count.singular / n).toBeLessThan(0.06);
    expect(rollRarity(r, 20)).toBe('singular');
  });
});

describe('schools', () => {
  it('each offers a cheap, a medium and an expensive spell, and every nature starts with three', () => {
    for (const s of Object.values(SCHOOLS)) { const [a, b, c] = s.spells.map((x) => x.cost) as [number, number, number]; expect(a).toBeLessThanOrEqual(1); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThanOrEqual(5); expect(c).toBeGreaterThan(b); }
    for (const n of Object.keys(NATURES)) { const f = FIRST_SCHOOLS[n]!; expect(new Set(f).size).toBe(3); expect(f[0]).toBe(n); f.forEach((s) => expect(SCHOOLS[s]).toBeDefined()); }
  });
});

describe('strangers on the hill', () => {
  it('are always the same for the same seed, and nearly always different otherwise', () => {
    expect(foeAt(5, 9, false, null)).toEqual(foeAt(5, 9, false, null));
    const names = new Set(Array.from({ length: 300 }, (_, i) => { const f = foeAt(5, i * 977 + 1, false, null); return f.name + f.loadout.schools.map((s) => s.id).join() + JSON.stringify(f.look); }));
    expect(names.size).toBe(300);
  });
  it('get stronger and sharper forever', () => {
    for (let f = 1; f < 200; f++) expect(strengthAt(f + 1)).toBeGreaterThan(strengthAt(f));
    expect(foeAt(30, 1, false, null).style.wits).toBeGreaterThan(foeAt(2, 1, false, null).style.wits);
    for (const r of RIVALS) { const f = foeAt(10, 1, true, r.id); expect(f.name).toBe(r.name); expect(f.loadout.might).toBeGreaterThan(strengthAt(10)); }
  });
});

describe('rewards along a climb', () => {
  it('are always three different things', () => {
    const r = rng(2);
    for (let i = 0; i < 300; i++) { const b = rollBoons(r, i % 30, 100 + (i % 9) * 100); expect(b).toHaveLength(3); expect(new Set(b.map(boonText)).size).toBe(3); }
  });
});

describe('the story after a duel', () => {
  it('always explains itself, and offers an idea after a loss', () => {
    const r = rng(12), tips = new Set<string>();
    for (let i = 0; i < 250; i++) {
      const s = [randomLoadout(r), randomLoadout(r)] as const, { duel, log } = autoplay(s, i, [{ wits: 40, nerve: 30 }, { wits: 80, nerve: 50 }]), rep = report(s, log, duel.winner!);
      expect(rep.won).toBe(duel.winner === 0);
      expect(rep.why).toMatch(/\d+%/);
      expect(rep.causes.length).toBeGreaterThan(0);
      expect(rep.why + rep.tip + rep.combo.names.join()).not.toMatch(/undefined|NaN/);
      if (rep.won) expect(rep.tip).toBe(''); else { expect(rep.tip.length).toBeGreaterThan(20); tips.add(rep.tip); }
    }
    expect(tips.size).toBeGreaterThan(5);
  });
});
