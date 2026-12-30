import Phaser from 'phaser';
import type { Paint } from '../art/paint';
import { RAMPS as R, num } from '../art/palette';
import { glow } from '../art/scenery';
import { POSES } from '../art/wizards';
import { save } from '../state/save';

export const calm = (): boolean => save.settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Shared helpers: turning painted pictures into textures, soft light, and drifting motes. */
export class Stage extends Phaser.Scene {
  protected get w(): number { return this.scale.gameSize.width; }
  protected get h(): number { return this.scale.gameSize.height; }

  tex(key: string, make: () => Paint | Paint[]): string {
    if (this.textures.exists(key)) return key;
    const made = make(), list = Array.isArray(made) ? made : [made], f = list[0]!;
    const c = document.createElement('canvas');
    c.width = f.w * list.length; c.height = f.h;
    const g = c.getContext('2d')!;
    list.forEach((p, i) => g.putImageData(new ImageData(p.rgba() as Uint8ClampedArray<ArrayBuffer>, p.w, p.h), i * f.w, 0));
    const t = this.textures.addCanvas(key, c)!;
    if (list.length > 1) list.forEach((_, i) => t.add(i, 0, i * f.w, 0, f.w, f.h));
    return key;
  }
  drop(key: string): void { if (this.textures.exists(key)) this.textures.remove(key); }

  light(x: number, y: number, radius: number, color: string, alpha = 1): Phaser.GameObjects.Image {
    const key = `glow${radius}`;
    if (!this.textures.exists(key)) {
      const { size, alpha: a } = glow(radius), c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!, d = g.createImageData(size, size);
      for (let i = 0; i < a.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = a[i]!; }
      g.putImageData(d, 0, 0);
      this.textures.addCanvas(key, c);
    }
    return this.add.image(Math.round(x), Math.round(y), key).setTint(num(color)).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha);
  }
  dotTex(): string {
    if (!this.textures.exists('dot')) { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 1, 1); this.textures.addCanvas('dot', c); }
    return 'dot';
  }
  burst(x: number, y: number, color: string, n = 10, power = 40, up = 20): void {
    if (calm()) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = power * (0.3 + Math.random() * 0.7), s = Math.random() < 0.35 ? 2 : 1;
      const d = this.add.image(x, y, this.dotTex()).setScale(s).setTint(num(color)).setDepth(60);
      this.tweens.add({ targets: d, x: x + Math.cos(a) * v, y: y + Math.sin(a) * v * 0.7 - up * Math.random(), alpha: { from: 1, to: 0.2 }, duration: 260 + Math.random() * 320, ease: 'Quad.out', onComplete: () => d.destroy() });
    }
  }
  /** Embers, fireflies, snow: slow specks that wander and come back. */
  motes(n: number, colors: readonly string[], area: { x: number; y: number; w: number; h: number }, rise: number, depth: number): void {
    if (calm()) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const d = this.add.image(0, 0, this.dotTex()).setDepth(depth).setTint(num(colors[i % colors.length]!));
      const go = (first: boolean) => {
        const x = area.x + Math.random() * area.w, y = area.y + Math.random() * area.h, t = 2600 + Math.random() * 4200;
        d.setPosition(x, y).setAlpha(0);
        this.tweens.add({ targets: d, x: x + (Math.random() - 0.5) * 26, y: y - rise * (0.6 + Math.random()), duration: t, delay: first ? Math.random() * 3000 : 0, onComplete: () => go(false) });
        this.tweens.add({ targets: d, alpha: 0.95, duration: t / 3, yoyo: true, hold: t / 4, delay: 0 });
      };
      go(true);
    }
  }
  /** Bands of mist that slide past each other. */
  fog(y: number, depth: number, color: string = R.night[5], alpha = 0.16): void {
    for (let i = 0; i < 4; i++) {
      const m = this.add.ellipse(this.w * (0.1 + i * 0.3), y + (i % 2) * 7, this.w * 0.7, 12 + (i % 3) * 5, num(color), alpha).setDepth(depth);
      if (!calm()) this.tweens.add({ targets: m, x: m.x + (i % 2 ? -34 : 34), duration: 9000 + i * 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }
}

/** Idle breathing with the odd blink, driven by one clock. */
export class Breather {
  private t = Math.random() * 1000;
  hold: number | null = null;
  constructor(readonly sprite: Phaser.GameObjects.Image, private readonly frames = 4, private readonly blinks = true) {}
  tick(dt: number): void {
    this.t += dt;
    const beat = Math.floor(this.t / 230);
    const f = this.hold ?? (this.blinks && beat % 17 === 0 ? 4 : beat % this.frames);
    if (this.sprite.active && this.sprite.frame?.name !== String(f)) this.sprite.setFrame(f);
  }
}
export const POSE = { cast: 5, castHigh: 6, hurt: 7 } as const;
export { POSES };
