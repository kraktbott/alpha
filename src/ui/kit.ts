import { drawFrame, drawNature, type FrameId } from '../art/frames';
import type { Paint } from '../art/paint';
import { drawPet } from '../art/pets';
import { drawIcon, drawMark } from '../art/things';
import { play, wake } from '../audio/sound';
import type { PetLook } from '../content/pets';
import type { Rarity, Status } from '../sim/types';

export type Child = Node | string | null | undefined | false;
type Props = { class?: string; onclick?: () => void; [k: string]: unknown };

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = String(v);
    else if (k === 'onclick') n.addEventListener('click', v as () => void);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  n.append(...kids.filter((c): c is Node | string => c !== null && c !== undefined && c !== false));
  return n;
}
export const div = (cls: string, ...kids: Child[]) => el('div', { class: cls }, ...kids);

/** A picture at art-pixel size, enlarged only by whole numbers. */
export function pic(p: Paint, scale = 1, label?: string): HTMLCanvasElement {
  const c = el('canvas', { class: 'pic', width: p.w, height: p.h, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) });
  c.style.width = `calc(var(--px) * ${p.w * scale})`;
  c.style.height = `calc(var(--px) * ${p.h * scale})`;
  repaint(c, p);
  return c;
}
export function repaint(c: HTMLCanvasElement, p: Paint): void {
  const g = c.getContext('2d')!;
  g.putImageData(new ImageData(p.rgba() as Uint8ClampedArray<ArrayBuffer>, p.w, p.h), 0, 0);
}
const urls = new Map<string, string>();
function url(key: string, make: () => Paint): string {
  let u = urls.get(key);
  if (!u) { const p = make(), c = document.createElement('canvas'); c.width = p.w; c.height = p.h; repaint(c, p); u = c.toDataURL(); urls.set(key, u); }
  return u;
}
export function installFrames(px: number): void {
  const s = document.documentElement.style;
  s.setProperty('--px', `${px}px`);
  for (const id of ['panel', 'card', 'slot', 'on', 'gold', 'goldDown', 'plain', 'plainDown'] as FrameId[]) s.setProperty(`--f-${id}`, `url(${url('f' + id, () => drawFrame(id))})`);
}

/** A picture that moves: redraws a few times a second while it is on the page. */
export function alive(draw: (beat: number) => Paint, scale = 1, label?: string): HTMLCanvasElement {
  const c = pic(draw(0), scale, label);
  let b = 0;
  const t = setInterval(() => { if (!c.isConnected && b > 1) { clearInterval(t); return; } repaint(c, draw(++b)); }, 210);
  return c;
}

/** Anything that has a mark: the six statuses, magic, and candle ends. */
export type Word = Status | 'magic' | 'ends';
export const WORD_NAME: Record<Word, string> = { magic: 'magic', ends: 'candle ends', burn: 'Burn', frost: 'Frost', hex: 'Hex', ward: 'Ward', power: 'Power', thorns: 'Thorns' };
export const WORD_HELP: Record<Word, string> = {
  burn: 'hurts at the start of each turn, ignoring Ward, then drops by 1',
  frost: 'at 5, you freeze: next turn you get half your magic and can cast only one spell. Each freeze makes the next one harder',
  hex: 'every spell that hits you hurts more for each one. Halves every turn',
  ward: 'soaks up damage before health does. Halves every turn',
  power: 'your next hitting spell hits harder for each one, on every hit. Then it is spent',
  thorns: 'whoever hits you with a spell takes this much back, for every hit',
  magic: 'what spells cost. Some returns each turn, and what you do not spend you keep',
  ends: 'buys rooms for the castle',
};
export const mark = (s: Word): HTMLElement => el('img', { class: 'mark', src: url('m' + s, () => drawMark(s)), alt: '' });
/** Rules text with {burn} and friends drawn as marks. */
export function rich(text: string): HTMLElement {
  const n = el('span', {});
  for (const bit of text.split(/(\{\w+\})/)) {
    const m = /^\{(\w+)\}$/.exec(bit);
    if (m) n.append(el('span', { class: `kw kw-${m[1]}` }, mark(m[1] as Word), WORD_NAME[m[1] as Word])); else if (bit) n.append(bit);
  }
  return n;
}
/** Plain-language reminders for each status mentioned. */
export function glossary(...texts: string[]): HTMLElement {
  const seen = [...new Set(texts.join(' ').match(/\{\w+\}/g) ?? [])].map((s) => s.slice(1, -1) as Word);
  return div('glossary', ...seen.map((s) => el('p', {}, el('span', { class: `kw kw-${s}` }, mark(s), WORD_NAME[s]), ': ' + WORD_HELP[s] + '.')));
}

export const spellIcon = (id: string, scale = 1) => pic(drawIcon(id), scale);
export const guardIcon = (id: string, scale = 1) => pic(drawIcon(id), scale);
export const natureIcon = (id: string, scale = 1) => pic(drawNature(id), scale);
export const petPic = (p: { species: string; look: PetLook }, scale = 1, label?: string) => alive((b) => drawPet(p.species, p.look, b % 4), scale, label);

export const RARITY_NAME: Record<Rarity, string> = { plain: 'Plain', strange: 'Strange', singular: 'Singular' };
/** Rarity is always a word and a number of gems, never only a colour. */
export const rarityTag = (r: Rarity) => el('span', { class: `rarity r-${r}` }, ...Array.from({ length: r === 'plain' ? 1 : r === 'strange' ? 2 : 3 }, () => el('i', {})), RARITY_NAME[r]);

export function button(label: Child, onclick: () => void, cls = 'plain', extra: Props = {}): HTMLButtonElement {
  return el('button', { class: `btn ${cls}`, type: 'button', ...extra, onclick: () => { wake(); play.tap(); onclick(); } }, label);
}

const root = () => document.getElementById('ui')!;
/** Replace the current screen. */
export function show(...kids: Child[]): void {
  root().replaceChildren(...kids.filter((c): c is Node | string => !!c));
}
/** A sheet that slides up over the screen. Returns a function that closes it. */
export function sheet(title: string, body: Child[], cls = ''): () => void {
  const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 160); document.removeEventListener('keydown', esc); };
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  const shade = div('shade');
  shade.addEventListener('click', () => { play.back(); close(); });
  const wrap = div(`sheet ${cls}`, shade, el('section', { class: 'sheet-body', role: 'dialog', 'aria-label': title }, div('sheet-head', el('h2', {}, title), el('button', { class: 'btn plain close', type: 'button', 'aria-label': 'Close', onclick: () => { play.back(); close(); } }, 'Close')), div('scroll', ...body)));
  document.addEventListener('keydown', esc);
  root().append(wrap);
  return close;
}

/** Enlarge a picture by the biggest whole number that fits the space around it. */
export function fit(c: HTMLCanvasElement, most: number): void {
  const box = c.parentElement!.getBoundingClientRect(), px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px'));
  const k = Math.max(1, Math.min(most, Math.floor(Math.min(box.height / (c.height * px), box.width / (c.width * px)))));
  c.style.width = `${c.width * px * k}px`;
  c.style.height = `${c.height * px * k}px`;
}
