import { expect, test, type Page } from '@playwright/test';

const watch = (page: Page) => { const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); return errors; };
const ready = (page: Page) => expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 20_000 });
const tap = (page: Page, name: string | RegExp, exact = false) => page.getByRole('button', { name, exact }).first().tap({ force: true });

/** Nothing pokes out of the phone, and everything you can press is big enough for a thumb. */
async function fits(page: Page, where: string): Promise<void> {
  await page.waitForTimeout(250);
  const bad = await page.evaluate(async () => {
    // Measure where things land, not where they slide in from.
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null)));
    const W = innerWidth, H = innerHeight, out: string[] = [];
    for (const b of document.querySelectorAll<HTMLElement>('#ui button, #ui input')) {
      const r = b.getBoundingClientRect(), name = b.getAttribute('aria-label') ?? b.textContent ?? '?';
      if (r.width < 43.5 || r.height < 43.5) out.push(`${name} is ${Math.round(r.width)}x${Math.round(r.height)}`);
      if (r.left < -1 || r.right > W + 1) out.push(`${name} sticks out sideways`);
      if (!b.closest('.scroll') && (r.top < 0 || r.bottom > H + 1)) out.push(`${name} is off the screen`);
    }
    return out;
  });
  expect(bad, where).toEqual([]);
}
const start = (page: Page, save: object) => page.addInitScript((s) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('castle.save', s); sessionStorage.setItem('seeded', '1'); } }, JSON.stringify(save));
const wands = [{ seed: 1, rarity: 'singular', duels: 9, wins: 8, grown: [{ when: 'cast', then: 'hex', budget: 14 }], fed: {} }, { seed: 2, rarity: 'strange', duels: 0, wins: 0 }];
const climb = { seed: 41, start: 1, won: 2, worn: 700, might: 115, vigor: 100, hold: 3, flow: 0, first: 2, charms: [{ when: 'hurt', then: 'ward', budget: 20 }], stage: 'ready', moves: [], offers: [], ends: 20 };
const veteran = { v: 2, made: true, name: 'Wren of the Back Stairs', nature: 'moss', known: ['moss', 'candle', 'grave', 'ink', 'moth', 'frost', 'burrow'], schools: ['moss', 'candle', 'grave'], level: 30, xp: 5, ends: 500, rooms: { library: 3 }, residents: ['tam', 'pim'], wands, pets: [{ seed: 3, rarity: 'singular', species: 'parapet', wins: 5 }], duels: 20, wins: 12, best: 9, settings: { sound: true, music: true, calm: false, fast: true, quick: false }, climb };

const myTurn = (page: Page) => page.locator('.board:not(.wait), .verdict').first();
/** Plays one of my turns with real taps: the dearest spells first, then the pet, then a guard if there is magic left. */
async function takeTurn(page: Page, guard = 'Shut the Door'): Promise<void> {
  await expect(myTurn(page)).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < 5; i++) {
    const spell = page.locator('.board:not(.wait) .spell:not(.off)').last();
    if (!(await spell.count())) break;
    await spell.tap({ force: true });
    const cast = page.locator('.strip .go');
    if (await cast.count()) await cast.tap({ force: true });
  }
  if (await page.locator('.board:not(.wait)').count() === 0) return;
  await page.locator('.foot .end').tap({ force: true });
  const pick = page.getByRole('button', { name: guard });
  if (await pick.count()) await pick.tap({ force: true });
}
async function playOut(page: Page): Promise<string> {
  for (let i = 0; i < 40; i++) {
    await expect(myTurn(page)).toBeVisible({ timeout: 30_000 });
    if (await page.locator('.verdict').count()) break;
    await takeTurn(page);
    await page.waitForTimeout(150);
  }
  return (await page.locator('.verdict').textContent({ timeout: 15_000 }))!;
}

test('a new player reaches a wand, a pet and a first duel, and can leave and return at any moment', async ({ page }) => {
  const errors = watch(page), began = Date.now();
  await page.goto('./');
  await ready(page);
  await fits(page, 'title');
  await tap(page, 'Knock on the door');
  await page.getByLabel('Your name').fill('Tib Fogg');
  for (const t of ['Hat', 'Hair', 'Face', 'Robe']) { await tap(page, t, true); await fits(page, `mirror: ${t}`); }
  await tap(page, 'Surprise me');
  await tap(page, 'That is me');
  await fits(page, 'nature');
  await tap(page, /^Ink/);
  await tap(page, 'Yes, that');
  await fits(page, 'three lights');
  await tap(page, 'Wand 2');
  // Closing the game here must not cost the player their wand, or hand them a second one.
  await expect(page.getByRole('button', { name: 'Take it' })).toBeVisible();
  const wand = await page.locator('h2').textContent();
  await page.reload();
  await ready(page);
  await tap(page, 'Knock on the door');
  await fits(page, 'pet');
  await tap(page, 'Let it in');
  await fits(page, 'getting ready');
  await tap(page, /^Wand:/);
  await expect(page.locator('.sheet .tile')).toHaveCount(1);
  await expect(page.locator('.sheet')).toContainText(wand!);
  await tap(page, 'Close', true);
  await page.waitForTimeout(250);
  await tap(page, 'Look closer');
  await fits(page, 'looking closer');
  await tap(page, 'Close', true);
  await page.waitForTimeout(250);
  await tap(page, 'Duel', true);
  expect(Date.now() - began, 'first duel comes quickly').toBeLessThan(120_000);
  await expect(page.locator('.board:not(.wait)')).toBeVisible({ timeout: 30_000 });
  await fits(page, 'duel');
  await expect(page.locator('.strip')).toContainText('Tap a spell to read it');
  // The first tap explains a spell. Only the second one casts it.
  const spell = page.locator('.spell:not(.off)').first(), magic = page.locator('.side.me .magic');
  const had = await magic.textContent();
  await spell.tap();
  await expect(page.getByRole('button', { name: /^Cast/ })).toBeVisible();
  await fits(page, 'reading a spell');
  await expect(magic).toHaveText(had!);
  await spell.tap();
  await expect(page.locator('.spell.used')).toHaveCount(1);
  // Leaving halfway through a turn and coming back changes nothing.
  await page.reload();
  await ready(page);
  await tap(page, 'Come in');
  await expect(page.locator('.home-top')).toContainText('Tib Fogg');
  await fits(page, 'home');
  await tap(page, 'Climb on: duel 1');
  await expect(page.locator('.board:not(.wait) .spell.used')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('a climb: win, choose a reward, and duel the next stranger', async ({ page }) => {
  const errors = watch(page);
  await start(page, veteran);
  await page.goto('./');
  await ready(page);
  await tap(page, 'Come in');
  await tap(page, 'Climb on: duel 3');
  await fits(page, 'getting ready, with every school');
  await tap(page, 'Bring Ink');
  await expect(page.getByRole('button', { name: 'School 1: Ink' })).toBeVisible();
  const first = await page.locator('.gate b').textContent();
  await tap(page, 'Duel', true);
  await expect(page.locator('.side.foe')).toContainText(first!);
  await expect(page.locator('.board:not(.wait)')).toBeVisible({ timeout: 30_000 });
  await tap(page, 'End turn');
  await expect(page.locator('.pick')).toHaveCount(3);
  await fits(page, 'choosing a guard');
  await tap(page, 'Tie Their Laces');
  await expect(page.locator('.side.me .guard')).toBeVisible();
  expect(await playOut(page)).toBe('You won');
  await fits(page, 'result');
  await page.locator('#ui .btn.gold').last().tap({ force: true });
  if (await page.locator('.reveal').count()) await tap(page, 'Keep mine');
  await expect(page.locator('#ui .tile')).toHaveCount(3);
  await fits(page, 'rewards');
  // Closing the game before choosing keeps the same three offers.
  const offers = await page.locator('#ui .tile b').allTextContents();
  await page.reload();
  await ready(page);
  await tap(page, 'Come in');
  await tap(page, 'Climb on: duel 4');
  await expect(page.locator('#ui .tile b')).toHaveText(offers);
  await page.locator('#ui .tile').first().tap({ force: true });
  await expect(page.locator('.gate')).toBeVisible();
  expect(await page.locator('.gate b').textContent()).not.toBe(first);
  await tap(page, 'What this climb has given you');
  await fits(page, 'this climb');
  expect(errors).toEqual([]);
});

test('a boss guards a choice of wand or pet, and moves in when beaten', async ({ page }) => {
  const errors = watch(page);
  await start(page, { ...veteran, climb: { ...climb, won: 4 } });
  await page.goto('./');
  await ready(page);
  await tap(page, 'Come in');
  await tap(page, 'Climb on: duel 5');
  await expect(page.locator('.gate')).toContainText('boss');
  await tap(page, 'Duel', true);
  expect(await playOut(page)).toBe('You won');
  await tap(page, 'See what they were guarding');
  await fits(page, 'the chest');
  await tap(page, 'The one that hums');
  await fits(page, 'a new wand');
  await tap(page, 'Bond with it');
  await expect(page.locator('#ui .tile')).toHaveCount(3);
  await tap(page, 'Home');
  await tap(page, 'Wands', true);
  await expect(page.locator('.sheet .tile')).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('losing ends the climb but keeps everything, and the castle makes you stronger', async ({ page }) => {
  const errors = watch(page);
  await start(page, { ...veteran, level: 1, rooms: {}, climb: { ...climb, start: 60 } });
  await page.goto('./');
  await ready(page);
  await tap(page, 'Come in');
  for (const s of ['Wands', 'Pets', 'Menu', 'Castle']) { await tap(page, s, true); await fits(page, s); await tap(page, 'Close', true); await page.waitForTimeout(300); }
  await tap(page, 'Climb on: duel 3');
  await tap(page, 'Duel', true);
  expect(await playOut(page)).toBe('You fell');
  await fits(page, 'the end of a climb');
  await expect(page.locator('#ui')).toContainText('You keep everything you found');
  await tap(page, 'Spend at the castle');
  await fits(page, 'the castle rooms');
  const strength = () => page.locator('.home-top').textContent();
  const before = await strength();
  await tap(page, /^Open The Overdue Library/);
  await expect(page.locator('.sheet')).toContainText('level 1');
  await tap(page, 'Close', true);
  await expect(async () => expect(await strength()).not.toBe(before)).toPass();
  await tap(page, 'Climb the hill');
  await expect(page.locator('.gate')).toBeVisible();
  expect(errors).toEqual([]);
});

test('a save from the first version still opens, with its wizard, wands and pets', async ({ page }) => {
  const errors = watch(page);
  await start(page, { v: 1, made: true, name: 'Old Friend', nature: 'moss', book: ['briar', 'hedge', 'gate'], beaten: ['tam', 'pim'], wands: [{ seed: 1, rarity: 'singular', duels: 3, wins: 2 }, { seed: 2, rarity: 'strange' }], pets: [{ seed: 3, rarity: 'singular', species: 'parapet' }], duels: 20 });
  await page.goto('./');
  await ready(page);
  await tap(page, 'Come in');
  await expect(page.locator('.home-top')).toContainText('Old Friend');
  await tap(page, 'Wands', true);
  await expect(page.locator('.sheet .tile')).toHaveCount(2);
  expect(errors).toEqual([]);
});

test('a damaged save still opens', async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => localStorage.setItem('castle.save', '{"v":1,"wands":[{'));
  await page.goto('./');
  await ready(page);
  await expect(page.getByRole('button', { name: 'Knock on the door' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('opens with no connection after one visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot switch WebKit offline with a service worker');
  await page.goto('./');
  await ready(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await expect(page.getByRole('button', { name: 'Knock on the door' })).toBeVisible();
});
