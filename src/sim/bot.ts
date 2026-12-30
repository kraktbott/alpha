import { act, blocked, copy, guardCost, other, RULES, scaled, spellAt, type Duel } from './duel';
import type { Rng } from './rng';
import { GUARDS, type Action, type GuardId, type Loadout, type Side } from './types';

/** How a wizard plays. `wits` runs from 0 (muddled) to 100 (sharp). `nerve` is how much they gamble on guards. */
export interface Style { wits: number; nerve: number }

/** How good things look for `s`, in points of plain health. */
function worth(sides: readonly [Loadout, Loadout], d: Duel, s: Side): number {
  const side = (x: Side): number => {
    const f = d.f[x], foe = d.f[other(x)], m = f.might / 100, fm = foe.might / 100;
    const hp = f.hp;
    let v = hp + 26 * m * Math.min(0, hp / f.max - 0.3);
    v += f.st.ward * 0.6;
    v -= ((f.st.burn * (f.st.burn + 1)) / 2) * fm * 0.8;
    v -= f.st.hex * 4 * fm;
    v -= (f.frozen ? 9 : (f.st.frost / f.freezeAt) * 8) * fm;
    v += f.st.power * 2.2 * m;
    v += f.st.thorns * 2.5 * fm;
    // Saved magic is worth something, but only up to what can be spent.
    v += Math.min(f.magic, f.hold - f.flow) * 4.4 * m;
    v += Math.max(0, f.magic - (f.hold - f.flow)) * 0.6 * m;
    v -= f.rest * 2.4 * m;
    return v;
  };
  if (d.winner !== null) return d.winner === s ? 1e9 : -1e9;
  void sides;
  return side(s) - side(other(s));
}

/** What one side could plausibly do to the other next turn, for choosing a guard. */
function threat(sides: readonly [Loadout, Loadout], d: Duel, s: Side): { big: number; many: number; total: number } {
  const f = d.f[s], magic = Math.min(f.hold, f.magic + (f.frozen ? Math.floor(f.flow / 2) : f.flow)), l = sides[s];
  const costs = Array.from({ length: 9 }, (_, i) => spellAt(l, i).cost);
  const big = magic >= RULES.mirrorFrom && !f.frozen ? 1 : 0;
  const cheap = costs.filter((c) => c <= 3).length;
  const many = f.frozen ? 0 : magic >= 4 && cheap >= 2 ? 1 : magic >= 2 ? 0.6 : 0;
  return { big, many, total: scaled(magic * 4, f.might) };
}

const BELIEF: Record<GuardId, number> = { door: 0.4, mirror: 0.3, snare: 0.3 };

/** Decides one action. Give it only what this side is allowed to see (`seenBy`). */
export function choose(sides: readonly [Loadout, Loadout], d: Duel, style: Style, r: Rng): Action {
  const s = d.turn, me = d.f[s], foe = d.f[other(s)];
  const noise = (100 - style.wits) * 0.13 * (me.might / 100);
  const guess = (a: Action): number => {
    // An unknown guard could be any of the three, so weigh up all of them. A muddled wizard forgets it is there.
    const hidden = foe.guard === 'unknown', minds = hidden && style.wits >= 25;
    let v = 0;
    for (const g of minds ? GUARDS : [null]) {
      const t = copy(d);
      if (hidden) t.f[other(s)].guard = g;
      act(sides, t, a);
      v += worth(sides, t, s) * (g ? BELIEF[g] : 1);
    }
    return v + ((r() % 1000) / 500 - 1) * noise;
  };
  let best: Action | null = null, top = worth(sides, d, s) + 0.5 * (me.might / 100);
  const consider = (a: Action) => { const v = guess(a); if (v > top) { top = v; best = a; } };
  if (me.rest === 0) consider({ do: 'trick' });
  for (let slot = 0; slot < 9; slot++) if (blocked(sides, d, slot) === null) {
    consider({ do: 'cast', slot });
    // Encore needs something to repeat, and set-ups need a follow-up, so look one spell further when sharp.
    if (style.wits >= 50 && spellAt(sides[s], slot).cost <= 3) {
      const t = copy(d);
      if (t.f[other(s)].guard === 'unknown') t.f[other(s)].guard = null;
      act(sides, t, { do: 'cast', slot });
      if (t.winner !== null) continue;
      for (let next = 0; next < 9; next++) if (blocked(sides, t, next) === null) {
        const u = copy(t);
        act(sides, u, { do: 'cast', slot: next });
        const v = worth(sides, u, s) + ((r() % 1000) / 500 - 1) * noise - (foe.guard ? 4 * (me.might / 100) : 0);
        if (v > top) { top = v; best = { do: 'cast', slot }; }
      }
    }
  }
  if (best) return best;

  // Nothing more worth casting: end the turn, perhaps behind a guard.
  if (me.magic >= guardCost(me)) {
    const t = threat(sides, d, other(s)), free = guardCost(me) === 0;
    // Keep saving if a guard would put a big spell out of reach next turn.
    const saving = me.magic + me.flow >= 6 && me.magic - guardCost(me) + me.flow < 6;
    const chance = free ? 100 : style.nerve * (saving ? 0.45 : 1) + (me.hp < me.max * 0.35 ? 20 : 0);
    if (r() % 100 < chance) {
      const w: Record<GuardId, number> = { door: 30 + (t.big ? 10 : 0), mirror: t.big * 45, snare: t.many * 40 };
      let n = r() % Math.max(1, Math.round(w.door + w.mirror + w.snare));
      for (const g of GUARDS) { if (n < w[g]) return { do: 'end', guard: g }; n -= w[g]; }
    }
  }
  return { do: 'end' };
}
