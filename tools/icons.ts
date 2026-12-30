/** npm run icons: writes the home-screen icons and the link preview picture. */
import { writeFileSync } from 'node:fs';
import { drawAppIcon } from '../src/art/frames';
import { Paint } from '../src/art/paint';
import { png } from './png';
const a = drawAppIcon(), rgba = a.rgba();
writeFileSync('public/icon-192.png', png(rgba, 32, 32, 6));
const pad = new Paint(32, 32); pad.stamp(a);
writeFileSync('public/icon-512.png', png(pad.rgba(), 32, 32, 16));
