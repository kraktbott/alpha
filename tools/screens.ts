/** npm run screens [width height]: pictures of the home screens with a part-finished save. Needs the preview running. */
import { createRequire } from 'node:module';
import { repair } from '../src/state/save';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [w, h] = [Number(process.argv[2] ?? 390), Number(process.argv[3] ?? 844)];
const b = await chromium.launch(), out = (n: string) => `.shots/s${w}-${n}.png`;
const base = { name: 'Quill Mothersole', nature: 'moth', book: ['tallow', 'encore', 'grievances'], beaten: ['tam', 'pim'], made: true, duels: 9, wands: [{ seed: 41, rarity: 'plain', duels: 6, wins: 3 }, { seed: 912, rarity: 'strange', duels: 3, wins: 2 }, { seed: 77, rarity: 'singular', duels: 0, wins: 0 }], wand: 2, pets: [{ seed: 3, rarity: 'plain', species: 'soot' }, { seed: 88, rarity: 'singular', species: 'cinder' }], pet: 0 };
const run = async (name: string, more: object, steps: string[]) => {
  const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e: Error) => console.log('ERROR', name, String(e)));
  await page.addInitScript((s: string) => localStorage.setItem('castle.save', s), JSON.stringify({ ...repair({ ...base, ...more }) }));
  await page.goto('http://localhost:4173/'); await page.waitForSelector('body[data-ready]');
  for (const s of ['Come in', ...steps]) { await page.getByRole('button', { name: s }).first().tap(); await page.waitForTimeout(350); }
  await page.waitForTimeout(1300); await page.screenshot({ path: out(name) }); await page.close();
};
const jobs: Parameters<typeof run>[] = [
  ['1home', {}, []], ['2ladder', {}, ['Duel']], ['3rack', {}, ['Wands']], ['4den', {}, ['Pets']], ['5menu', {}, ['Menu']],
  ['6gift', { owed: 'pim' }, []], ['7prep', {}, ['Duel', 'Ottoline']], ['8mirror', {}, ['Mirror']],
];
await Promise.all([0, 1, 2, 3].map(async (k) => { for (let i = k; i < jobs.length; i += 4) await run(...jobs[i]!); }));
await b.close();
