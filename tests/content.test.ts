import { describe, expect, it } from 'vitest';
import { drawAppIcon, drawFrame, drawNature } from '../src/art/frames';
import { drawNumber } from '../src/art/numbers';
import type { Paint } from '../src/art/paint';
import { drawPet } from '../src/art/pets';
import { drawIcon } from '../src/art/things';
import { drawWand, lookOf } from '../src/art/wand';
import { drawWizard, POSES } from '../src/art/wizards';
import { drawYou, randomLook } from '../src/art/you';
import { partners, spellNode } from '../src/content/links';
import { petFrom } from '../src/content/pets';
import { FIRST_BOOKS, FIRST_SPELLS, RIVALS } from '../src/content/rivals';
import { FIRST_NATURES, NATURES, SPELLS } from '../src/content/spells';
import { wandFrom } from '../src/content/wands';
import { duel } from '../src/sim/duel';
import { report } from '../src/sim/report';
import { rng } from '../src/sim/rng';
import type { Loadout } from '../src/sim/types';

const filled = (p: Paint) => { const d = p.rgba(); let n = 0; for (let i = 3; i < d.length; i += 4) n += Number(d[i]! > 0); return n / (p.w * p.h); };
const mine = (i: number, nature: string, book: readonly string[]): Loadout => ({ nature: NATURES[nature]!, wand: wandFrom(i * 13 + 1, 'plain'), pet: petFrom(i + 1, 'plain'), spells: [SPELLS[book[0]!]!, SPELLS[book[1]!]!, SPELLS[book[2]!]!] });

describe('art', () => {
  it('draws every spell, nature, rival, frame and number', () => {
    for (const id of Object.keys(SPELLS)) expect(filled(drawIcon(id)), id).toBeGreaterThan(0.15);
    for (const id of Object.keys(NATURES)) expect(filled(drawNature(id)), id).toBeGreaterThan(0.15);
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
describe('first steps', () => {
  it('gives every first nature a legal book that beats the first rival nearly always', () => {
    for (const n of FIRST_NATURES) {
      const b = FIRST_BOOKS[n]!;
      expect(new Set(b).size).toBe(3);
      expect(b.every((s) => (FIRST_SPELLS as readonly string[]).includes(s))).toBe(true);
      let won = 0;
      for (let i = 0; i < 40; i++) won += Number(duel([mine(i, n, b), RIVALS[0]!.loadout], i).winner === 0);
      expect(won, n).toBeGreaterThanOrEqual(36);
    }
  });
  it('points out pieces that set each other off', () => {
    expect(partners(spellNode(SPELLS.tallow!), mine(1, 'candle', ['tallow', 'snuff', 'hedge']))).toEqual(expect.arrayContaining(['your Candle nature', SPELLS.snuff!.name]));
  });
});
describe('the story after a duel', () => {
  it('always explains itself, and offers an idea after a loss', () => {
    let lost = 0;
    for (let i = 0; i < 60; i++) for (const r of RIVALS) {
      const s = [mine(i, FIRST_NATURES[i % 6]!, ['tallow', 'moon', 'hedge']), r.loadout] as const, res = duel(s, i), rep = report(s, res);
      expect(rep.why).toMatch(/\d+%/);
      expect(rep.why + rep.tip).not.toMatch(/undefined|NaN/);
      if (rep.won) expect(rep.tip).toBe(''); else { lost++; expect(rep.tip.length).toBeGreaterThan(20); }
      if (rep.won) expect(rep.combo.mine).toBe(true);
    }
    expect(lost).toBeGreaterThan(20);
  });
});
