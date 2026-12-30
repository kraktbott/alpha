import { pick, rng, shuffle } from './rng';
import type { Cause, Content, Effect, Ev, Passive, Result, Side, Spell, Status, Target, Team, UnitId, Who } from './types';
import { STATUSES } from './types';

export const RULES = {
  /** Frost needed to freeze. Each thaw raises it for that wizard, so nobody is locked out for good. */
  freezeAt: 5,
  freezeStep: 2,
  /** Any one trait, artifact or pet can answer this many times in a turn. This bounds every chain. */
  echoes: 3,
  /** After this many turns the Dark leans in and everyone loses more health each turn. Every fight ends. */
  darkAt: 26,
  /** Ticks between turns = this / speed. */
  pace: 2520,
} as const;

interface Unit {
  id: UnitId; side: Side; wizard: string; spell: Spell;
  hp: number; max: number; speed: number; next: number;
  st: Record<Status, number>;
  freezeAt: number; frozen: boolean;
}
interface Watcher { passive: Passive; by: Cause; side: Side; unit: Unit | null; seen: number; used: number; fired: number }
interface Happening { on: Passive['when']['on']; unit: Unit | null; status?: Status }

export function duel(content: Content, teams: readonly [Team, Team], seed: number): Result {
  const r = rng(seed);
  const log: Ev[] = [];
  const units: Unit[] = [];
  const watchers: Watcher[] = [];

  for (const side of [0, 1] as const) {
    const team = teams[side];
    team.members.forEach((m, i) => {
      const w = content.wizards[m.wizard]!;
      const u: Unit = {
        id: side * 3 + i, side, wizard: w.id, spell: content.spells[m.spell]!, hp: w.hp, max: w.hp, speed: w.speed,
        next: Math.round(RULES.pace / w.speed), st: { burn: 0, frost: 0, hex: 0, ward: 0, power: 0, thorns: 0 },
        freezeAt: RULES.freezeAt, frozen: false,
      };
      units.push(u);
      watchers.push({ passive: w.trait, by: { kind: 'trait', id: w.id, unit: u.id }, side, unit: u, seen: 0, used: 0, fired: 0 });
      const a = content.artifacts[m.artifact]!;
      watchers.push({ passive: a.passive, by: { kind: 'artifact', id: a.id, unit: u.id }, side, unit: u, seen: 0, used: 0, fired: 0 });
    });
    const p = content.pets[team.pet]!;
    watchers.push({ passive: p.passive, by: { kind: 'pet', id: p.id, side }, side, unit: null, seen: 0, used: 0, fired: 0 });
  }

  // Ties (equal speed, simultaneous triggers) are settled by a shuffled order, so neither side has an edge.
  const order = shuffle(r, units.map((u) => u.id));
  const rank = (u: Unit) => order.indexOf(u.id);
  const firstSide = units[order[0]!]!.side;
  watchers.sort((a, b) => Number(a.side !== firstSide) - Number(b.side !== firstSide));

  let queue: { w: Watcher; subject: Unit | null }[] = [];
  let given: Unit[] = [];
  let inGivenTurn = false;
  let combo = 0;
  let turns = 0;
  let winner: Side | null = null;

  const alive = (side: Side) => units.filter((u) => u.side === side && u.hp > 0);
  const other = (s: Side): Side => (s === 0 ? 1 : 0);
  /** Lowest score wins; ties go to the shuffled order. */
  const best = (us: Unit[], score: (u: Unit) => number): Unit[] =>
    us.length ? [us.reduce((a, b) => (score(b) - score(a) || rank(b) - rank(a)) < 0 ? b : a)] : [];

  function targets(to: Target, side: Side, self: Unit | null, subject: Unit | null): Unit[] {
    const foes = alive(other(side));
    const allies = alive(side);
    switch (to) {
      case 'self': return self && self.hp > 0 ? [self] : [];
      case 'subject': return subject ? [subject] : [];
      case 'allies': return allies;
      case 'otherAllies': return allies.filter((u) => u !== self);
      case 'weakestAlly': return best(allies, (u) => u.hp);
      case 'quickestOtherAlly': return best(allies.filter((u) => u !== self), (u) => -u.speed);
      case 'foes': return foes;
      case 'weakestFoe': return best(foes, (u) => u.hp);
      case 'healthiestFoe': return best(foes, (u) => -u.hp);
      case 'quickestFoe': return best(foes, (u) => u.next);
      case 'mostBurnedFoe': return best(foes, (u) => -u.st.burn * 1000 + u.hp);
      case 'mostHexedFoe': return best(foes, (u) => -u.st.hex * 1000 + u.hp);
      case 'randomFoe': return foes.length ? [foes[pick(r, foes.length)]!] : [];
      case 'otherFoe': {
        const rest = foes.filter((u) => u !== subject);
        return rest.length ? [rest[pick(r, rest.length)]!] : [];
      }
    }
  }

  const matches = (who: Who, w: Watcher, u: Unit): boolean =>
    who === 'anyone' ||
    (who === 'foe' ? u.side !== w.side
      : u.side === w.side && (who === 'ally' || (who === 'self' ? u === w.unit : u !== w.unit)));

  function happen(h: Happening): void {
    for (const w of watchers) {
      const when = w.passive.when;
      if (when.on !== h.on) continue;
      if (w.unit && w.unit.hp <= 0) continue;
      if (when.on !== 'start') {
        if (!h.unit || !matches(when.who, w, h.unit)) continue;
        if (when.on === 'gain' && !(Array.isArray(when.status) ? when.status.includes(h.status!) : when.status === h.status)) continue;
      }
      if (w.passive.once && w.fired > 0) continue;
      if (w.passive.every && ++w.seen % w.passive.every !== 0) continue;
      if (w.used >= RULES.echoes) continue;
      w.used++;
      w.fired++;
      queue.push({ w, subject: h.unit });
    }
  }

  function hurt(u: Unit, n: number, by: Cause, pierce: boolean): void {
    if (u.hp <= 0 || winner !== null || n <= 0) return;
    const soaked = pierce ? 0 : Math.min(u.st.ward, n);
    const hadWard = u.st.ward > 0;
    u.st.ward -= soaked;
    u.hp = Math.max(0, u.hp - (n - soaked));
    log.push({ k: 'hit', by, to: u.id, n: n - soaked, soaked, hp: u.hp, ward: u.st.ward });
    if (n - soaked > 0 && u.hp > 0) happen({ on: 'hurt', unit: u });
    if (hadWard && u.st.ward === 0 && u.hp > 0) happen({ on: 'wardBreak', unit: u });
    if (u.hp === 0) fall(u, by);
  }

  function fall(u: Unit, by: Cause): void {
    for (const s of STATUSES) u.st[s] = 0;
    u.frozen = false;
    log.push({ k: 'fall', u: u.id, by });
    happen({ on: 'fall', unit: u });
    if (!alive(u.side).length) winner = other(u.side);
  }

  function give(u: Unit, status: Status, n: number, by: Cause): void {
    if (u.hp <= 0) return;
    u.st[status] += n;
    log.push({ k: 'give', by, to: u.id, status, n, total: u.st[status] });
    happen({ on: 'gain', unit: u, status });
    if (status === 'frost' && !u.frozen && u.st.frost >= u.freezeAt) {
      u.st.frost -= u.freezeAt;
      u.freezeAt += RULES.freezeStep;
      u.frozen = true;
      log.push({ k: 'freeze', to: u.id, total: u.st.frost });
      happen({ on: 'freeze', unit: u });
    }
  }

  function apply(e: Effect, by: Cause, side: Side, self: Unit | null, subject: Unit | null): void {
    if (e.do === 'hit') {
      for (let i = 0; i < (e.times ?? 1) && winner === null; i++) {
        for (const u of targets(e.to, side, self, subject)) {
          if (winner !== null) return;
          let n = e.n;
          if (by.kind === 'spell' && self) n += self.st.power;
          if (e.per) {
            const from = e.per.on === 'self' ? self : u;
            if (from) {
              n += from.st[e.per.status] * e.per.n;
              if (e.per.spend && from.st[e.per.status]) {
                from.st[e.per.status] = 0;
                log.push({ k: 'fade', to: from.id, status: e.per.status, total: 0 });
              }
            }
          }
          n += u.st.hex;
          const thorns = u.st.thorns;
          hurt(u, n, by, false);
          // Thorns answer whoever cast the spell. Reactions are safe from them.
          if (thorns && by.kind === 'spell' && self && self.hp > 0) hurt(self, thorns, { kind: 'thorns' }, false);
        }
        if (by.kind === 'spell' && self && self.hp <= 0) return;
      }
      return;
    }
    for (const u of targets(e.to, side, self, subject)) {
      if (winner !== null) return;
      switch (e.do) {
        case 'give': give(u, e.status, e.n, by); break;
        case 'heal': {
          const n = Math.min(e.n, u.max - u.hp);
          if (n > 0 && u.hp > 0) { u.hp += n; log.push({ k: 'heal', by, to: u.id, n, hp: u.hp }); }
          break;
        }
        case 'cleanse':
          for (const s of ['burn', 'frost', 'hex'] as const) if (u.st[s]) { u.st[s] = 0; log.push({ k: 'fade', to: u.id, status: s, total: 0 }); }
          break;
        case 'act': if (!inGivenTurn && u.hp > 0 && !given.includes(u)) given.push(u); break;
        case 'rise':
          if (u.hp <= 0) { u.hp = Math.min(e.n, u.max); log.push({ k: 'rise', u: u.id, hp: u.hp, by }); }
          break;
      }
    }
  }

  function settle(): void {
    while (queue.length && winner === null) {
      const { w, subject } = queue.shift()!;
      if (w.unit && w.unit.hp <= 0) continue;
      combo++;
      log.push({ k: 'proc', by: w.by, combo });
      for (const e of w.passive.effects) apply(e, w.by, w.side, w.unit, subject);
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
      for (const id of order) hurt(units[id]!, n, { kind: 'dark' }, true);
      settle();
      if (winner !== null || u.hp <= 0) return;
    }
    if (u.st.burn > 0) {
      const n = u.st.burn;
      u.st.burn--;
      log.push({ k: 'fade', to: u.id, status: 'burn', total: u.st.burn });
      hurt(u, n, { kind: 'burn' }, true);
      settle();
      if (winner !== null || u.hp <= 0) return;
    }
    if (u.frozen) {
      u.frozen = false;
      log.push({ k: 'skip', u: u.id });
      return;
    }
    log.push({ k: 'cast', u: u.id, spell: u.spell.id });
    const by: Cause = { kind: 'spell', id: u.spell.id, unit: u.id };
    for (const e of u.spell.effects) if (winner === null && u.hp > 0) apply(e, by, u.side, u, null);
    if (u.hp > 0) happen({ on: 'cast', unit: u });
    settle();
  }

  function takeGiven(time: number): void {
    while (given.length && winner === null) {
      const u = given.shift()!;
      if (u.hp > 0) turn(u, time, true);
    }
    given = [];
  }

  happen({ on: 'start', unit: null });
  settle();
  takeGiven(0);
  while (winner === null) {
    const u = best(units.filter((x) => x.hp > 0), (x) => x.next)[0]!;
    const time = u.next;
    u.next += Math.round(RULES.pace / u.speed);
    turn(u, time, false);
    takeGiven(time);
  }
  log.push({ k: 'end', winner });
  return { winner, turns, log, hp: units.map((u) => u.hp) };
}
