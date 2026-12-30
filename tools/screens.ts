/** npm run screens [width height]: pictures of every screen with a part-finished save. SHOTS names the folder. Needs the preview running. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { repair } from '../src/state/save';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [w, h] = [Number(process.argv[2] ?? 390), Number(process.argv[3] ?? 844)], dir = process.env.SHOTS ?? '.shots';
mkdirSync(dir, { recursive: true });
const b = await chromium.launch(), out = (n: string) => `${dir}/s${w}-${n}.png`;
const climb = { seed: 77, start: 9, won: 3, worn: 620, might: 124, vigor: 115, hold: 3, flow: 0, first: 2, charms: [{ when: 'cast', then: 'ward', budget: 20 }, { when: 'hurt', then: 'magic', budget: 20 }], stage: 'ready', moves: [], offers: [], ends: 48 };
const base = { v: 2, name: 'Quill Mothersole', nature: 'moth', known: ['moth', 'frost', 'ink', 'candle', 'grave'], schools: ['moth', 'frost', 'candle'], level: 7, xp: 40, ends: 130, rooms: { library: 3, hearth: 2, garden: 1 }, residents: ['tam', 'pim'], made: true, duels: 39, wins: 28, best: 11, wands: [{ seed: 41, rarity: 'plain', duels: 6, wins: 3 }, { seed: 912, rarity: 'strange', duels: 3, wins: 2 }, { seed: 77, rarity: 'singular', duels: 14, wins: 12, grown: [{ when: 'frosted', then: 'hex', budget: 16 }], fed: { moth: 9 } }], wand: 2, pets: [{ seed: 3, rarity: 'plain', species: 'soot', wins: 4 }, { seed: 88, rarity: 'singular', species: 'cinder', wins: 9 }], pet: 1 };
const run = async (name: string, more: object, steps: string[]) => {
  const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e: Error) => console.log('ERROR', name, String(e)));
  await page.addInitScript((s: string) => localStorage.setItem('castle.save', s), JSON.stringify(repair({ ...base, ...more })));
  await page.goto('http://localhost:4173/'); await page.waitForSelector('body[data-ready]');
  try { for (const s of ['Come in', ...steps]) { await page.getByRole('button', { name: s }).first().tap(); await page.waitForTimeout(350); } } catch (e) { console.log(name, String(e).split('\n')[0]); }
  await page.waitForTimeout(1300); await page.screenshot({ path: out(name) }); await page.close();
};
const boon = { ...climb, stage: 'boon', offers: [{ id: 'spring' }, { id: 'charm', charm: { when: 'hexed', then: 'burn', budget: 22 }, name: 4 }, { id: 'rest' }] };
const jobs: Parameters<typeof run>[] = [
  ['1home', { climb }, []], ['2castle', { climb }, ['Castle']], ['3rack', {}, ['Wands']], ['4den', {}, ['Pets']], ['5menu', {}, ['Menu']],
  ['6chest', { climb: { ...climb, stage: 'chest', won: 5 } }, ['Climb on']], ['7prep', { climb }, ['Climb on']], ['8boon', { climb: boon }, ['Climb on']],
  ['9boss', { climb: { ...climb, won: 4 } }, ['Climb on']], ['91bossduel', { climb: { ...climb, won: 4 } }, ['Climb on', 'Duel']], ['92closer', { climb }, ['Climb on', 'Look closer']], ['93paused', { climb }, ['Climb on', 'Duel', 'Menu']],
  ['94late', { climb: { ...climb, start: 60, won: 3 }, level: 90, rooms: { library: 40, hearth: 40, well: 5 } }, ['Climb on', 'Duel']], ['95gains', { climb }, ['Climb on', 'What this climb']],
];
await Promise.all([0, 1, 2, 3].map(async (k) => { for (let i = k; i < jobs.length; i += 4) await run(...jobs[i]!); }));
await b.close();
