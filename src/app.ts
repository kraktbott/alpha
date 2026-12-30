import type Phaser from 'phaser';
import { drawWand, lookOf } from './art/wand';
import { drawWizard, POSES } from './art/wizards';
import { COLORS, drawYou, PARTS, randomLook, WIZARDS_POSSIBLE, type Look } from './art/you';
import { RAMPS } from './art/palette';
import { play, setAudio, setMood, wake } from './audio/sound';
import { nodes, partners, spellNode } from './content/links';
import { SPECIES } from './content/pets';
import { FIRST_BOOKS, RIVALS, type Rival } from './content/rivals';
import { FIRST_NATURES, NATURES, SPELLS } from './content/spells';
import { wandFrom } from './content/wands';
import type { Display } from './game/display';
import { standing, type Arena, type Bout, type Fighter } from './game/arena';
import type { Home } from './game/home';
import { duel } from './sim/duel';
import { report } from './sim/report';
import { rng } from './sim/rng';
import type { Loadout, Pet, Wand } from './sim/types';
import { load, myLoadout, myPet, myWand, newSeed, petOf, randomName, rollPet, rollWand, save, storageBlocked, store, wipe, type OwnedPet, type OwnedWand } from './state/save';
import { duelHud, placeWords } from './ui/duelhud';
import { alive, button, div, el, fit, glossary, natureIcon, petPic, pic, rarityTag, repaint, rich, sheet, show, spellIcon, type Child } from './ui/kit';

let game: Phaser.Game, view: Display;
const p = (text: Child, cls = '') => el('p', { class: cls }, text);
const home = () => game.scene.getScene('home') as Home;

export function start(g: Phaser.Game, d: Display): void {
  game = g; view = d;
  load();
  applySettings();
  title();
}
function applySettings(): void {
  document.body.classList.toggle('calm', save.settings.calm);
  setAudio(save.settings.sound, save.settings.music);
}
function toHome(): void {
  if (game.scene.isActive('arena')) { (game.scene.getScene('arena') as Arena).abandon(); game.scene.stop('arena'); }
  if (!game.scene.isActive('home')) game.scene.start('home'); else home().refresh();
  setMood('castle');
}
const nextRival = (): Rival => RIVALS.find((r) => !save.beaten.includes(r.id)) ?? RIVALS[RIVALS.length - 1]!;

// ---------------------------------------------------------------- title and home
function title(): void {
  toHome();
  show(div('screen', el('h1', { class: 'logo' }, 'Crookwick'), div('grow'),
    button(save.made ? 'Come in' : 'Knock on the door', () => (save.made ? atHome() : save.pets.length ? welcome() : save.wands.length ? petNight() : mirror(true)), 'gold')));
}
/** The opening is over: from here on there is a wizard, a wand and a pet. */
function welcome(): void { save.made = true; store(); prepare(RIVALS[0]!); }
/** If the game was closed before a rival's gift was opened, it is still by the door. */
function owed(): boolean { const r = RIVALS.find((x) => x.id === save.owed); if (r) gift(r); return !!r; }
function gift(r: Rival): void {
  const done = () => (save.beaten.length === RIVALS.length ? finale() : ladder());
  save.owed = '';
  if (r.gift === 'wand') ceremony(rollWand(), `${r.name} left this by the door`, done); else petMeets(rollPet(), `${r.name} was not the only one at the gate`, done);
}
function atHome(): void {
  toHome();
  if (owed()) return;
  const r = nextRival(), done = save.beaten.length === RIVALS.length;
  show(div('screen',
    div('home-top', div('plate', el('div', {}, save.name), el('div', { class: 'small dim' }, `${NATURES[save.nature]!.name} wizard, ${save.beaten.length} of ${RIVALS.length} rivals beaten`)), button('Menu', settings)),
    storageBlocked() ? p('This browser is not letting the castle save. Progress will be lost when you leave.', 'plate small') : null,
    div('grow'),
    div('row', button('Mirror', () => mirror(false)), button('Wands', () => wandRack(atHome)), button('Pets', () => petDen(atHome))),
    button(done ? 'Duel again' : `Duel ${r.name}`, () => (done || save.beaten.length ? ladder() : prepare(r)), 'gold')));
}
function settings(): void {
  const s = save.settings;
  const flip = (label: string, k: keyof typeof s) => { const b = button('', () => { s[k] = !s[k]; label_(); applySettings(); store(); }); const label_ = () => { b.textContent = `${label}: ${s[k] ? 'on' : 'off'}`; b.setAttribute('aria-pressed', String(s[k])); }; label_(); return b; };
  let sure = false;
  const wipeBtn = button('Start over', () => { if (!sure) { sure = true; wipeBtn.textContent = 'Really? This forgets everything'; return; } wipe(); store(); applySettings(); close(); title(); });
  const close = sheet('Menu', [flip('Sounds', 'sound'), flip('Music', 'music'), flip('Less motion', 'calm'), wipeBtn, p('Your progress is kept in this browser, on this device.', 'small dim')]);
}

// ---------------------------------------------------------------- the mirror: making your wizard
function mirror(first: boolean): void {
  const look: Look = { ...save.look };
  let tab = 'hat';
  const wand = save.wands.length ? lookOf(myWand().parts, myWand().rarity) : null;
  let beat = 0;
  const image = pic(drawYou(look, wand, POSES[0]!), 1, 'Your wizard');
  const draw = () => repaint(image, drawYou(look, wand, POSES[beat % 4]!));
  const timer = setInterval(() => { if (!image.isConnected) { clearInterval(timer); return; } beat++; draw(); }, 230);
  const name = el('input', { class: 'name', value: save.name, maxlength: 24, 'aria-label': 'Your name', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
  const opts = div('steps'), tabs = div('tabs');
  const step = (label: string, key: keyof Look, names: readonly string[]) => {
    const what = el('span', {}, names[look[key]]!);
    const go = (d: number) => { look[key] = (look[key] + d + names.length) % names.length; what.textContent = names[look[key]]!; draw(); };
    return div('step', button('\u2039', () => go(-1), 'plain', { 'aria-label': `Previous ${label}` }), el('span', {}, el('span', { class: 'what' }, label), what), button('\u203a', () => go(1), 'plain', { 'aria-label': `Next ${label}` }));
  };
  const colors = (label: string, key: 'hatColor' | 'hairColor' | 'robeColor' | 'trim') => {
    const row = div('swatches', ...COLORS.map((c, i) => { const i_ = el('i', {}); i_.style.background = RAMPS[c][Math.floor(RAMPS[c].length / 2) + (c === 'wood' ? 0 : c === 'night' ? 0 : 0)]!; return el('button', { class: `swatch${look[key] === i ? ' sel' : ''}`, type: 'button', 'aria-label': `${label}: ${PARTS.color[i]}`, onclick: () => { play.place(); look[key] = i; [...row.children].forEach((x, j) => x.classList.toggle('sel', j === i)); draw(); } }, i_); }));
    return row;
  };
  const TABS: Record<string, [string, () => HTMLElement[]]> = {
    hat: ['Hat', () => [step('Hat', 'hat', PARTS.hat), colors('Hat colour', 'hatColor')]],
    hair: ['Hair', () => [step('Hair', 'hair', PARTS.hair), colors('Hair colour', 'hairColor')]],
    face: ['Face', () => [step('Skin', 'skin', PARTS.skin), step('Eyes', 'eyes', PARTS.eyes), step('Beard', 'beard', PARTS.beard)]],
    robe: ['Robe', () => [step('Robe', 'robe', PARTS.robe), colors('Robe colour', 'robeColor'), colors('Trim colour', 'trim')]],
  };
  const paintTabs = () => {
    tabs.replaceChildren(...Object.entries(TABS).map(([k, [label]]) => button(label, () => { tab = k; paintTabs(); }, k === tab ? 'plain on' : 'plain', { 'aria-pressed': String(k === tab) })));
    opts.replaceChildren(...TABS[tab]![1]());
  };
  paintTabs();
  opts.style.minHeight = '156px';
  const keep = () => { Object.assign(save.look, look); save.name = name.value.trim().slice(0, 24) || randomName(); store(); };
  show(div('screen veil',
    el('h2', { class: 'center' }, first ? 'Who is in the mirror?' : 'The mirror'),
    name,
    div('stage', image),
    button('Surprise me', () => { Object.assign(look, randomLook(rng(newSeed()))); play.place(); draw(); paintTabs(); }),
    tabs, opts,
    first ? p(`One of ${Math.floor(WIZARDS_POSSIBLE / 1e6)} million possible wizards. You can change it later.`, 'small dim center') : null,
    button(first ? 'That is me' : 'Done', () => { keep(); if (first) natures(true, wandNight); else atHome(); }, 'gold')));
  fit(image, 3);
}
function natures(first: boolean, then: () => void): void {
  let chosen = save.nature;
  const list = div('scroll grow'), known = [...FIRST_NATURES, ...(save.beaten.includes('tam') ? ['grave'] : [])];
  const paint = () => list.replaceChildren(...known.map((id) => { const n = NATURES[id]!; return el('button', { class: `tile card${id === chosen ? ' on' : ''}`, type: 'button', 'aria-pressed': String(id === chosen), onclick: () => { wake(); play.place(); chosen = id; const y = list.scrollTop; paint(); list.scrollTop = y; } }, natureIcon(id), el('span', {}, el('b', {}, n.name), el('p', {}, rich(n.text)), id === chosen ? el('p', { class: 'flavor' }, n.flavor) : null)); }));
  paint();
  show(div('screen veil', el('h2', { class: 'center' }, 'What is your nature?'), list, button(first ? 'Yes, that' : 'Done', () => { save.nature = chosen; if (first) save.book = [...(FIRST_BOOKS[chosen] ?? save.book)]; store(); then(); }, 'gold')));
}

// ---------------------------------------------------------------- wands
const wandPic = (w: ReturnType<typeof wandFrom>, scale = 1) => alive((b) => drawWand(lookOf(w.parts, w.rarity), b), scale, w.name);
const paceText = (w: Wand) => `${w.speed >= 12 ? 'Quick' : w.speed >= 10 ? 'Steady' : 'Heavy'}: ${w.hp} health, speed ${w.speed}`;
const wandFacts = (w: Wand): HTMLElement[] => [div('row facts', rarityTag(w.rarity), el('span', { class: 'small dim' }, paceText(w))), div('lines', ...w.lines.map((l) => p(rich(l.text))))];
/** The first wand: three lights in the dark wood. Any of them will do. One of them is yours. */
function wandNight(): void {
  setMood('hush');
  const three: OwnedWand[] = [0, 1, 2].map(() => ({ seed: newSeed(), rarity: 'plain', duels: 0, wins: 0 }));
  show(div('screen veil', el('h2', { class: 'center' }, 'Three lights in the wood'), p('Each one is a wand. No two have ever been alike. Go to the one that is looking at you.', 'center'),
    div('stage', div('wands', ...three.map((o, i) => el('button', { class: 'wandpick', type: 'button', 'aria-label': `Wand ${i + 1}`, onclick: () => { wake(); play.tap(); ceremony(o, 'It was always going to be this one', petNight); } }, wandPic(wandFrom(o.seed, o.rarity)))))),
    p('Tap a wand', 'center dim')));
}
/** Every new wand gets a moment to itself. */
function ceremony(o: OwnedWand, lead: string, then: () => void): void {
  const w = wandFrom(o.seed, o.rarity);
  save.wands.push(o);
  if (save.wands.length === 1) save.wand = 0;
  save.dry = o.rarity === 'singular' ? 0 : save.dry + 1;
  store();
  setMood('hush');
  play.reveal(o.rarity);
  const first = save.wands.length === 1, i = save.wands.length - 1;
  const image = wandPic(w);
  image.classList.add('reveal');
  show(div('screen veil', p(lead, 'center dim'), div('stage', image),
    div('after col', el('h2', { class: 'center' }, w.name), div('panel col', ...wandFacts(w), p(w.story, 'flavor'))),
    div('after', first ? wide('Take it', then) : div('row', button('Keep mine', then), button('Bond with it', () => { save.wand = i; store(); then(); }, 'gold')))));
  fit(image, 2);
}
const wide = (label: string, go: () => void) => { const b = button(label, go, 'gold'); b.style.width = '100%'; return b; };
function wandRack(back: () => void): void {
  const close = sheet('Your wands', [
    ...save.wands.map((o, i) => [o, i] as const).sort((a, b) => Number(b[1] === save.wand) - Number(a[1] === save.wand) || b[1] - a[1]).map(([o, i]) => { const w = wandFrom(o.seed, o.rarity), mine = i === save.wand; return el('button', { class: `tile card${mine ? ' on' : ''}`, type: 'button', onclick: () => { play.place(); save.wand = i; store(); close(); back(); } }, wandPic(w), div('col', el('b', {}, w.name), ...wandFacts(w), p(w.story, 'flavor'), p(`${mine ? 'Bonded. ' : ''}${o.duels} ${o.duels === 1 ? 'duel' : 'duels'}, ${o.wins} won`, 'small dim'))); }),
    p('Beat rivals to find more wands.', 'small dim'),
  ]);
}

// ---------------------------------------------------------------- pets
const petFacts = (x: Pet): HTMLElement[] => [div('row facts', rarityTag(x.rarity), el('span', { class: 'small dim' }, `${x.temper} ${SPECIES[x.species]!.name}, ${x.hp} health, speed ${x.speed}`)), div('lines', p(rich(x.act.text)), ...x.lines.map((l) => p(rich(l.text))))];
function petNight(): void {
  const o = rollPet();
  o.rarity = 'plain';
  petMeets(o, 'Something has followed you home', welcome);
}
function petMeets(o: OwnedPet, lead: string, then: () => void): void {
  save.pets.push(o);
  store();
  play.reveal(o.rarity);
  const x = petOf(o), image = petPic(x, 1, x.name), first = save.pets.length === 1, i = save.pets.length - 1;
  image.classList.add('reveal');
  show(div('screen veil', p(lead, 'center dim'), div('stage', image), div('after col', el('h2', { class: 'center' }, x.name), div('panel col', ...petFacts(x), p(SPECIES[x.species]!.about, 'flavor'))),
    div('after', first ? wide('Let it in', then) : div('row', button('Let it settle in', then), button('Take it along', () => { save.pet = i; store(); then(); }, 'gold')))));
  fit(image, 4);
}
function petDen(back: () => void): void {
  const close = sheet('Your pets', [...save.pets.map((o, i) => { const x = petOf(o); return el('button', { class: `tile card${i === save.pet ? ' on' : ''}`, type: 'button', onclick: () => { play.place(); save.pet = i; store(); close(); back(); } }, petPic(x), div('col', el('b', {}, x.name), ...petFacts(x))); }), p('Beat rivals to meet more pets.', 'small dim')]);
}

// ---------------------------------------------------------------- rivals and getting ready
const BROW: Record<string, number> = { loam: 11, isolde: 11, ottoline: 12, vesper: 12 };
const face = (r: Rival) => { const c = pic(drawWizard(r.id, POSES[0]!)); c.style.top = `calc(var(--px) * -${BROW[r.id] ?? 16})`; return div('crop slot', c); };
function ladder(): void {
  toHome();
  const next = nextRival();
  show(div('screen veil', el('h2', { class: 'center' }, 'Who is at the gate?'), div('scroll grow', ...RIVALS.map((r, i) => {
    const beaten = save.beaten.includes(r.id), open = beaten || r === next;
    return el('button', { class: 'tile card', type: 'button', disabled: !open, 'data-next': r === next, onclick: () => { play.tap(); prepare(r); } }, open ? face(r) : div('crop slot'), el('span', {}, el('b', {}, open ? r.name : 'Somebody'), p(open ? `${r.title}${beaten ? ', beaten' : ''}` : `Beat ${RIVALS[i - 1]!.name} first`, 'dim'), open ? p(r.plan, 'small') : null));
  })), button('Back', atHome)));
  document.querySelector('[data-next]')?.scrollIntoView({ block: 'center' });
}
function lookCloser(r: Rival): void {
  const l = r.loadout, texts = [l.nature.text, l.pet.act.text, ...l.wand.lines.map((x) => x.text), ...l.pet.lines.map((x) => x.text), ...l.spells.map((s) => s.text)];
  sheet(r.name, [p(r.about, 'flavor'), p(r.plan),
    el('h3', {}, 'Their book, in order'), ...l.spells.map((s, i) => div('tile', spellIcon(s.id), el('span', {}, el('b', {}, `${i + 1}. ${s.name}`), p(rich(s.text))))),
    el('h3', {}, `Nature: ${l.nature.name}`), p(rich(l.nature.text)),
    el('h3', {}, l.wand.name), p(paceText(l.wand), 'small dim'), div('lines', ...l.wand.lines.map((x) => p(rich(x.text)))), p(l.wand.story, 'flavor'),
    el('h3', {}, l.pet.name), div('row', petPic(l.pet as unknown as Parameters<typeof petPic>[0]), div('lines', p(rich(l.pet.act.text)), ...l.pet.lines.map((x) => p(rich(x.text))))),
    el('h3', {}, 'What the words mean'), glossary(...texts)]);
}
function prepare(r: Rival, picked = 0): void {
  toHome();
  let slot = picked;
  const book = div('book'), tray = div('tray'), about = div('about panel scroll'), kit = div('kit');
  const again = () => prepare(r, slot);
  const describe = (id: string) => {
    const s = SPELLS[id]!, l = myLoadout(), with_ = partners(spellNode(s), l);
    about.replaceChildren(el('div', {}, el('b', {}, s.name), el('p', {}, rich(s.text)), with_.length ? p(`Works with ${with_.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, 'links') : p(s.flavor, 'flavor')));
    about.append(glossary(s.text)); about.scrollTop = 0;
  };
  const paint = () => {
    const names = save.book.map((id, i) => el('button', { class: `slot${i === slot ? ' on' : ''}`, type: 'button', 'aria-label': `Spell ${i + 1}: ${SPELLS[id]!.name}`, onclick: () => { play.tap(); slot = i; paint(); describe(save.book[i]!); } }, spellIcon(id), el('span', {}, SPELLS[id]!.name)));
    book.replaceChildren(names[0]!, '\u203a', names[1]!, '\u203a', names[2]!);
    tray.replaceChildren(...save.spells.map((id) => {
      const at = save.book.indexOf(id);
      return el('button', { class: `card${at >= 0 ? ' used' : ''}`, 'data-n': at + 1, type: 'button', 'aria-label': SPELLS[id]!.name, onclick: () => {
        play.place();
        if (at >= 0 && at !== slot) [save.book[at], save.book[slot]] = [save.book[slot]!, save.book[at]!];
        else save.book[slot] = id;
        store(); paint(); describe(id);
      } }, spellIcon(id));
    }));
    const w = myWand(), x = myPet();
    const wandTop = pic(drawWand(lookOf(w.parts, w.rarity))); wandTop.style.marginTop = 'calc(var(--px) * -4)';
    kit.replaceChildren(
      button(div('col center', natureIcon(save.nature), el('span', {}, NATURES[save.nature]!.name)), () => natures(false, again), 'plain', { 'aria-label': `Nature: ${NATURES[save.nature]!.name}` }),
      button(div('col center', div('tip-only', wandTop), el('span', {}, 'Wand')), () => wandRack(again), 'plain', { 'aria-label': `Wand: ${w.name}` }),
      button(div('col center', div('tip-only', petPic(x)), el('span', {}, x.name)), () => petDen(again), 'plain', { 'aria-label': `Pet: ${x.name}` }));
  };
  paint(); describe(save.book[slot]!);
  const newcomer = save.duels === 0;
  show(div('screen veil prep',
    div('versus panel gate', face(r), div('col', el('b', { class: 'kw-power' }, r.name), p(newcomer ? `\u201c${r.hello}\u201d` : r.plan, 'small'), button('Look closer', () => lookCloser(r)))),
    p(newcomer ? 'Your book is cast in this order, over and over. Tap a slot, then a spell.' : 'Your book, in order', `small dim${newcomer ? '' : ' spare'}`),
    book, tray, about, div('grow'), kit,
    div('row', button('Back', () => (save.beaten.length ? ladder() : atHome())), (() => { const b = button('Duel', () => fight(r), 'gold'); b.style.flex = '2'; return b; })())));
}

// ---------------------------------------------------------------- the duel
export const me = (l: Loadout = myLoadout()): Fighter => { const w = myWand(), look = lookOf(w.parts, w.rarity); return { loadout: l, key: 'me', draw: (pose) => drawYou(save.look, look, pose) }; };
function fight(r: Rival, seed = newSeed()): void {
  const sides = [me(), { loadout: r.loadout, key: r.id, draw: (pose) => drawWizard(r.id, pose) } as Fighter] as const;
  const loadouts = [sides[0].loadout, sides[1].loadout] as const, result = duel(loadouts, seed);
  const arena = game.scene.getScene('arena') as Arena;
  const speed = button('', () => { save.settings.fast = !save.settings.fast; store(); pace(); });
  const pace = () => { arena.pace = save.settings.fast ? 2 : 1; speed.textContent = save.settings.fast ? 'Speed 2\u00d7' : 'Speed 1\u00d7'; };
  const parts = duelHud(sides, [save.name, r.name], div('controls', speed, button('Skip', () => arena.skip())));
  show(parts.node);
  const box = parts.node.getBoundingClientRect(), foe = parts.foe.getBoundingClientRect(), mine = parts.me.getBoundingClientRect();
  const top = (foe.bottom - box.top) / view.px, bottom = (box.bottom - mine.top) / view.px, { foeY, meY } = standing(view.h, top, bottom);
  placeWords(parts.node, (foeY + 7) * view.px, (foeY + 18 + (meY - 66 - foeY - 18) / 2) * view.px - 22, (meY - 72) * view.px);
  setMood('duel');
  const bout: Bout = { sides, result, hud: parts.hud, top, bottom, done: () => after(r, loadouts, result) };
  if (game.scene.isActive('home')) game.scene.stop('home');
  if (game.scene.isActive('arena')) arena.abandon();
  game.scene.start('arena', bout);
  pace();
}
function after(r: Rival, loadouts: readonly [Loadout, Loadout], result: ReturnType<typeof duel>): void {
  const rep = report(loadouts, result), firstWin = rep.won && !save.beaten.includes(r.id), w = save.wands[save.wand]!;
  save.duels++; w.duels++; if (rep.won) w.wins++;
  if (firstWin) { save.beaten.push(r.id); save.owed = r.id; if (!save.spells.includes(r.teaches)) save.spells.push(r.teaches); }
  store();
  setMood('castle');
  if (rep.won) play.win(); else play.lose();
  const facts = div('panel col',
    p(rep.why),
    rep.combo.n > 1 ? div('fact', el('span', {}, rep.combo.mine ? 'Best combo' : 'Their combo'), el('span', {}, `\u00d7${rep.combo.n}: ${rep.combo.names.join(', then ')}`)) : null,
    ...rep.causes.slice(0, 3).map((c) => div('fact', el('span', {}, `${c.n} damage`), el('span', {}, c.name))),
    rep.tip ? el('p', { class: 'kw-power' }, `Try this: ${rep.tip}`) : null);
  show(div('screen veil', div('grow'), el('h1', { class: `verdict${rep.won ? '' : ' lost'}` }, rep.won ? 'You won' : 'You fell'),
    div('versus', face(r), p(`\u201c${rep.won ? r.lose : r.win}\u201d`)),
    facts,
    firstWin ? div('versus panel', spellIcon(r.teaches), div('col', p(`${r.name} moves in, and teaches you ${SPELLS[r.teaches]!.name}.`, 'kw-power'), p(rich(SPELLS[r.teaches]!.text), 'small'))) : null,
    div('grow'),
    firstWin ? wide('See what they left', () => gift(r)) : div('col', div('row', button('Rematch', () => fight(r)), button(rep.won ? 'Other rivals' : 'Back', () => (save.beaten.length ? ladder() : atHome()))), wide('Change my build', () => prepare(r)))));
}
function finale(): void {
  toHome();
  show(div('screen veil', div('grow'), el('h1', { class: 'verdict' }, 'All six'), div('panel col', p('Every rival at the gate now lives in your castle. Two of them have already argued about the kettle.'), p('That is the end of this early build. You can still duel any of them again, with any wand you like.', 'dim')), div('grow'), wide('Back to the castle', atHome)));
}

/** For automated play-throughs only. */
export const probe = { get save() { return save; }, nodes: () => nodes(myLoadout()) };
