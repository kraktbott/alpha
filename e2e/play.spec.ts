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
const veteran = { v: 1, made: true, name: 'Wren of the Back Stairs', nature: 'moss', book: ['briar', 'hedge', 'gate'], beaten: ['tam', 'pim', 'ottoline', 'loam', 'vesper', 'isolde'], wands: [{ seed: 1, rarity: 'singular' }, { seed: 2, rarity: 'strange' }], pets: [{ seed: 3, rarity: 'singular', species: 'parapet' }], duels: 20 };

test('a new player reaches a wand, a pet and a first win, and keeps them after a reload', async ({ page }) => {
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
  await tap(page, 'Look closer');
  await fits(page, 'looking closer');
  await tap(page, 'Close', true);
  await page.waitForTimeout(250);
  await tap(page, 'Duel', true);
  expect(Date.now() - began, 'first duel comes quickly').toBeLessThan(120_000);
  await expect(page.locator('.side.foe')).toContainText('Old Tam Barrow');
  await page.waitForTimeout(3000);
  await fits(page, 'duel');
  await tap(page, 'Skip');
  await expect(page.locator('.verdict')).toHaveText('You won', { timeout: 15_000 });
  await fits(page, 'result');
  // Closing before opening the gift must not lose it.
  await page.reload();
  await ready(page);
  await tap(page, 'Come in');
  await expect(page.locator('#ui')).toContainText('not the only one at the gate');
  await tap(page, 'Take it along');
  await expect(page.locator('#ui')).toContainText('Pim Quill');
  await fits(page, 'the gate');
  await tap(page, 'Back', true);
  await expect(page.locator('.home-top')).toContainText('Tib Fogg');
  await fits(page, 'home');
  expect(errors).toEqual([]);
});

test('every screen fits with a full collection, and a duel plays to its end by itself', async ({ page }) => {
  const errors = watch(page);
  await start(page, veteran);
  await page.goto('./');
  await ready(page);
  await tap(page, 'Come in');
  for (const s of ['Wands', 'Pets', 'Menu']) { await tap(page, s, true); await fits(page, s); await tap(page, 'Close', true); await page.waitForTimeout(250); }
  await tap(page, 'Duel again');
  await tap(page, /Old Tam/);
  await fits(page, 'getting ready, all twelve spells');
  await tap(page, 'Duel', true);
  await tap(page, /^Speed/);
  await expect(page.locator('.verdict')).toBeVisible({ timeout: 60_000 });
  await fits(page, 'result');
  await tap(page, 'Rematch');
  await expect(page.locator('.side.me')).toBeVisible();
  await tap(page, 'Skip');
  await expect(page.locator('.verdict')).toBeVisible({ timeout: 15_000 });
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
