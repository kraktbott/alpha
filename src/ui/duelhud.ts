import { drawIcon } from '../art/things';
import type { Fighter, Hud } from '../game/arena';
import type { Side, Status, UnitId } from '../sim/types';
import { div, el, mark, pic, STATUS_NAME } from './kit';

const WORDS: [number, string][] = [[24, 'Forbidden'], [18, 'Unreasonable'], [12, 'Alarming'], [8, 'Peculiar'], [5, 'Curious']];

export interface HudParts { node: HTMLElement; hud: Hud; foe: HTMLElement; me: HTMLElement }
export function duelHud(sides: readonly [Fighter, Fighter], names: readonly [string, string], controls: HTMLElement): HudParts {
  const plates = ([0, 1] as const).map((s) => {
    const l = sides[s].loadout, hpText = el('span', {}, String(l.wand.hp)), hp = el('i', { class: 'hp' }), slow = el('i', { class: 'slow' }), ward = el('i', { class: 'wd' }), chips = div('chips');
    const book = l.spells.map((x) => el('span', { title: x.name }, pic(drawIcon(x.id), 1, x.name)));
    ward.style.transform = 'scaleX(0)';
    const node = div(`side ${s ? 'foe' : 'me'}`, div('top', el('span', {}, names[s]), hpText), div('bar', slow, hp, ward), div('row', chips, div('mini', ...book)));
    return { node, hp, slow, ward, hpText, chips, book, max: l.wand.hp, marks: new Map<Status, HTMLElement>() };
  });
  const shouts = [div('shout'), div('shout'), div('shout')], combo = div('combo');
  const node = div('hud', plates[1]!.node, plates[0]!.node, ...shouts, combo, controls);
  const again = (n: HTMLElement, cls: string) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); };
  const hud: Hud = {
    hp(u: UnitId, hp, ward) {
      if (u % 2) return;
      const p = plates[u / 2]!, k = `scaleX(${hp / p.max})`;
      p.hp.style.transform = k; p.slow.style.transform = k; p.hpText.textContent = String(hp);
      if (ward >= 0) this.status(u, 'ward', ward);
    },
    status(u, s, total) {
      if (u % 2) return;
      const p = plates[u / 2]!;
      if (s === 'ward') p.ward.style.transform = `scaleX(${Math.min(1, total / p.max)})`;
      let c = p.marks.get(s);
      if (!total) { c?.remove(); p.marks.delete(s); return; }
      if (!c) { c = el('span', { class: 'chip', 'aria-label': STATUS_NAME[s] }); p.marks.set(s, c); p.chips.append(c); }
      c.replaceChildren(mark(s), String(total));
      again(c, 'pop');
    },
    slot(side: Side, slot) { plates[side]!.book.forEach((b, i) => b.classList.toggle('now', i === slot)); },
    shout(text, side) { const n = shouts[side === 'middle' ? 2 : side]!; n.textContent = text; again(n, 'go'); },
    combo(n, from) {
      if (n < 2) { combo.style.opacity = '0'; return; }
      combo.style.opacity = '1';
      combo.style.fontSize = `${Math.min(84, 38 + n * 2.6)}px`;
      const w = WORDS.find(([k]) => n >= k)?.[1];
      combo.replaceChildren(`\u00d7${n}`, el('small', {}, w ? el('b', {}, `${w}!`) : null, from));
      again(combo, 'hit');
    },
  };
  return { node, hud, foe: plates[1]!.node, me: plates[0]!.node };
}
/** Place the floating words once the arena knows where everyone stands. */
export function placeWords(node: HTMLElement, foeY: number, midY: number, meY: number): void {
  const [me, foe, mid] = [...node.querySelectorAll<HTMLElement>('.shout')];
  me!.style.top = `${meY}px`; foe!.style.top = `${foeY}px`; mid!.style.top = `${midY - 60}px`;
  node.querySelector<HTMLElement>('.combo')!.style.top = `${midY}px`;
}
