/** node tools/shots.mjs [width height]: plays the opening and the first duel in a phone-size browser, and saves a picture of each step. SHOTS names the folder (default .shots). */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [w, h] = [Number(process.argv[2] ?? 390), Number(process.argv[3] ?? 844)], dir = process.env.SHOTS ?? '.shots';
mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
page.on('pageerror', (e) => console.log('ERROR', String(e)));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text()));
page.setDefaultTimeout(6000);
let n = 0;
const shot = async (name) => { await page.screenshot({ path: `${dir}/${w}-${String(n++).padStart(2, '0')}-${name}.png` }); };
const tap = async (name, exact = false) => { await page.getByRole('button', { name, exact }).first().tap(); await page.waitForTimeout(450); };
await page.goto(process.env.URL ?? 'http://localhost:4173/');
await page.waitForSelector('body[data-ready]');
await page.waitForTimeout(900); await shot('title');
await tap('Knock'); await shot('mirror');
await tap('That is me'); await shot('nature');
await tap('Yes, that');
await page.getByRole('button', { name: 'Wand 2' }).tap({ force: true }); await page.waitForTimeout(1200); await shot('wand');
await tap('Take it'); await page.waitForTimeout(1100); await shot('pet');
await tap('Let it in'); await shot('prepare');
await tap('Look closer'); await shot('closer'); await tap('Close', true);
const t0 = Date.now();
await tap('Duel', true);
let turn = 0;
while (!(await page.$('.verdict')) && Date.now() - t0 < 150000) {
  if (!(await page.$('.board:not(.wait):not(.guards)'))) { if (turn < 3 && (await page.$('.strip .pic'))) await shot(`theirs${turn}`); await page.waitForTimeout(400); continue; }
  turn++;
  if (turn < 4) await shot(`turn${turn}`);
  for (let i = 0; i < 4; i++) {
    const s = page.locator('.spell:not(.off)').last();
    if (!(await s.count())) break;
    await s.tap().catch(() => 0); await page.waitForTimeout(250); if (turn < 3 && i === 0) await shot(`chosen${turn}`);
    const go = page.locator('.strip .go'); if (await go.count()) await go.tap().catch(() => 0);
    await page.waitForTimeout(260); if (turn < 3) await shot(`cast${turn}${i}`);
    await page.waitForTimeout(500);
  }
  if (await page.$('.verdict')) break;
  await page.locator('.foot .end').tap().catch(() => 0); await page.waitForTimeout(250);
  if (await page.$('.guards')) { if (turn < 4) await shot(`guards${turn}`); await page.locator('.pick').first().tap().catch(() => 0); }
  await page.waitForTimeout(700);
}
await page.waitForSelector('.verdict', { timeout: 20000 }).catch(() => console.log('no verdict'));
console.log('duel took', ((Date.now() - t0) / 1000).toFixed(1), 's,', turn, 'turns'); await page.waitForTimeout(500); await shot('result');
if ((await page.textContent('.verdict')) === 'You won') {
  await page.locator('#ui .btn.gold').last().tap(); await page.waitForTimeout(500);
  if (await page.$('.reveal')) { await page.waitForTimeout(1200); await page.locator('#ui .btn').first().tap(); await page.waitForTimeout(400); }
  await shot('reward'); await page.locator('#ui .tile').first().tap(); await page.waitForTimeout(500); await shot('next');
}
await b.close();
