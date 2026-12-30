/** npm run duels: plays one real duel per rival in the browser, times it in game seconds, and saves pictures of the biggest combos. Needs the preview running. */
import { createRequire } from 'node:module';
import { FIRST_SPELLS, RIVALS } from '../src/content/rivals';
import { repair } from '../src/state/save';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const BUILDS = [['candle', 'tallow', 'moon', 'grievances'], ['ink', 'moon', 'broth', 'grievances'], ['burrow', 'moon', 'broth', 'grievances'], ['candle', 'tallow', 'encore', 'whistle'], ['moth', 'tallow', 'encore', 'grievances'], ['ink', 'broth', 'grievances', 'encore']];
const b = await chromium.launch(), only = process.argv[2];
await Promise.all(RIVALS.map(async (r, i) => {
  if (only && r.id !== only) return;
  const beaten = RIVALS.slice(0, i).map((x) => x.id), [nature, ...book] = BUILDS[i]!;
  const save = { ...repair({ name: 'Wren Halfmoon', nature, book, beaten, wands: [{ seed: 11 + i * 7, rarity: i > 2 ? 'singular' : 'strange', duels: 0, wins: 0 }], pets: [{ seed: 5 + i, rarity: 'strange', species: ['soot', 'cinder', 'parapet'][i % 3] }], spells: [...FIRST_SPELLS, 'encore', 'whistle'], made: true }) };
  const page = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })).newPage();
  page.on('pageerror', (e: Error) => console.log('ERROR', r.id, String(e)));
  await page.addInitScript((s: string) => localStorage.setItem('castle.save', s), JSON.stringify(save));
  await page.goto('http://localhost:4173/'); await page.waitForSelector('body[data-ready]');
  const tap = async (n: string) => { await page.getByRole('button', { name: n }).first().tap(); await page.waitForTimeout(200); };
  await tap('Come in'); await page.getByRole('button', { name: /^Duel/ }).tap();
  if (i) await tap(r.name);
  await page.getByRole('button', { name: 'Duel', exact: true }).tap();
  let best = 0; const end = Date.now() + 100000;
  while (Date.now() < end && !(await page.$('.verdict'))) {
    const n = Number(((await page.textContent('.combo').catch(() => '')) ?? '').match(/\d+/)?.[0] ?? 0);
    if (n > best && n > 3) { best = n; await page.screenshot({ path: `.shots/fight-${r.id}.png` }); }
    await page.waitForTimeout(60);
  }
  const s = await page.evaluate(() => { const g = (window as never as { __play: { game: { scene: { getScene(n: string): { clock: number } } } } }).__play.game; return g.scene.getScene('arena').clock / 1000; });
  await page.screenshot({ path: `.shots/end-${r.id}.png` });
  console.log(r.id.padEnd(9), `${s.toFixed(1)} s`, `best combo seen ${best}`, await page.textContent('.verdict').catch(() => 'no end'));
}));
await b.close();
