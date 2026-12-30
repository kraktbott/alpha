import { pick, rng } from './rng';
import type { Bend, Cause, Effect, Ev, Line, Loadout, Result, Side, Spell, Status, Target, Trigger, UnitId, Who } from './types';
import { STATUSES } from './types';

export const RULES = {
  /** Frost needed to freeze. Each freeze raises it for that wizard, so nobody is locked out for good. */
  freezeAt: 5,
  freezeStep: 2,
  /** Any one line of magic can answer this many times in a turn. This bounds every chain. */
  echoes: 3,
  /** After this many turns the Dark leans in and everyone loses more health each turn. Every fight ends. */
  darkAt: 36,
  /** Ticks between turns = this / speed. */
  pace: 2520,
  /** Health left by the bend `stay`. */
  stay: 20,
} as const;

interface Unit {
  id: UnitId; side: Side; pet: boolean;
  hp: number; max: number; speed: number; next: number;
  st: Record<Status, number>;
  freezeAt: number; frozen: boolean; burnTurns: number;
}
interface Watcher { line: Line; by: Cause; side: Side; petOwned: boolean; seen: number; used: number }

export function duel(sides: readonly [Loadout, Loadout], seed: number): Result {
  const r = rng(seed);
  const log: Ev[] = [];
  const units: Unit[] = [];
  const watchers: Watcher[] = [];
  const bends: [Set<Bend>, Set<Bend>] = [new Set(), new Set()];
  /** How many spells each wizard has cast from the book. */
  const casts: [number, number] = [0, 0];

  for (const side of [0, 1] as const) {
    const { nature, wand, pet } = sides[side];
    for (const isPet of [false, true]) {
      const s = isPet ? pet : wand;
      units.push({
        id: (side * 2 + Number(isPet)) as UnitId, side, pet: isPet, hp: s.hp, max: s.hp, speed: s.speed, next: Math.round(RULES.pace / s.speed),
        st: { burn: 0, frost: 0, hex: 0, ward: 0, power: 0, thorns: 0 }, freezeAt: RULES.freezeAt, frozen: false, burnTurns: 0,
      });
    }
    const add = (line: Line, by: Cause, petOwned = false) => {
      if (line.bend) bends[side].add(line.bend);
      if (line.passive) watchers.push({ line, by, side, petOwned, seen: 0, used: 0 });
    };
    add(nature.line, { kind: 'nature', side, line: 0 });
    wand.lines.forEach((l, i) => add(l, { kind: 'wand', side, line: i }));
    pet.lines.forEach((l, i) => add(l, { kind: 'pet', side, line: i }, true));
  }

  // A coin toss settles ties (equal speed, simultaneous triggers), so neither side has an edge.
  const first = pick(r, 2) as Side;
  const order = (first === 0 ? [0, 2, 1, 3] : [2, 0, 3, 1]).map((i) => units[i]!);
  watchers.sort((a, b) => Number(a.side !== first) - Number(b.side !== first));

  let queue: { w: Watcher; subject: Unit | null; spell: Spell | null }[] = [];
  let given: Unit[] = [];
  let inGivenTurn = false;
  let combo = 0;
  let turns = 0;
  let winner: Side | null = null;

  const other = (s: Side): Side => (s === 0 ? 1 : 0);
  const wizard = (s: Side) => units[s * 2]!;
  const petOf = (s: Side) => units[s * 2 + 1]!;
  const has = (s: Side, b: Bend) => bends[s].has(b);

  function targets(to: Target, side: Side, subject: Unit | null): Unit[] {
    const foe = other(side);
    const list = ((): Unit[] => {
      switch (to) {
        case 'me': return [wizard(side)];
        case 'pet': return [petOf(side)];
        case 'us': return [wizard(side), petOf(side)];
        case 'foe': return [wizard(foe)];
        case 'foePet': return [petOf(foe)];
        case 'foes': return [wizard(foe), petOf(foe)];
        case 'randomFoe': { const up = [wizard(foe), petOf(foe)].filter((u) => u.hp > 0); return up.length ? [up[pick(r, up.length)]!] : []; }
        case 'subject': return subject ? [subject] : [];
      }
    })();
    return list.filter((u) => u.hp > 0);
  }

  function matches(who: Who, side: Side, u: Unit): boolean {
    const mine = u.side === side;
    switch (who) {
      case 'anyone': return true;
      case 'me': return mine && !u.pet;
      case 'pet': return mine && u.pet;
      case 'us': return mine;
      case 'foe': return !mine && !u.pet;
      case 'foePet': return !mine && u.pet;
      case 'foes': return !mine;
    }
  }

  function happen(on: Trigger['on'], unit: Unit | null, extra: { status?: Status; burn?: boolean; spell?: Spell } = {}): void {
    for (const w of watchers) {
      const { when, every } = w.line.passive!;
      if (when.on !== on) continue;
      if (w.petOwned && petOf(w.side).hp <= 0) continue;
      if (when.on !== 'start') {
        if (!unit || !matches(when.who, w.side, unit)) continue;
        if (when.on === 'gain' && !(typeof when.status === 'string' ? when.status === extra.status : when.status.includes(extra.status!))) continue;
        if (when.on === 'hurt' && when.by === 'burn' && !extra.burn) continue;
      }
      if (every && ++w.seen % every !== 0) continue;
      if (w.used >= RULES.echoes) continue;
      w.used++;
      queue.push({ w, subject: unit, spell: extra.spell ?? null });
    }
  }

  function hurt(u: Unit, n: number, by: Cause): void {
    if (u.hp <= 0 || winner !== null || n <= 0) return;
    const pierce = by.kind === 'burn' || by.kind === 'dark';
    const soaked = pierce ? 0 : Math.min(u.st.ward, n);
    u.st.ward -= soaked;
    u.hp = Math.max(0, u.hp - (n - soaked));
    log.push({ k: 'hit', by, to: u.id, n: n - soaked, soaked, hp: u.hp, ward: u.st.ward });
    if (u.hp > 0) {
      if (n > soaked) happen('hurt', u, { burn: by.kind === 'burn' });
      return;
    }
    if (!u.pet && has(u.side, 'stay')) {
      bends[u.side].delete('stay');
      u.hp = Math.min(RULES.stay, u.max);
      log.push({ k: 'stay', u: u.id, hp: u.hp });
      return;
    }
    for (const s of STATUSES) u.st[s] = 0;
    u.frozen = false;
    log.push({ k: 'fall', u: u.id, by });
    if (!u.pet) winner = other(u.side);
  }

  function give(u: Unit, status: Status, n: number, by: Cause): void {
    u.st[status] += n;
    log.push({ k: 'give', by, to: u.id, status, n, total: u.st[status] });
    happen('gain', u, { status });
    const need = has(other(u.side), 'deepcold') ? RULES.freezeAt - 1 : u.freezeAt;
    if (status === 'frost' && !u.frozen && u.st.frost >= need) {
      u.st.frost -= need;
      u.freezeAt += RULES.freezeStep;
      u.frozen = true;
      log.push({ k: 'freeze', to: u.id, total: u.st.frost });
      happen('freeze', u);
    }
  }

  function apply(e: Effect, by: Cause, side: Side, subject: Unit | null, spell: Spell | null): void {
    const me = wizard(side);
    switch (e.do) {
      case 'hit': {
        const own = by.kind === 'spell';
        const striker = own ? me : by.kind === 'act' ? petOf(side) : null;
        for (let i = 0; i < (e.times ?? 1); i++) for (const u of targets(e.to, side, subject)) {
          if (winner !== null || (striker && striker.hp <= 0)) return;
          let n = e.n + (own ? me.st.power : 0) + u.st.hex;
          if (e.per) {
            const from = e.per.on === 'me' ? me : u, had = from.st[e.per.status];
            n += had * e.per.n;
            if (e.per.spend && had) { from.st[e.per.status] = 0; log.push({ k: 'fade', to: from.id, status: e.per.status, total: 0 }); }
          }
          const thorns = u.st.thorns;
          hurt(u, n, by);
          // Thorns answer whoever struck. Reactions are safe from them.
          if (thorns && striker && winner === null) hurt(striker, thorns, { kind: 'thorns' });
        }
        return;
      }
      case 'act': {
        const u = e.to === 'me' ? me : petOf(side);
        if (!inGivenTurn && u.hp > 0 && !given.includes(u)) for (let i = 0; i < (e.times ?? 1); i++) given.push(u);
        return;
      }
      case 'repeat': if (spell) cast(side, spell, sides[side].spells.indexOf(spell), true); return;
      case 'previous': {
        const book = sides[side].spells, i = spell ? book.indexOf(spell) : 0;
        const prev = (i + 2) % 3;
        if (!book[prev]!.effects.some((x) => x.do === 'previous')) cast(side, book[prev]!, prev, true);
        return;
      }
      default:
        for (const u of targets(e.to, side, subject)) {
          if (winner !== null) return;
          if (e.do === 'give') give(u, e.status, e.n, by);
          else if (e.do === 'heal') {
            const n = Math.min(e.n, u.max - u.hp);
            if (n > 0) { u.hp += n; log.push({ k: 'heal', by, to: u.id, n, hp: u.hp }); }
          } else for (const s of ['burn', 'frost', 'hex'] as const) if (u.st[s]) { u.st[s] = 0; log.push({ k: 'fade', to: u.id, status: s, total: 0 }); }
        }
    }
  }

  /** `again` marks a repeat. Repeats do not count as casting, so they cannot repeat themselves. */
  function cast(side: Side, spell: Spell, slot: number, again: boolean): void {
    const me = wizard(side);
    if (winner !== null || me.hp <= 0) return;
    log.push({ k: 'cast', u: me.id, spell: spell.id, slot, again });
    const by: Cause = { kind: 'spell', id: spell.id, unit: me.id };
    for (const e of spell.effects) if (winner === null && me.hp > 0) apply(e, by, side, null, spell);
    // Power is spent by the spell that hits with it.
    if (winner === null && spell.effects.some((e) => e.do === 'hit') && me.st.power > 0) {
      me.st.power = has(side, 'heldpower') ? Math.floor(me.st.power / 2) : 0;
      log.push({ k: 'fade', to: me.id, status: 'power', total: me.st.power });
    }
    if (!again) happen('cast', me, { spell });
  }

  function settle(): void {
    while (queue.length && winner === null) {
      const { w, subject, spell } = queue.shift()!;
      if (w.petOwned && petOf(w.side).hp <= 0) continue;
      combo++;
      log.push({ k: 'proc', by: w.by, combo });
      for (const e of w.line.passive!.effects) apply(e, w.by, w.side, subject, spell);
    }
    queue = [];
  }

  function turn(u: Unit, time: number, isGiven: boolean): void {
    turns++;
    inGivenTurn = isGiven;
    for (const w of watchers) w.used = 0;
    if (!isGiven) combo = 0;
    log.push({ k: 'turn', u: u.id, time, given: isGiven });

    if (!isGiven && turns > RULES.darkAt) {
      const n = turns - RULES.darkAt;
      log.push({ k: 'dark', n });
      for (const x of order) hurt(x, n, { kind: 'dark' });
      settle();
      if (winner !== null || u.hp <= 0) return;
    }
    if (u.st.burn > 0) {
      const n = u.st.burn;
      if (!has(other(u.side), 'slowburn') || ++u.burnTurns % 2 === 0) {
        u.st.burn--;
        log.push({ k: 'fade', to: u.id, status: 'burn', total: u.st.burn });
      }
      hurt(u, n, { kind: 'burn' });
      settle();
      if (winner !== null || u.hp <= 0) return;
    }
    if (u.st.hex > 0) {
      u.st.hex--;
      log.push({ k: 'fade', to: u.id, status: 'hex', total: u.st.hex });
    }
    if (u.frozen) {
      u.frozen = false;
      log.push({ k: 'skip', u: u.id });
      return;
    }
    if (u.pet) {
      log.push({ k: 'act', u: u.id });
      for (const e of sides[u.side].pet.act.effects) if (u.hp > 0) apply(e, { kind: 'act', unit: u.id }, u.side, null, null);
      if (u.hp > 0) happen('cast', u);
    } else {
      const i = casts[u.side]++ % 3, slot = has(u.side, 'backwards') ? 2 - i : i;
      const spell = sides[u.side].spells[slot]!;
      cast(u.side, spell, slot, false);
      if (i === 0 && has(u.side, 'doubled')) cast(u.side, spell, slot, true);
    }
    settle();
  }

  function takeGiven(time: number): void {
    while (given.length && winner === null) {
      const u = given.shift()!;
      if (u.hp > 0) turn(u, time, true);
    }
    given = [];
  }

  happen('start', null);
  for (const s of [first, other(first)]) if (has(s, 'backwards')) given.push(wizard(s));
  settle();
  takeGiven(0);
  while (winner === null) {
    const u = order.filter((x) => x.hp > 0).reduce((a, b) => (b.next < a.next ? b : a));
    const time = u.next;
    u.next += Math.round(RULES.pace / u.speed);
    turn(u, time, false);
    takeGiven(time);
  }
  log.push({ k: 'end', winner });
  return { winner, turns, log, hp: units.map((u) => u.hp) };
}
