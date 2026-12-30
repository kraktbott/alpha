/** node tools/shots.mjs [width height]: plays the opening in a phone-size browser and saves a picture of each step to .shots/ */
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [w, h] = [Number(process.argv[2] ?? 390), Number(process.argv[3] ?? 844)];
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
page.on('pageerror', (e) => console.log('ERROR', String(e)));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text()));
page.setDefaultTimeout(5000);
let n = 0;
const shot = async (name) => { await page.screenshot({ path: `.shots/${w}-${String(n++).padStart(2, '0')}-${name}.png` }); };
const tap = async (name) => { await page.getByRole('button', { name, exact: false }).first().tap(); await page.waitForTimeout(450); };
await page.goto(process.env.URL ?? 'http://localhost:4173/');
await page.waitForSelector('body[data-ready]');
await page.waitForTimeout(900); await shot('title');
await tap('Knock'); await shot('mirror');
await tap('Robe'); await shot('robe');
await tap('That is me'); await shot('nature');
await tap('Yes, that'); await shot('three');
await page.getByRole('button', { name: 'Wand 2' }).tap({ force: true }); await page.waitForTimeout(1200); await shot('wand');
await tap('Take it'); await page.waitForTimeout(1100); await shot('pet');
await tap('Let it in'); await shot('prepare');
await tap('Look closer'); await shot('closer'); await page.getByRole('button', { name: 'Close', exact: true }).tap(); await page.waitForTimeout(300);
const t0 = Date.now();
await page.getByRole('button', { name: 'Duel', exact: true }).tap();
for (let i = 0; i < 9; i++) { await page.waitForTimeout(1500); await shot('duel' + i); }
await page.waitForSelector('.verdict', { timeout: 90000 }).catch(() => console.log('no verdict'));
console.log('duel took', ((Date.now() - t0) / 1000).toFixed(1), 's'); await page.waitForTimeout(400); await shot('result');
await b.close();
