import type Phaser from 'phaser';
import { drawWand, lookOf } from './art/wand';
import { drawWizard, POSES } from './art/wizards';
import { COLORS, drawYou, PARTS, randomLook, WIZARDS_POSSIBLE, type Look } from './art/you';
import { RAMPS } from './art/palette';
import { play, setAudio, setMood, wake } from './audio/sound';
import { boonName, boonText, charmLine, type Boon } from './content/boons';
import type { Foe } from './content/foes';
import { SPECIES } from './content/pets';
import { RIVALS } from './content/rivals';
import { ROOMS } from './content/rooms';
import { FIRST_SCHOOLS, NATURES, SCHOOL_IDS, SCHOOLS } from './content/spells';
import { wandFrom, type WandParts } from './content/wands';
import type { Display } from './game/display';
import { CLOSE, standing, type Arena, type Bout, type Fighter } from './game/arena';
import type { Home } from './game/home';
import { act, copy, legal, lineup } from './sim/duel';
import { report } from './sim/report';
import { rng } from './sim/rng';
import type { Action, Pet, School, Wand } from './sim/types';
import { answer, buy, costOf, duelSeed, floorOf, foeOf, isBoss, levelFrom, luck, maxed, myLoadout, power, resume, roomLevel, settle, startClimb, takeBoon, xpNeed, type Spoils } from './state/climb';
import { load, myPet, myWand, newSeed, newWand, petOf, randomName, rollPet, rollWand, save, storageBlocked, store, wandOf, wipe, type Climb, type OwnedPet, type OwnedWand } from './state/save';
import { battle, placeWords } from './ui/battle';
import { alive, button, div, el, fit, glossary, mark, natureIcon, petPic, pic, rarityTag, repaint, rich, sheet, show, spellIcon, type Child } from './ui/kit';
import { scaleText, short } from './ui/words';

let game: Phaser.Game, view: Display;
const p = (text: Child | Child[], cls = '') => el('p', { class: cls }, ...(Array.isArray(text) ? text : [text]));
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
const ends = (n: number) => el('span', { class: 'kw kw-ends' }, mark('ends'), short(n));

// ---------------------------------------------------------------- title and home
function title(): void {
  toHome();
  show(div('screen', el('h1', { class: 'logo' }, 'Crookwick'), div('grow'),
    button(save.made ? 'Come in' : 'Knock on the door', () => (save.made ? atHome() : save.pets.length ? welcome() : save.wands.length ? petNight() : mirror(true)), 'gold')));
}
/** The opening is over: from here on there is a wizard, a wand and a pet. */
function welcome(): void { save.made = true; startClimb(); store(); onward(); }
function atHome(): void {
  toHome();
  const c = save.climb;
  show(div('screen',
    div('home-top', div('plate', el('div', {}, save.name), el('div', { class: 'small dim' }, `Level ${save.level} ${NATURES[save.nature]!.name} wizard`), el('div', { class: 'small' }, `Strength ${short(power())}`), el('div', { class: 'small row' }, ends(save.ends), save.best ? el('span', { class: 'dim' }, `Best: floor ${save.best}`) : null)), button('Menu', settings)),
    storageBlocked() ? p('This browser is not letting the castle save. Progress will be lost when you leave.', 'plate small') : null,
    div('grow'),
    div('row', button('Mirror', () => mirror(false)), button('Wands', () => wandRack(atHome)), button('Pets', () => petDen(atHome)), button('Castle', castleRooms, ROOMS.some((r) => !maxed(r) && save.ends >= costOf(r)) ? 'plain news' : 'plain')),
    button(c ? `Climb on: duel ${c.won + 1}` : 'Climb the hill', () => { if (!save.climb) { startClimb(); store(); } onward(); }, 'gold')));
}
/** Go to wherever the climb was left. */
function onward(): void {
  const c = save.climb;
  if (!c) atHome(); else if (c.stage === 'duel') fight(c); else if (c.stage === 'chest') chest(c); else if (c.stage === 'boon') boons(c); else prepare(c);
}
function castleRooms(): void {
  let first = true;
  const list = div('col'), close = sheet('The castle', [list]);
  void close;
  const paint = () => {
    list.replaceChildren(p(['Rooms make you stronger for good. You have ', ends(save.ends), '.']), ...ROOMS.map((r) => {
      const own = save.rooms[r.id] ?? 0, who = RIVALS.find((x) => x.id === r.resident)!, home_ = save.residents.includes(who.id), cost = costOf(r), full = maxed(r);
      const b = button(full ? 'Finished' : el('span', { class: 'row' }, own ? 'Improve' : 'Open', ends(cost)), () => { if (buy(r)) { play.coins(); store(); paint(); } else play.no(); }, !full && save.ends >= cost ? 'gold' : 'plain', { 'aria-label': `${own ? 'Improve' : 'Open'} ${r.name}, ${cost} candle ends` });
      b.disabled = full || save.ends < cost;
      return div('card room', home_ ? rivalFace(who.id) : div('crop slot nobody', '?'), div('col', el('b', {}, r.name, own ? el('span', { class: 'dim nowrap' }, ` level ${own}`) : null), p(r.about, 'flavor'), p([el('b', { class: 'lead' }, 'Each level: '), rich(`${r.each}.`)]), p(home_ ? `${who.name} lives here: worth 2 extra levels.` : 'Somebody could live here. Beat them on the hill first.', 'small dim')), b);
    }));
    if (first) { first = false; list.closest('.scroll')?.scrollTo(0, 0); }
  };
  paint();
  // The buttons at home show what can be afforded, so refresh them when the sheet closes.
  document.querySelector('.sheet .close')?.addEventListener('click', atHomeSoon);
  document.querySelector('.sheet .shade')?.addEventListener('click', atHomeSoon);
}
const atHomeSoon = () => { setTimeout(atHome, 170); };
function settings(): void {
  const s = save.settings;
  const flip = (label: string, k: keyof typeof s) => { const b = button('', () => { s[k] = !s[k]; label_(); applySettings(); store(); }); const label_ = () => { b.textContent = `${label}: ${s[k] ? 'on' : 'off'}`; b.setAttribute('aria-pressed', String(s[k])); }; label_(); return b; };
  let sure = false;
  const wipeBtn = button('Start over', () => { if (!sure) { sure = true; wipeBtn.textContent = 'Really? This forgets everything'; return; } wipe(); store(); applySettings(); close(); title(); });
  const close = sheet('Menu', [flip('Sounds', 'sound'), flip('Music', 'music'), flip('Less motion', 'calm'), flip('Faster duels', 'fast'), flip('Cast with one tap', 'quick'), wipeBtn, p('Your progress is kept in this browser, on this device.', 'small dim')]);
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
  const list = div('scroll grow'), known = Object.keys(NATURES);
  const paint = () => list.replaceChildren(...known.map((id) => { const n = NATURES[id]!; return el('button', { class: `tile card${id === chosen ? ' on' : ''}`, type: 'button', 'aria-pressed': String(id === chosen), onclick: () => { wake(); play.place(); chosen = id; const y = list.scrollTop; paint(); list.scrollTop = y; } }, natureIcon(id), el('span', {}, el('b', {}, n.name), el('p', {}, rich(n.text)), first ? el('p', { class: 'small dim' }, `Begins with ${FIRST_SCHOOLS[id]!.map((x) => SCHOOLS[x]!.name).join(', ')}`) : null, id === chosen ? el('p', { class: 'flavor' }, n.flavor) : null)); }));
  paint();
  show(div('screen veil', el('h2', { class: 'center' }, 'What is your nature?'), list, button(first ? 'Yes, that' : 'Done', () => { save.nature = chosen; if (first) { save.known = [...FIRST_SCHOOLS[chosen]!]; save.schools = [...FIRST_SCHOOLS[chosen]!]; } store(); then(); }, 'gold')));
}

// ---------------------------------------------------------------- wands
const wandPic = (w: ReturnType<typeof wandFrom>, scale = 1) => alive((b) => drawWand(lookOf(w.parts, w.rarity), b), scale, w.name);
const magicText = (w: Wand) => `${w.hp} health. Holds ${w.hold} {magic}, and ${w.flow} return each turn.`;
const levelText = (wins: number) => { const l = levelFrom(wins); return `Level ${l.level}. Next in ${l.need - l.into} ${l.need - l.into === 1 ? 'win' : 'wins'}`; };
const wandFacts = (w: Wand, own?: OwnedWand): HTMLElement[] => [div('row facts', rarityTag(w.rarity), own?.duels ? el('span', { class: 'small dim' }, levelText(own.wins)) : null), p(rich(magicText(w)), 'small'), div('lines', ...w.lines.map((l) => p(rich(l.text))), ...(own?.grown ?? []).map((c) => el('p', { class: 'learned' }, rich(charmLine(c).text), el('small', {}, ' learned'))))];
/** The first wand: three lights in the dark wood. Any of them will do. One of them is yours. */
function wandNight(): void {
  setMood('hush');
  const three = [0, 1, 2].map(() => newWand(newSeed(), 'plain'));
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
    div('after col', el('h2', { class: 'center name' }, w.name), div('panel col', ...wandFacts(w), p(w.story, 'flavor'))),
    div('after', first ? wide('Take it', then) : div('row', button('Keep mine', then), button('Bond with it', () => { save.wand = i; store(); then(); }, 'gold')))));
  fit(image, 2);
}
const wide = (label: string, go: () => void) => { const b = button(label, go, 'gold'); b.style.width = '100%'; return b; };
function wandRack(back: () => void): void {
  const rank = { plain: 0, strange: 1, singular: 2 } as const;
  const close = sheet('Your wands', [
    ...save.wands.map((o, i) => [o, i] as const).sort((a, b) => Number(b[1] === save.wand) - Number(a[1] === save.wand) || rank[b[0].rarity] - rank[a[0].rarity] || b[0].wins - a[0].wins).map(([o, i]) => { const w = wandFrom(o.seed, o.rarity), mine = i === save.wand; return el('button', { class: `tile card${mine ? ' on' : ''}`, type: 'button', onclick: () => { play.place(); save.wand = i; store(); close(); back(); } }, wandPic(w), div('col', el('b', {}, w.name), ...wandFacts(w, o), p(w.story, 'flavor'), mine ? p('Bonded to you', 'small kw-power') : null)); }),
    p('Bosses guard more wands, and now and then somebody drops theirs. The bonded wand grows from every win, and learns from the spells you cast.', 'small dim'),
  ]);
}

// ---------------------------------------------------------------- pets
const petFacts = (x: Pet): HTMLElement[] => [div('row facts', rarityTag(x.rarity), el('span', { class: 'small dim' }, `${x.temper} ${SPECIES[x.species]!.name}`)), div('lines', p([el('b', {}, 'Each turn: '), rich(x.act.text)]), p([el('b', {}, `${x.trick.name}: `), rich(x.trick.text)]), ...x.lines.map((l) => p(rich(l.text))))];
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
  show(div('screen veil', p(lead, 'center dim'), div('stage', image), div('after col', el('h2', { class: 'center name' }, x.name), div('panel col', ...petFacts(x), p(SPECIES[x.species]!.about, 'flavor'))),
    div('after', first ? wide('Let it in', then) : div('row', button('Let it settle in', then), button('Take it along', () => { save.pet = i; store(); then(); }, 'gold')))));
  fit(image, 4);
}
function petDen(back: () => void): void {
  const close = sheet('Your pets', [...save.pets.map((o, i) => [o, i] as const).sort((a, b) => Number(b[1] === save.pet) - Number(a[1] === save.pet) || b[0].wins - a[0].wins).map(([o, i]) => { const x = petOf(o); return el('button', { class: `tile card${i === save.pet ? ' on' : ''}`, type: 'button', onclick: () => { play.place(); save.pet = i; store(); close(); back(); } }, petPic(x), div('col', el('b', {}, x.name), ...petFacts(x), p(levelText(o.wins), 'small dim'))); }), p('Bosses on the hill keep more of them. Pets grow with every win too.', 'small dim')]);
}

// ---------------------------------------------------------------- the climb: who is next, and getting ready
const BROW: Record<string, number> = { loam: 11, isolde: 11, ottoline: 12, vesper: 12 };
const crop = (c: HTMLCanvasElement, brow = 16) => { c.style.top = `calc(var(--px) * -${brow})`; return div('crop slot', c); };
const rivalFace = (id: string) => crop(pic(drawWizard(id, POSES[0]!)), BROW[id] ?? 16);
const wandLook = (w: Wand) => { const x = w as Wand & { parts?: WandParts }; return x.parts ? lookOf(x.parts, w.rarity) : null; };
const drawFoe = (f: Foe) => (f.look ? (pose: (typeof POSES)[number]) => drawYou(f.look!, wandLook(f.loadout.wand), pose) : (pose: (typeof POSES)[number]) => drawWizard(f.rival!.id, pose));
const face = (f: Foe) => (f.rival ? rivalFace(f.rival.id) : crop(pic(drawFoe(f)(POSES[0]!))));
const compare = (f: Foe, c: Climb): string => { const mine = myLoadout(c), r = f.loadout.might / Math.sqrt(mine.might * mine.vigor); return r < 0.75 ? 'much weaker than you' : r < 0.92 ? 'a little weaker than you' : r < 1.1 ? 'about as strong as you' : r < 1.35 ? 'stronger than you' : 'much stronger than you'; };
const spellRow = (s: School['spells'][number], might = 100) => div('tile spellrow', spellIcon(s.id), el('span', {}, el('b', {}, s.name, el('span', { class: 'cost' }, mark('magic'), String(s.cost))), p(rich(scaleText(s.text, might)))));

function lookCloser(f: Foe): void {
  const l = f.loadout, texts = [l.nature.text, l.pet.act.text, l.pet.trick.text, ...l.charms.map((x) => x.text), ...l.wand.lines.map((x) => x.text), ...l.pet.lines.map((x) => x.text), ...l.schools.flatMap((s) => s.spells.map((x) => x.text))];
  sheet(f.name, [p(f.about, 'flavor'), f.rival ? p(f.rival.plan) : null, p(`Strength ${short(l.might)}. ${Math.round((l.wand.hp * l.vigor) / 100)} health.`),
    ...l.schools.flatMap((s) => [el('h3', {}, s.name), ...s.spells.map((x) => spellRow(x, l.might))]),
    el('h3', {}, `Nature: ${l.nature.name}`), p(rich(l.nature.text)),
    el('h3', {}, l.wand.name), p(rich(magicText(l.wand)), 'small dim'), div('lines', ...l.wand.lines.map((x) => p(rich(x.text)))), p(l.wand.story, 'flavor'),
    el('h3', {}, l.pet.name), div('row', petPic(l.pet as unknown as Parameters<typeof petPic>[0]), div('lines', p(rich(l.pet.act.text)), p([el('b', {}, `${l.pet.trick.name}: `), rich(l.pet.trick.text)]), ...l.pet.lines.map((x) => p(rich(x.text))))),
    l.charms.length ? el('h3', {}, 'Charms') : null, l.charms.length ? div('lines', ...l.charms.map((x) => p(rich(x.text)))) : null,
    el('h3', {}, 'What the words mean'), glossary(...texts)], 'named');
}
/** What this climb has given you so far. */
function gains(c: Climb): void {
  const l = myLoadout(c), max = Math.round((l.wand.hp * l.vigor) / 100);
  sheet('This climb', [p(`${c.won} ${c.won === 1 ? 'duel' : 'duels'} won. Floor ${floorOf(c)}.`), p(`Health ${short(Math.round((max * c.worn) / 1000))} of ${short(max)}`), p(`Spells at ${c.might}%, health at ${c.vigor}% of your usual`), p(rich(`Holds ${l.wand.hold + (l.extraHold ?? 0)} {magic}, and ${l.wand.flow + (l.extraFlow ?? 0)} return each turn`)),
    el('h3', {}, 'Charms'), c.charms.length ? div('lines', ...c.charms.map((x) => p(rich(charmLine(x).text)))) : p('None yet. Win a duel to choose one.', 'dim')]);
}
function prepare(c: Climb, picked = 0): void {
  toHome();
  let slot = picked;
  const f = foeOf(c), first = save.duels === 0;
  const slots = div('book'), tray = div('tray'), about = div('about panel scroll'), kit = div('kit');
  const again = () => prepare(c, slot);
  const describe = (id: string) => { const s = SCHOOLS[id]!; about.replaceChildren(p([el('b', {}, s.name), ` ${s.plan}`]), ...s.spells.map((x) => spellRow(x, myLoadout(c).might))); about.scrollTop = 0; };
  const paint = () => {
    slots.replaceChildren(...save.schools.map((id, i) => el('button', { class: `slot${i === slot ? ' on' : ''}`, type: 'button', 'aria-label': `School ${i + 1}: ${SCHOOLS[id]!.name}`, onclick: () => { wake(); play.tap(); slot = i; paint(); describe(id); } }, natureIcon(id), el('span', {}, SCHOOLS[id]!.name))));
    const spare = save.known.filter((id) => !save.schools.includes(id));
    tray.replaceChildren(...spare.map((id) => el('button', { class: 'card', type: 'button', 'aria-label': `Bring ${SCHOOLS[id]!.name}`, onclick: () => { wake(); play.place(); save.schools[slot] = id; store(); paint(); describe(id); } }, natureIcon(id))));
    tray.hidden = !spare.length;
    const w = myWand(), x = myPet(), top = pic(drawWand(lookOf(w.parts, w.rarity)));
    top.style.marginTop = 'calc(var(--px) * -4)';
    kit.replaceChildren(
      button(div('col center', natureIcon(save.nature), el('span', {}, 'Nature')), () => natures(false, again), 'plain', { 'aria-label': `Nature: ${NATURES[save.nature]!.name}` }),
      button(div('col center', div('tip-only', top), el('span', {}, 'Wand')), () => wandRack(again), 'plain', { 'aria-label': `Wand: ${w.name}` }),
      button(div('col center', div('tip-only', petPic(x)), el('span', {}, x.name)), () => petDen(again), 'plain', { 'aria-label': `Pet: ${x.name}` }));
  };
  paint(); describe(save.schools[slot]!);
  const l = myLoadout(c), max = Math.round((l.wand.hp * l.vigor) / 100), fill = el('i', { class: 'hp' });
  fill.style.transform = `scaleX(${c.worn / 1000})`;
  const go = button('Duel', () => fight(c), 'gold'); go.style.flex = '2';
  show(div('screen veil prep',
    div('versus panel gate', face(f), div('col', el('div', { class: 'small dim' }, `Floor ${floorOf(c)}${isBoss(c) ? ', boss' : ''}: ${compare(f, c)}`), el('b', { class: 'kw-power' }, f.name), p(`\u201c${f.hello}\u201d`, 'small spare'), button('Look closer', () => lookCloser(f)))),
    first ? p('You bring three schools of magic. Tap one to see its spells.', 'small') : null,
    slots, tray, about, kit,
    c.won || c.charms.length ? el('button', { class: 'plate mine', type: 'button', 'aria-label': 'What this climb has given you', onclick: () => { wake(); play.tap(); gains(c); } }, el('span', {}, `Health ${short(Math.round((max * c.worn) / 1000))} / ${short(max)}`), div('bar', fill), el('span', { class: 'dim' }, `${c.charms.length} ${c.charms.length === 1 ? 'charm' : 'charms'}`)) : null,
    div('row', button('Home', atHome), go)));
}

// ---------------------------------------------------------------- the duel
const FIRST_HINTS = [
  ['Tap a spell to read it, and tap again to cast it. Each costs {magic}. Cast as many as you can pay for.', 'What you do not spend, you keep. Save up for the big spells in the bottom row.', 'End a turn with 2 {magic} left and you can set a hidden guard against their next turn.', 'Your pet acts by itself every turn. Its trick is free, but it needs a rest afterward.'],
  ['Tap their name at the top to see everything they could cast at you.', 'Your wand answers what happens. Look for spells that set it off.'],
];
function fight(c: Climb): void {
  const foe = foeOf(c);
  if (c.stage !== 'duel') { c.stage = 'duel'; c.moves = []; store(); }
  const { sides, duel, log } = resume(c, foe), begun = c.moves.length > 0;
  if (duel.winner !== null) { after(c, foe); return; }
  const w = myWand(), look = lookOf(w.parts, w.rarity), draw = drawFoe(foe);
  const cast: readonly [Fighter, Fighter] = [{ loadout: sides[0], key: 'me', draw: (pose) => drawYou(save.look, look, pose) }, { loadout: sides[1], key: foe.id, draw }];
  const arena = game.scene.getScene('arena') as Arena, from = begun ? copy(duel) : lineup(sides, duelSeed(c));
  let mine = true;
  const turn = async (): Promise<void> => {
    if (duel.turn === 1 || duel.winner !== null) screen.shut();
    while (duel.winner === null && duel.turn === 1) { const a = answer(c, foe, sides, duel); c.moves.push(a); arena.show(act(sides, duel, a)); }
    store();
    await arena.rest();
    if (!mine) return;
    if (duel.winner !== null) { mine = false; after(c, foe); } else screen.open(duel);
  };
  const go = (a: Action): void => {
    if (!mine || duel.turn !== 0 || !legal(sides, duel, a)) return;
    c.moves.push(a); store();
    arena.rush();
    arena.show(act(sides, duel, a));
    // Your own spells can be cast as fast as you can tap. The picture catches up.
    if (duel.turn === 0 && duel.winner === null) screen.open(duel); else void turn();
  };
  const menu = (): void => {
    let sure = false;
    const s = save.settings, leave = () => { mine = false; };
    const flip = (label: string, k: 'fast' | 'sound' | 'music') => { const b = button('', () => { s[k] = !s[k]; say(); applySettings(); pace(); store(); }), say = () => { b.textContent = `${label}: ${s[k] ? 'on' : 'off'}`; }; say(); return b; };
    const quit = button('Give up this climb', () => { if (!sure) { sure = true; quit.textContent = 'Really? The climb ends here'; return; } leave(); save.climb = null; save.duels++; store(); close(); atHome(); });
    const close = sheet('Paused', [flip('Faster duels', 'fast'), flip('Sounds', 'sound'), flip('Music', 'music'), button('Leave for now', () => { leave(); close(); atHome(); }), p('The duel will be here when you come back.', 'small dim'), quit]);
  };
  const pace = () => { arena.pace = save.settings.fast ? 1.8 : 1; };
  const screen = battle({ sides: cast, names: [save.name, foe.name], duel: from, hints: FIRST_HINTS[save.duels] ?? [], quick: save.settings.quick, go, look: () => lookCloser(foe), menu });
  show(screen.node);
  const box = screen.node.getBoundingClientRect(), top = (screen.foe.getBoundingClientRect().bottom - box.top) / view.px, bottom = (box.bottom - screen.me.getBoundingClientRect().top) / view.px, { foeY, meY } = standing(view.h, top, bottom);
  const close = meY - foeY < CLOSE;
  placeWords(screen.node, close ? (top + 3) * view.px : (foeY + 5) * view.px, (foeY + 14 + Math.max(0, meY - 60 - foeY - 14) / 2) * view.px - 22, close ? (top + 3) * view.px : (meY - 70) * view.px);
  setMood('duel');
  const bout: Bout = { sides: cast, duel: from, hud: screen.hud, top, bottom, ready: () => { if (!begun) arena.show(log); void turn(); } };
  if (game.scene.isActive('home')) game.scene.stop('home');
  if (game.scene.isActive('arena')) arena.abandon();
  game.scene.start('arena', bout);
  pace();
}

// ---------------------------------------------------------------- what comes after
function after(c: Climb, foe: Foe): void {
  const { sides, duel, log } = resume(c, foe), rep = report(sides, log, duel.winner!), floor = floorOf(c), best = save.best, got = settle(c, foe);
  store();
  setMood('castle');
  if (rep.won) play.win(); else play.lose();
  const facts = div('panel col',
    p(rep.why),
    rep.combo.n > 1 ? div('fact', el('span', {}, rep.combo.mine ? 'Best combo' : 'Their combo'), el('span', {}, `\u00d7${rep.combo.n}: ${rep.combo.names.slice(0, 3).join(', ')}`)) : null,
    ...rep.causes.slice(0, 3).map((x) => div('fact', el('span', {}, `${short(x.n)} damage`), el('span', {}, x.name))),
    rep.tip ? el('p', { class: 'kw-power' }, `Try this: ${rep.tip}`) : null);
  const said = div('versus', face(foe), p(`\u201c${rep.won ? foe.lose : foe.win}\u201d`));
  if (got) {
    show(div('screen veil', el('h1', { class: 'verdict' }, 'You won'), said, div('scroll grow', spoils(got), facts), wide(c.stage === 'chest' ? (c.drop ? 'They dropped something' : 'See what they were guarding') : 'Choose a reward', onward)));
    return;
  }
  show(div('screen veil', el('h1', { class: 'verdict lost' }, 'You fell'), said,
    div('scroll grow', div('panel col', el('b', { class: 'kw-power' }, `${c.won} ${c.won === 1 ? 'duel' : 'duels'} won, up to floor ${floor}`), floor > best && c.won ? p('That is higher than you have ever been.') : null, p(['You keep everything you found, and ', ends(c.ends), ' from this climb.'])), facts),
    button('Spend at the castle', () => { atHome(); castleRooms(); }, save.duels < 40 ? 'gold' : 'plain'),
    div('row', button('Home', atHome), button('Climb again', () => { startClimb(); store(); onward(); }))));
}
function spoils(g: Spoils): HTMLElement {
  const bar = el('i', { class: 'xp' }), line = (icon: HTMLElement, text: Child | Child[]) => div('row got', icon, p(text));
  bar.style.transform = `scaleX(${Math.min(1, save.xp / xpNeed(save.level))})`;
  const who = RIVALS.find((r) => r.id === g.movedIn);
  return div('panel col',
    div('row facts', ends(g.ends), el('span', {}, `Level ${save.level}`), div('bar grow', bar)),
    g.levels.length ? p(`You reached level ${save.level}: stronger spells, more health.`, 'kw-power') : null,
    ...g.learned.map((id) => line(natureIcon(id), [el('b', { class: 'kw-power' }, `You learned ${SCHOOLS[id]!.name}. `), SCHOOLS[id]!.plan])),
    g.wand.to > g.wand.from ? line(wandTip(), [`${myWand().name} reached level ${g.wand.to}.`, ...(g.wand.grew ? [' It learned something from you: ', rich(g.wand.grew)] : [])]) : null,
    g.pet.to > g.pet.from ? line(div('tip-only', petPic(myPet())), `${myPet().name} reached level ${g.pet.to}.`) : null,
    who ? line(rivalFace(who.id), `${who.name} is moving into the castle.`) : null);
}
const wandTip = () => { const w = myWand(), top = pic(drawWand(lookOf(w.parts, w.rarity))); top.style.marginTop = 'calc(var(--px) * -4)'; return div('tip-only', top); };
/** Something to keep for good. Bosses offer a choice of two lights; anyone else has simply dropped their wand. */
function chest(c: Climb): void {
  const next = () => { c.stage = 'boon'; c.drop = null; store(); onward(); };
  if (c.drop) { const d = c.drop; c.drop = null; c.stage = 'boon'; ceremony(newWand(d.seed, d.rarity), 'They ran off without their wand', next); return; }
  toHome();
  const take = (go: () => void) => { c.stage = 'boon'; go(); };
  show(div('screen veil', div('grow'), el('h2', { class: 'center' }, 'Two things were being guarded'), p('You can only carry one of them out.', 'center dim'),
    div('col',
      el('button', { class: 'tile card', type: 'button', 'aria-label': 'The one that hums', onclick: () => { wake(); play.tap(); take(() => ceremony(rollWand(luck()), 'It stops humming when you pick it up', next)); } }, natureIcon('candle'), el('span', {}, el('b', {}, 'The one that hums'), p('A wand nobody else will ever have'))),
      el('button', { class: 'tile card', type: 'button', 'aria-label': 'The one that breathes', onclick: () => { wake(); play.tap(); take(() => petMeets(rollPet(luck()), 'It was waiting for somebody taller', next)); } }, natureIcon('burrow'), el('span', {}, el('b', {}, 'The one that breathes'), p('A pet, probably')))),
    div('grow')));
}
const BOON_ICON: Record<Exclude<Boon['id'], 'charm'>, string> = { rest: 'broth', sharp: 'grievances', tough: 'hedge', both: 'digin', deep: 'dip', spring: 'moon' };
function boons(c: Climb): void {
  toHome();
  const l = myLoadout(c), max = Math.round((l.wand.hp * l.vigor) / 100);
  show(div('screen veil', div('grow'), el('h2', { class: 'center' }, 'Take one with you'), p('It lasts for the rest of this climb.', 'center dim'), p(`You have ${short(Math.round((max * c.worn) / 1000))} of ${short(max)} health.`, 'center'),
    div('col', ...c.offers.map((b) => el('button', { class: 'tile card', type: 'button', 'aria-label': boonName(b), onclick: () => { wake(); play.place(); takeBoon(c, b); store(); onward(); } }, b.id === 'charm' ? div('charm', mark(charmMark(b))) : spellIcon(BOON_ICON[b.id]), el('span', {}, el('b', {}, boonName(b)), p(rich(scaleText(boonText(b), b.id === 'charm' ? l.might : 100))))))),
    div('grow'), button('Home', atHome)));
}
const charmMark = (b: Boon): Parameters<typeof mark>[0] => { const m = /\{(\w+)\}[^{]*$/.exec(boonText(b)); return (m?.[1] as Parameters<typeof mark>[0] | undefined) ?? 'power'; };

/** For automated play-throughs only. */
export const probe = { get save() { return save; }, schools: SCHOOL_IDS, roomLevel, wandOf };
