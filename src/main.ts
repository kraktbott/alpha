import '@fontsource/jacquard-12/latin-400.css';
import './style.css';
import Phaser from 'phaser';
import { measure } from './game/display';

const host = document.getElementById('game')!;
const d = measure(host);

class Title extends Phaser.Scene {
  create(): void {
    const g = this.add.graphics();
    for (let i = 0; i < 70; i++) {
      g.fillStyle(0xc9c4e8, Math.random() * 0.8).fillRect(Math.floor(Math.random() * d.w), Math.floor(Math.random() * d.h * 0.7), 1, 1);
    }
    g.fillStyle(0x1b1730).fillRect(d.w / 2 - 22, d.h - 120, 44, 120).fillTriangle(d.w / 2 - 28, d.h - 120, d.w / 2 + 28, d.h - 120, d.w / 2 + 6, d.h - 170);
    const win = this.add.rectangle(d.w / 2, d.h - 90, 8, 12, 0xf2c46b);
    this.tweens.add({ targets: win, alpha: 0.7, duration: 900, yoyo: true, repeat: -1 });
    document.getElementById('boot')?.remove();
    document.body.dataset.ready = '1';
  }
}

new Phaser.Game({
  type: Phaser.AUTO, parent: host, width: d.w, height: d.h, backgroundColor: '#0d0b1a',
  pixelArt: true, scale: { mode: Phaser.Scale.NONE, zoom: d.px }, scene: [Title], banner: false,
});

document.body.dataset.build = __BUILD__;
document.getElementById('ui')!.innerHTML =
  '<h1 style="font:400 72px \'Jacquard 12\';color:#f2c46b;text-align:center;margin-top:22vh">Crookwick</h1>';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
