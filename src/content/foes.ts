import { randomLook, type Look } from '../art/you';
import type { Style } from '../sim/bot';
import { pick, rng, shuffle } from '../sim/rng';
import type { Loadout, Rarity } from '../sim/types';
import { charmLine, rollSpec } from './boons';
import { chatFrom, nameFrom } from './names';
import { petFrom } from './pets';
import { RIVALS, type Rival } from './rivals';
import { NATURES, SCHOOL_IDS, SCHOOLS } from './spells';
import { wandFrom } from './wands';

/** Somebody to duel. Made from a seed and a floor, so the same pair always gives the same wizard. */
export interface Foe {
  id: string; name: string; title: string; about: string; hello: string; win: string; lose: string;
  look: Look | null; rival: Rival | null; boss: boolean;
  loadout: Loadout; style: Style;
  /** Their wand, if it is one you could win. */
  prize: { seed: number; rarity: Rarity } | null;
}
/** How much stronger every floor is than the one below it. There is no last floor. */
export const STEP = 1.1;
export const strengthAt = (floor: number): number => Math.max(1, Math.round(64 * Math.pow(STEP, floor - 1)));

const PLANS: Record<string, string> = { candle: 'fire', frost: 'frost', moss: 'thorns', ink: 'ink', moth: 'moths', burrow: 'burrows', grave: 'graves' };

export function foeAt(floor: number, seed: number, boss: boolean, rivalId: string | null): Foe {
  const r = rng(seed), power = Math.round(strengthAt(floor) * (boss ? 1.12 : 1));
  const style: Style = { wits: Math.min(100, 10 + floor * 5 + (boss ? 15 : 0)), nerve: Math.min(60, floor * 6) + pick(r, 15) };
  const charms = Array.from({ length: Math.min(6, Math.floor(floor / 7)) }, () => charmLine(rollSpec(r, 24)));
  const rival = rivalId ? RIVALS.find((x) => x.id === rivalId) ?? null : null;
  if (rival) return { ...rival, look: null, rival, boss: true, style, prize: null, loadout: { ...rival.loadout, might: power, vigor: power, charms } };
  const natures = Object.keys(NATURES), nature = NATURES[natures[pick(r, natures.length)]!]!;
  // Most wizards bring the school they were born to.
  const rest = shuffle(r, SCHOOL_IDS.filter((x) => x !== nature.id)), ids = pick(r, 5) ? [nature.id, rest[0]!, rest[1]!] : [rest[0]!, rest[1]!, rest[2]!];
  const luck = pick(r, 100) + Math.min(40, floor), rarity = boss || luck > 105 ? 'singular' : luck > 70 ? 'strange' : 'plain';
  const seed_ = r();
  return {
    id: `w${seed.toString(36)}`, name: nameFrom(r), title: `a wizard of ${PLANS[ids[0]!]!}, ${PLANS[ids[1]!]!} and ${PLANS[ids[2]!]!}`, ...chatFrom(r), look: randomLook(r), rival: null, boss, style, prize: { seed: seed_, rarity },
    loadout: { nature, wand: wandFrom(seed_, rarity), pet: petFrom(r(), rarity === 'plain' ? 'plain' : 'strange'), schools: [SCHOOLS[ids[0]!]!, SCHOOLS[ids[1]!]!, SCHOOLS[ids[2]!]!], might: power, vigor: power, charms },
  };
}
