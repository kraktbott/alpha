import '@fontsource/jacquard-12/latin-400.css';
import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/pixelify-sans/latin-400.css';
import './style.css';
import Phaser from 'phaser';
import { probe, start } from './app';
import { INK } from './art/palette';
import { Arena } from './game/arena';
import { measure } from './game/display';
import { Home } from './game/home';
import { installFrames } from './ui/kit';

const host = document.getElementById('game')!;
document.body.dataset.build = __BUILD__;

async function boot(): Promise<void> {
  // Give the pixel fonts a moment, but never hold the game back for them.
  await Promise.race([Promise.all(['16px "Pixelify Sans"', '40px "Jacquard 12"', '15px "Jersey 10"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]).catch(() => undefined);
  const d = measure(host);
  installFrames(d.px);
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: host, width: d.w, height: d.h, backgroundColor: INK, pixelArt: true, roundPixels: true, banner: false,
    audio: { noAudio: true }, input: { mouse: false, touch: false, keyboard: false }, scale: { mode: Phaser.Scale.NONE, zoom: d.px }, scene: [],
    callbacks: { postBoot: (g) => {
      g.scene.add('home', Home, false); g.scene.add('arena', Arena, false);
      start(g, d);
      document.getElementById('boot')?.remove();
      document.body.dataset.ready = '1';
    } },
  });
  // Rotating the phone or resizing the window changes the grid. Progress is saved, so start clean.
  let timer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { const n = measure(host); const typing = document.activeElement instanceof HTMLInputElement; if (!typing && (n.w !== d.w || Math.abs(n.h - d.h) > 50)) location.reload(); }, 400);
  });
  (window as unknown as { __play: unknown }).__play = Object.assign(probe, { game });
}
void boot();

// Stop the browser's own gestures from interrupting play.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
