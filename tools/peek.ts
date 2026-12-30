/** npx tsx tools/peek.ts <id...>: big preview of wizard frames to .shots/peek.png */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Paint } from '../src/art/paint';
import { RAMPS } from '../src/art/palette';
import { drawWizard, POSES } from '../src/art/wizards';
import { png } from './png';

const ids = process.argv[2]?.split(',') ?? ['ottoline'];
const poses = (process.argv[3] ?? '0,2,5').split(',').map(Number);
const per = Number(process.argv[4] ?? 1);
const cols = per * poses.length, rows = Math.ceil(ids.length / per);
const sheet = new Paint(cols * 50, rows * 66);
sheet.flat(RAMPS.night[2], (m) => m.rect(0, 0, 9999, 9999));
ids.forEach((id, j) => poses.forEach((k, i) => sheet.stamp(drawWizard(id, POSES[k]!), ((j % per) * poses.length + i) * 50 + 1, Math.floor(j / per) * 66 + 1)));
mkdirSync('.shots', { recursive: true });
writeFileSync('.shots/peek.png', png(sheet.rgba(), sheet.w, sheet.h, Number(process.argv[5] ?? 7)));
