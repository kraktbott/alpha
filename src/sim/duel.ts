import { pick, rng } from './rng';
import type { Action, Bend, Cause, Effect, Ev, GuardId, Line, Loadout, Side, Spell, Status, Target } from './types';
import { STATUSES } from './types';

export const RULES = {
  /** Frost needed to freeze. Each freeze raises it for that wizard. */
  freezeAt: 5, freezeStep: 2,
  /** Any one line of magic can answer this many times in a turn. This bounds every chain. */
  echoes: 2,
  guardCost: 2,
  /** A mirror only catches spells that cost at least this much. */
  mirrorFrom: 5,
  /** After this many turns the Dark leans in, and takes more health every turn. Every duel ends. */
  darkAt: 20,
  /** Whoever goes second begins with this much more magic. */
  second: 3,
  /** Health left by the bend `stay`, out of 100. */
  stay: 5,
} as const;

export interface Fighter {
  hp: number; max: number; might: number;
  magic: number; hold: number; flow: number;
  st: Record<Status, number>;
  freezeAt: number; frozen: boolean; burnTurns: number;
  /** 'unknown' only ever appears in what the other player is allowed to see. */
  guard: GuardId | 'unknown' | null;
  bends: Bend[];
  /** Turns until the pet will do its trick again. */
  rest: number;
  /** Slots cast this turn, in order. */
  cast: number[];
}
/** The whole state of a duel: plain data, so it can be copied, saved, or sent to another player. */
export interface Duel {
  f: [Fighter, Fighter]; turn: Side; n: number; combo: number; winner: Side | null;
  /** Random numbers drawn so far. */
  seed: number;
  seen: number[]; used: number[];
  /** The guard now up is a door that has already shown itself. */
  doorShown: boolean;
}
interface Watcher { line: Line; by: Cause; side: Side }
const other = (s: Side): Side => (s === 0 ? 1 : 0);

export const spellAt = (l: Loadout, slot: number): Spell => l.schools[Math.floor(slot / 3)]!.spells[slot % 3]!;
export const scaled = (n: number, might: number): number => Math.max(1, Math.round((n * might) / 100));

const watcherCache = new WeakMap<Loadout, Watcher[][]>();
function watchersOf(l: Loadout, side: Side): Watcher[] {
  let both = watcherCache.get(l);
  if (!both) watcherCache.set(l, (both = []));
  return (both[side] ??= [
    { line: l.nature.line, by: { kind: 'nature', side, line: 0 } as Cause, side },
    ...l.wand.lines.map((line, i) => ({ line, by: { kind: 'wand', side, line: i } as Cause, side })),
    ...l.pet.lines.map((line, i) => ({ line, by: { kind: 'pet', side, line: i } as Cause, side })),
    ...l.charms.map((line, i) => ({ line, by: { kind: 'charm', side, line: i } as Cause, side })),
  ]);
}

/** Runs one step of a duel. Everything a duel can do goes through `begin` and `act`, so replays and live duels need only the seed and the actions. */
class Step {
  readonly log: Ev[] = [];
  private queue: { i: number; spell: number | null }[] = [];
  private readonly watchers: Watcher[];
  private halved = false;
  constructor(readonly sides: readonly [Loadout, Loadout], readonly d: Duel) { this.watchers = [...watchersOf(sides[0], 0), ...watchersOf(sides[1], 1)]; }

  private over(): boolean { return this.d.winner !== null; }
  private bend(s: Side, b: Bend): boolean { return this.d.f[s].bends.includes(b); }

  happen(on: 'start' | 'guard' | 'cast' | 'hurt' | 'freeze' | 'gain', who: Side, extra: { pet?: boolean; status?: Status; burn?: boolean; spell?: number } = {}): void {
    this.watchers.forEach((w, i) => {
      const p = w.line.passive;
      if (!p || p.when.on !== on) return;
      const t = p.when, mine = w.side === who;
      if (t.on === 'guard') { if (!mine) return; } else if (t.on !== 'start') {
        if (t.who === 'pet' ? !(mine && extra.pet) : extra.pet || (t.who === 'me') !== mine) return;
        if (t.on === 'gain' && !(typeof t.status === 'string' ? t.status === extra.status : t.status.includes(extra.status!))) return;
        if (t.on === 'hurt' && t.by === 'burn' && !extra.burn) return;
      }
      if (p.every) { this.d.seen[i] = (this.d.seen[i] ?? 0) + 1; if (this.d.seen[i]! % p.every !== 0) return; }
      if ((this.d.used[i] ?? 0) >= RULES.echoes) return;
      this.d.used[i] = (this.d.used[i] ?? 0) + 1;
      this.queue.push({ i, spell: extra.spell ?? null });
    });
  }

  private hurt(s: Side, n: number, by: Cause): void {
    const f = this.d.f[s];
    if (this.over() || n <= 0) return;
    const pierce = by.kind === 'burn' || by.kind === 'dark', halved = this.halved && by.kind === 'spell';
    if (halved) n = Math.max(1, Math.floor(n / 2));
    const soaked = pierce ? 0 : Math.min(f.st.ward, n);
    f.st.ward -= soaked;
    f.hp = Math.max(0, f.hp - (n - soaked));
    this.log.push({ k: 'hit', by, to: s, n: n - soaked, soaked, hp: f.hp, ward: f.st.ward, halved });
    if (f.hp > 0) { if (n > soaked) this.happen('hurt', s, { burn: by.kind === 'burn' }); return; }
    if (this.bend(s, 'stay')) {
      f.bends = f.bends.filter((b) => b !== 'stay');
      f.hp = Math.max(1, Math.round((f.max * RULES.stay) / 100));
      this.log.push({ k: 'stay', s, hp: f.hp });
      return;
    }
    this.log.push({ k: 'fall', s, by });
    this.d.winner = other(s);
  }

  private give(s: Side, status: Status, n: number, by: Cause): void {
    const f = this.d.f[s];
    f.st[status] += n;
    this.log.push({ k: 'give', by, to: s, status, n, total: f.st[status] });
    this.happen('gain', s, { status });
    const need = this.bend(other(s), 'deepcold') ? RULES.freezeAt - 1 : f.freezeAt;
    if (status === 'frost' && !f.frozen && f.st.frost >= need) {
      f.st.frost -= need;
      f.freezeAt += RULES.freezeStep;
      f.frozen = true;
      this.log.push({ k: 'freeze', to: s, total: f.st.frost });
      this.happen('freeze', s);
    }
  }
  private fade(s: Side, status: Status, total: number): void {
    const f = this.d.f[s];
    if (f.st[status] === total) return;
    f.st[status] = total;
    this.log.push({ k: 'fade', to: s, status, total });
  }
  gainMagic(s: Side, n: number, by: Cause | null): void {
    const f = this.d.f[s], room = f.hold - f.magic, got = Math.min(room, n);
    if (got > 0) { f.magic += got; this.log.push({ k: 'magic', by, to: s, n: got, magic: f.magic }); }
    if (n > got && this.bend(s, 'overflow')) this.give(s, 'ward', scaled((n - got) * 4, f.might), by ?? { kind: 'wand', side: s, line: 0 });
  }

  private apply(e: Effect, by: Cause, side: Side, spell: number | null): void {
    const me = this.d.f[side], foeSide = other(side), foe = this.d.f[foeSide];
    switch (e.do) {
      case 'hit': {
        const own = by.kind === 'spell';
        let n = e.n + (own ? me.st.power : 0);
        if (e.per) {
          const on: Side = e.per.on === 'me' ? side : foeSide, had = this.d.f[on].st[e.per.status];
          // Ward is already counted in the owner's strength, so take that back out before multiplying again.
          n += e.per.status === 'ward' ? Math.floor((had * e.per.n * 100) / this.d.f[on].might) : had * e.per.n;
          if (e.per.spend) this.fade(on, e.per.status, 0);
        }
        for (let i = 0; i < (e.times ?? 1) && !this.over(); i++) {
          const thorns = foe.st.thorns;
          this.hurt(foeSide, scaled(n + (own ? foe.st.hex : 0), me.might), by);
          // Thorns answer spells only. Reactions and pets are safe from them.
          if (own && thorns && !this.over()) this.hurt(side, scaled(thorns, foe.might), { kind: 'thorns' });
        }
        return;
      }
      case 'give': this.give(e.to === 'me' ? side : foeSide, e.status, e.status === 'ward' ? scaled(e.n, me.might) : e.n, by); return;
      case 'heal': {
        const n = Math.min(scaled(e.n, me.might), me.max - me.hp);
        if (n > 0) { me.hp += n; this.log.push({ k: 'heal', by, to: side, n, hp: me.hp }); }
        return;
      }
      case 'magic': this.gainMagic(side, e.n, by); return;
      case 'drain': {
        const n = Math.min(foe.magic, e.n);
        if (n > 0) { foe.magic -= n; this.log.push({ k: 'magic', by, to: foeSide, n: -n, magic: foe.magic }); }
        return;
      }
      case 'pay': {
        const n = Math.min(scaled(e.n, me.might), me.hp - 1);
        if (n > 0) { me.hp -= n; this.log.push({ k: 'pay', s: side, n, hp: me.hp }); }
        return;
      }
      case 'cleanse': for (const s of ['burn', 'frost', 'hex'] as const) this.fade(side, s, 0); return;
      case 'act': for (let i = 0; i < (e.times ?? 1); i++) this.petActs(side); return;
      case 'repeat': if (spell !== null) this.spell(side, spell, true); return;
      case 'previous': {
        const prev = me.cast.slice(0, -1).reverse().find((s) => !spellAt(this.sides[side], s).effects.some((x) => x.do === 'previous'));
        if (prev !== undefined) this.spell(side, prev, true);
        return;
      }
      case 'unguard': if (foe.guard) { this.log.push({ k: 'unguard', s: foeSide, guard: foe.guard === 'unknown' ? null : foe.guard }); foe.guard = null; this.halved = false; } return;
    }
  }

  petActs(side: Side): void {
    if (this.over()) return;
    this.log.push({ k: 'act', s: side });
    for (const e of this.sides[side].pet.act.effects) if (!this.over()) this.apply(e, { kind: 'act', side }, side, null);
    this.happen('cast', side, { pet: true });
  }

  trick(side: Side, effects: readonly Effect[]): void {
    this.log.push({ k: 'trick', s: side });
    for (const e of effects) if (!this.over()) this.apply(e, { kind: 'trick', side }, side, null);
    this.settle();
  }

  /** `again` marks a repeat. Repeats do not count as casting, so they cannot repeat themselves. */
  spell(side: Side, slot: number, again: boolean, from: Side = side): void {
    if (this.over()) return;
    const me = this.d.f[side], s = spellAt(this.sides[from], slot);
    this.log.push({ k: 'cast', s: side, spell: s.id, slot, again, magic: this.d.f[from].magic });
    for (const e of s.effects) if (!this.over()) this.apply(e, { kind: 'spell', id: s.id, side }, side, slot);
    // Power is spent by the spell that hits with it.
    if (!this.over() && s.effects.some((e) => e.do === 'hit')) this.fade(side, 'power', this.bend(side, 'heldpower') ? Math.floor(me.st.power / 2) : 0);
    if (!again && side === from) this.happen('cast', side, { spell: slot });
  }

  settle(): void {
    while (this.queue.length && !this.over()) {
      const { i, spell } = this.queue.shift()!, w = this.watchers[i]!;
      this.d.combo++;
      this.log.push({ k: 'proc', by: w.by, combo: this.d.combo });
      for (const e of w.line.passive!.effects) this.apply(e, w.by, w.side, spell);
    }
    this.queue = [];
  }

  cast(slot: number): void {
    const s = this.d.turn, me = this.d.f[s], foe = this.d.f[other(s)], spell = spellAt(this.sides[s], slot);
    me.magic -= spell.cost;
    me.cast.push(slot);
    const g = foe.guard;
    if (g === 'mirror' && spell.cost >= RULES.mirrorFrom) {
      this.log.push({ k: 'spring', s: other(s), guard: g, spell: spell.id });
      foe.guard = null;
      this.spell(other(s), slot, false, s);
      this.happen('guard', other(s));
    } else if (g === 'snare' && me.cast.length === 2) {
      this.log.push({ k: 'spring', s: other(s), guard: g, spell: spell.id });
      foe.guard = null;
      this.gainMagic(other(s), spell.cost, null);
      this.happen('guard', other(s));
    } else {
      this.halved = g === 'door';
      const before = this.log.length;
      this.spell(s, slot, false);
      if (me.cast.length === 1 && spell.cost <= 1 && this.bend(s, 'doubled')) this.spell(s, slot, true);
      this.halved = false;
      // A door shows itself the first time it actually stops something.
      if (g === 'door' && this.log.slice(before).some((e) => e.k === 'hit' && e.halved) && !this.d.doorShown) {
        this.d.doorShown = true;
        this.log.splice(before, 0, { k: 'spring', s: other(s), guard: g, spell: spell.id });
        this.happen('guard', other(s));
      }
    }
    this.settle();
  }

  startTurn(s: Side): void {
    const { d } = this, me = d.f[s];
    d.turn = s; d.n++; d.combo = 0; d.used.fill(0);
    me.cast = [];
    // Your own guard has done its job, whether or not it sprang.
    me.guard = null; d.doorShown = false;
    if (me.rest > 0) me.rest--;
    this.log.push({ k: 'turn', s, n: d.n, magic: me.magic });
    // Hex and Ward both lose half, so neither can be piled up forever.
    for (const x of ['hex', 'ward'] as const) this.fade(s, x, Math.floor(me.st[x] / 2));
    this.gainMagic(s, me.frozen ? Math.floor(me.flow / 2) : me.flow, null);
    if (d.n > RULES.darkAt) {
      const n = d.n - RULES.darkAt;
      this.log.push({ k: 'dark', n });
      this.hurt(s, Math.max(1, Math.round((me.max * n * 4) / 100)), { kind: 'dark' });
    }
    if (me.st.burn > 0 && !this.over()) {
      const n = me.st.burn;
      if (!this.bend(other(s), 'slowburn') || ++me.burnTurns % 2 === 0) this.fade(s, 'burn', n - 1);
      this.hurt(s, scaled(n, d.f[other(s)].might), { kind: 'burn' });
    }
    this.settle();
  }

  end(guard?: GuardId): void {
    const { d } = this, s = d.turn, me = d.f[s];
    if (guard) {
      me.magic -= guardCost(me);
      me.guard = guard;
      this.log.push({ k: 'guard', s, magic: me.magic });
    }
    this.petActs(s);
    this.settle();
    if (this.over()) return;
    if (me.frozen) { me.frozen = false; this.log.push({ k: 'thaw', s }); }
    this.startTurn(other(s));
  }
  finish(): Ev[] {
    if (this.d.winner !== null) this.log.push({ k: 'end', winner: this.d.winner });
    return this.log;
  }
}
export const guardCost = (f: Fighter): number => (f.bends.includes('freeguard') ? RULES.guardCost - 1 : RULES.guardCost);

function fighter(l: Loadout): Fighter {
  const max = Math.max(1, Math.round((l.wand.hp * l.vigor) / 100)), hold = l.wand.hold + (l.extraHold ?? 0);
  const lines = [l.nature.line, ...l.wand.lines, ...l.pet.lines, ...l.charms];
  return {
    hp: Math.max(1, Math.round((max * (l.worn ?? 1000)) / 1000)), max, might: l.might, magic: Math.min(hold, l.wand.first + (l.extraFirst ?? 0)), hold, flow: l.wand.flow + (l.extraFlow ?? 0),
    st: { burn: 0, frost: 0, hex: 0, ward: 0, power: 0, thorns: 0 }, freezeAt: RULES.freezeAt, frozen: false, burnTurns: 0, guard: null,
    bends: lines.flatMap((x) => (x.bend ? [x.bend] : [])), rest: 0, cast: [],
  };
}

/** Both wizards in place, before anything has happened. */
export function lineup(sides: readonly [Loadout, Loadout], seed: number): Duel {
  const r = rng(seed), first = pick(r, 2) as Side;
  const duel: Duel = { f: [fighter(sides[0]), fighter(sides[1])], turn: first, n: 0, combo: 0, winner: null, seed, seen: [], used: [], doorShown: false };
  const watchers = watchersOf(sides[0], 0).length + watchersOf(sides[1], 1).length;
  duel.seen = Array<number>(watchers).fill(0); duel.used = [...duel.seen];
  const late = duel.f[other(first)];
  late.magic = Math.min(late.hold, late.magic + RULES.second);
  return duel;
}
export function begin(sides: readonly [Loadout, Loadout], seed: number): { duel: Duel; log: Ev[] } {
  const duel = lineup(sides, seed), first = duel.turn;
  const step = new Step(sides, duel);
  step.happen('start', first);
  step.settle();
  if (duel.winner === null) step.startTurn(first);
  return { duel, log: step.finish() };
}

/** Why a spell cannot be cast right now, or null when it can. */
export function blocked(sides: readonly [Loadout, Loadout], d: Duel, slot: number): 'used' | 'frozen' | 'magic' | null {
  const me = d.f[d.turn];
  if (me.cast.includes(slot)) return 'used';
  if (me.frozen && me.cast.length > 0) return 'frozen';
  return spellAt(sides[d.turn], slot).cost > me.magic ? 'magic' : null;
}
export function legal(sides: readonly [Loadout, Loadout], d: Duel, a: Action): boolean {
  const me = d.f[d.turn];
  if (d.winner !== null) return false;
  if (a.do === 'cast') return Number.isInteger(a.slot) && a.slot >= 0 && a.slot < 9 && blocked(sides, d, a.slot) === null;
  if (a.do === 'trick') return me.rest === 0;
  return !a.guard || me.magic >= guardCost(me);
}
/** Plays one action for whoever's turn it is. Changes `d`. Illegal actions do nothing. */
export function act(sides: readonly [Loadout, Loadout], d: Duel, a: Action): Ev[] {
  if (!legal(sides, d, a)) return [];
  const step = new Step(sides, d), s = d.turn;
  if (a.do === 'cast') step.cast(a.slot);
  else if (a.do === 'trick') {
    const { trick } = sides[s].pet;
    d.f[s].rest = trick.rest;
    step.trick(s, trick.effects);
  } else step.end(a.guard);
  return step.finish();
}
export const copy = (d: Duel): Duel => ({ ...d, seen: [...d.seen], used: [...d.used], f: [dup(d.f[0]), dup(d.f[1])] });
const dup = (f: Fighter): Fighter => ({ ...f, st: { ...f.st }, bends: [...f.bends], cast: [...f.cast] });
/** What one side is allowed to know: everything except which guard the other has set. */
export function seenBy(d: Duel, s: Side): Duel {
  const c = copy(d), foe = c.f[other(s)];
  if (foe.guard) foe.guard = 'unknown';
  return c;
}
export { STATUSES, other };
export type { Target };
