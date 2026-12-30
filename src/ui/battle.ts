import { drawIcon } from '../art/things';
import { play, wake } from '../audio/sound';
import { GUARD, SPELLS } from '../content/spells';
import type { Fighter, Hud } from '../game/arena';
import { act, blocked, copy, guardCost, seenBy, spellAt, type Duel } from '../sim/duel';
import { GUARDS, type Action, type Side, type Status } from '../sim/types';
import { button, div, el, guardIcon, mark, natureIcon, petPic, pic, rich, WORD_NAME, type Child } from './kit';
import { fromThem, scaleText, short } from './words';

const PRAISE: [number, string][] = [[24, 'Forbidden'], [18, 'Unreasonable'], [12, 'Alarming'], [8, 'Peculiar'], [5, 'Curious']];

export interface Battle {
  node: HTMLElement; hud: Hud; foe: HTMLElement; me: HTMLElement;
  /** Let the player act on the duel as it now stands. */
  open(d: Duel): void;
  /** The other wizard is busy, or the duel is over. */
  shut(): void;
}
interface Options { sides: readonly [Fighter, Fighter]; names: readonly [string, string]; duel: Duel; hints: readonly string[]; quick: boolean; go(a: Action): void; look(): void; menu(): void }

export function battle(o: Options): Battle {
  const { sides, duel } = o, loadouts = [sides[0].loadout, sides[1].loadout] as const, mine = loadouts[0];
  const again = (n: HTMLElement, cls: string) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };

  // ---- the two plates
  const plates = ([0, 1] as const).map((s) => {
    const f = duel.f[s], hpText = el('span', { class: 'hpn' }), hp = el('i', { class: 'hp' }), slow = el('i', { class: 'slow' }), ward = el('i', { class: 'wd' }), chips = div('chips'), pips = el('i', {}), magicText = el('span', {}), guard = el('span', { class: 'guard' }, guardIcon('door'), s ? 'Guard up' : 'Guard set');
    guard.hidden = true;
    const magic = el('span', { class: 'magic' }, mark('magic'), magicText, el('span', { class: 'pips' }, pips));
    magic.style.setProperty('--p', String(f.hold > 16 ? 1 : f.hold));
    const body: Child[] = [div('top', el('span', { class: 'who' }, o.names[s]), hpText), div('bar', slow, hp, ward), div('row', magic, s ? el('span', { class: 'schools' }, ...loadouts[1].schools.map((x) => natureIcon(x.id))) : null, guard, chips)];
    const node = s ? el('button', { class: 'side foe', type: 'button', 'aria-label': `Look at ${o.names[1]}`, onclick: () => { wake(); play.tap(); o.look(); } }, ...body) : div('side me', ...body);
    return { node, hp, slow, ward, hpText, chips, pips, magicText, guard, max: f.max, hold: f.hold, marks: new Map<Status, HTMLElement>() };
  });
  const shouts = [div('shout'), div('shout'), div('shout')], combo = div('combo');
  const hud: Hud = {
    hp(s, hp, ward) {
      const p = plates[s]!, k = `scaleX(${hp / p.max})`;
      p.hp.style.transform = k; p.slow.style.transform = k; p.hpText.textContent = `${short(hp)} / ${short(p.max)}`;
      if (ward >= 0) this.status(s, 'ward', ward);
    },
    status(side, s, total) {
      const p = plates[side]!;
      if (s === 'ward') p.ward.style.transform = `scaleX(${Math.min(1, total / p.max)})`;
      let c = p.marks.get(s);
      if (!total) { c?.remove(); p.marks.delete(s); return; }
      if (!c) { c = el('span', { class: 'chip', 'aria-label': WORD_NAME[s] }); p.marks.set(s, c); p.chips.append(c); }
      c.replaceChildren(mark(s), short(total));
      again(c, 'pop');
    },
    magic(s, n) { const p = plates[s]!; p.magicText.textContent = `${n}/${p.hold}`; p.pips.style.width = `${(n / p.hold) * 100}%`; },
    guard(s, up) { plates[s]!.guard.hidden = !up; if (up) again(plates[s]!.guard, 'pop'); },
    theirs(id) { const s = SPELLS[id]!; tell(pic(drawIcon(id)), el('b', {}, s.name), rich(fromThem(scaleText(s.text, loadouts[1].might)))); },
    shout(text, side) { const n = shouts[side === 'middle' ? 2 : side]!; n.textContent = text; again(n, 'go'); },
    combo(n, from) {
      if (n < 2) { combo.style.opacity = '0'; return; }
      combo.style.opacity = '1';
      combo.style.fontSize = `${Math.min(84, 38 + n * 2.6)}px`;
      const w = PRAISE.find(([k]) => n >= k)?.[1];
      combo.replaceChildren(`\u00d7${n}`, el('small', {}, w ? el('b', {}, `${w}!`) : null, from));
      again(combo, 'hit');
    },
  };
  for (const s of [0, 1] as const) { const f = duel.f[s]; hud.hp(s, f.hp, f.st.ward); hud.magic(s, f.magic); hud.guard(s, !!f.guard); for (const [k, v] of Object.entries(f.st)) if (k !== 'ward') hud.status(s, k as Status, v); }

  // ---- the strip that explains things
  const strip = div('strip panel');
  const tell = (icon: HTMLElement | null, title: Child, body: Child, side: Child = null) => strip.replaceChildren(...[icon, el('div', { class: 'words' }, title, el('p', {}, body)), side].filter((x): x is HTMLElement => !!x));

  // ---- what the player can do
  let now: Duel = duel, live = false, chosen: number | 'trick' | null = null, guarding = false, turns = 0;
  const board = div('board'), foot = div('foot');
  const send = (a: Action) => { chosen = null; guarding = false; o.go(a); };
  /** What a spell or trick would do right now, if no guard is in the way. */
  const forecast = (a: Action): string => {
    const t = copy(seenBy(now, 0)); t.f[1].guard = null;
    let hit = 0, soaked = 0;
    for (const e of act(loadouts, t, a)) if (e.k === 'hit' && e.to === 1) { hit += e.n; soaked += e.soaked; }
    if (t.winner === 0) return 'to win!';
    return hit + soaked ? `${short(hit)} damage` : '';
  };
  const why = (slot: number): string => { const b = blocked(loadouts, now, slot), s = spellAt(mine, slot); return b === 'used' ? 'Already cast this turn' : b === 'frozen' ? 'You are frozen: one spell a turn' : b === 'magic' ? `Needs ${s.cost - now.f[0].magic} more magic` : ''; };
  const explain = () => {
    strip.classList.toggle('reading', live && !guarding);
    if (!live) return;
    if (guarding) { tell(guardIcon('door'), el('b', {}, 'Set a hidden guard?'), 'It waits through their next turn. They will know it is there, but not which one it is.'); return; }
    if (chosen === null) {
      const f = now.f[0], spare = [0, 1, 2, 3, 4, 5, 6, 7, 8].some((i) => !blocked(loadouts, now, i)), hint = spare ? o.hints[turns - 1] : undefined;
      tell(null, el('b', {}, f.frozen ? 'You are frozen' : 'Your turn'), f.frozen ? 'Half your magic came back, and you can cast one spell.' : hint ? rich(hint) : now.f[1].guard ? 'They have a guard up. A cheap spell could find out what it is.' : !spare ? 'Nothing left to cast. End your turn.' : f.cast.length ? 'Cast more, or save your magic for next turn.' : 'Tap a spell to read it, and again to cast it.');
      return;
    }
    if (chosen === 'trick') {
      const t = mine.pet.trick, rest = now.f[0].rest;
      tell(petPic(mine.pet as unknown as Parameters<typeof petPic>[0]), el('b', {}, t.name), rich(scaleText(t.text, mine.might)), rest ? null : button('Do it', () => send({ do: 'trick' }), 'gold go'));
      return;
    }
    const s = spellAt(mine, chosen), slot = chosen, no = why(slot), f = no ? '' : forecast({ do: 'cast', slot });
    tell(pic(drawIcon(s.id)), el('b', {}, s.name, no ? el('em', { class: 'no' }, no) : null), rich(scaleText(s.text, mine.might)), no ? null : button(el('span', {}, 'Cast', f ? el('small', {}, f) : null), () => send({ do: 'cast', slot }), 'gold go'));
  };
  const tapSpell = (slot: number) => {
    wake();
    const can = live && blocked(loadouts, now, slot) === null;
    if (can && (o.quick || chosen === slot)) { play.tap(); send({ do: 'cast', slot }); return; }
    if (!live) return;
    if (can) play.tap(); else play.no();
    chosen = slot; paint();
  };
  const paint = () => {
    const f = now.f[0];
    if (guarding) {
      const cost = guardCost(f);
      board.className = 'board guards';
      board.replaceChildren(...GUARDS.map((g) => el('button', { class: 'card pick', type: 'button', 'aria-label': GUARD[g].name, onclick: () => { wake(); play.place(); send({ do: 'end', guard: g }); } }, guardIcon(g), el('b', {}, GUARD[g].name), el('span', {}, GUARD[g].short), el('span', { class: 'cost' }, mark('magic'), String(cost)))));
      foot.replaceChildren(button('Back', () => { guarding = false; paint(); }), button('End without one', () => send({ do: 'end' }), 'gold'));
      explain();
      return;
    }
    board.className = `board${live ? '' : ' wait'}`;
    board.replaceChildren(...mine.schools.map((s) => el('span', { class: 'school' }, s.name)), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
      // Down each column runs one school, from cheap to expensive.
      const slot = (i % 3) * 3 + Math.floor(i / 3), s = spellAt(mine, slot), b = live ? blocked(loadouts, now, slot) : null;
      return el('button', { class: `spell card${chosen === slot ? ' on' : ''}${b ? ` off ${b}` : ''}`, type: 'button', 'aria-label': `${s.name}, costs ${s.cost}${b ? `. ${why(slot)}` : ''}`, 'aria-pressed': String(chosen === slot), onclick: () => tapSpell(slot) }, pic(drawIcon(s.id)), el('span', { class: 'cost' }, mark('magic'), String(s.cost)));
    }));
    const trick = el('button', { class: `btn plain trick${chosen === 'trick' ? ' on' : ''}${f.rest ? ' off' : ''}`, type: 'button', 'aria-label': `${mine.pet.name}: ${mine.pet.trick.name}`, onclick: () => { wake(); if (!live) return; play.tap(); if (chosen === 'trick' && !f.rest) send({ do: 'trick' }); else { chosen = 'trick'; paint(); } } }, el('span', {}, mine.pet.trick.name, f.rest ? el('small', {}, `ready in ${f.rest} ${f.rest === 1 ? 'turn' : 'turns'}`) : el('small', {}, 'free')));
    const end = button('End turn', () => { if (!live) return; if (f.magic >= guardCost(f)) { guarding = true; chosen = null; paint(); } else send({ do: 'end' }); }, 'gold end');
    end.disabled = !live;
    foot.replaceChildren(trick, end, button(el('span', { class: 'dots' }, '\u2026'), o.menu, 'plain more', { 'aria-label': 'Menu' }));
    explain();
  };
  const node = div('hud', plates[1]!.node, div('low', plates[0]!.node, strip, board, foot), ...shouts, combo);
  paint();
  tell(null, el('b', {}, o.names[1]), '');
  return {
    node, hud, foe: plates[1]!.node, me: plates[0]!.node,
    open(d) { if (!live && d.turn === 0 && d.f[0].cast.length === 0) turns++; now = d; live = true; hud.guard(0, false); paint(); },
    shut() { live = false; chosen = null; guarding = false; paint(); },
  };
}
/** Place the floating words once the arena knows where everyone stands. */
export function placeWords(node: HTMLElement, foeY: number, midY: number, meY: number): void {
  const [me, foe, mid] = [...node.querySelectorAll<HTMLElement>('.shout')];
  me!.style.top = `${meY}px`; foe!.style.top = `${foeY}px`; mid!.style.top = `${midY - 60}px`;
  node.querySelector<HTMLElement>('.combo')!.style.top = `${midY}px`;
}
export type { Side };
