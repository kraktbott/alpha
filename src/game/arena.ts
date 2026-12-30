import Phaser from 'phaser';
import { num, RAMPS as R, STATUS_COLOR } from '../art/palette';
import { drawPet } from '../art/pets';
import { glade, moon } from '../art/scenery';
import { drawIcon, drawMark } from '../art/things';
import { play } from '../audio/sound';
import type { PetLook } from '../content/pets';
import type { Paint } from '../art/paint';
import { causeName } from '../sim/report';
import type { Cause, Loadout, Result, Side, Status, UnitId } from '../sim/types';
import { Breather, calm, POSE, POSES, Stage } from './stage';
import type { Pose } from '../art/wizards';

/** What the battle view needs from the overlay. */
export interface Hud {
  hp(u: UnitId, hp: number, ward: number): void;
  status(u: UnitId, s: Status, total: number): void;
  slot(side: Side, slot: number): void;
  shout(text: string, side: Side | 'middle'): void;
  combo(n: number, from: string): void;
}
export interface Fighter { loadout: Loadout; draw: (pose: Pose) => Paint; key: string }
export interface Bout { sides: readonly [Fighter, Fighter]; result: Result; hud: Hud; top: number; bottom: number; done: () => void }

interface Actor { sprite: Phaser.GameObjects.Image; breath: Breather; x: number; y: number; pet: boolean; bar?: Phaser.GameObjects.Rectangle; max: number; ice?: Phaser.GameObjects.Image | undefined; down: boolean }

const SPELL_COLOR: Record<string, string> = {
  tallow: R.gold[4], snuff: R.gold[5], grievances: R.wax[3], shoulder: R.ice[4], hedge: R.moss[4], moon: R.wax[4], encore: R.rose[4], broth: R.moss[5], whistle: R.gold[5], gate: R.stone[4], stare: R.rose[4], briar: R.moss[4],
};

export class Arena extends Stage {
  private bout!: Bout;
  private actors: Actor[] = [];
  private clock = 0;
  private waits: { at: number; go: () => void }[] = [];
  private runes: Phaser.GameObjects.Image[] = [];
  private night!: Phaser.GameObjects.Rectangle;
  private over = false;
  pace = 1;
  skipping = false;
  constructor() { super('arena'); }

  init(b: Bout): void { this.bout = b; this.over = false; this.skipping = false; this.waits = []; this.actors = []; this.runes = []; this.clock = 0; }

  create(): void {
    const { w, h } = this, { sides, top, bottom } = this.bout;
    const room = h - bottom - top;
    const foeY = Math.round(top + Math.min(76, room * 0.47)), meY = Math.round(h - bottom - Math.min(14, room * 0.05));
    const horizon = Math.max(24, foeY - 34), ringY = (foeY + meY) / 2 + 2;
    this.add.image(0, 0, this.tex(`glade${w}x${h}x${horizon}`, () => glade(w, h, horizon, ringY))).setOrigin(0);
    this.fog(horizon + 2, 1, R.night[6], 0.12);
    const rx = w * 0.45, ry = (h - horizon) * 0.3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; this.runes.push(this.light(w / 2 + Math.cos(a) * rx, ringY + Math.sin(a) * ry - 1, 10, R.gold[5], 0).setDepth(2)); }
    this.motes(8, [R.moss[5], R.gold[6]], { x: 4, y: horizon, w: w - 8, h: h - horizon - bottom }, 14, 3);
    const spots: [number, number][] = [[w * 0.3, meY], [w * 0.74, meY + 2], [w * 0.7, foeY], [w * 0.26, foeY - 1]];
    spots.forEach(([x, y], u) => {
      const side = u < 2 ? 0 : 1, pet = u % 2 === 1, f = sides[side]!, p = f.loadout.pet as Loadout['pet'] & { look: PetLook };
      const key = `f${u}`;
      this.drop(key);
      this.tex(key, () => pet ? [0, 1, 2, 3].map((b) => drawPet(p.species, p.look, b)).concat([drawPet(p.species, p.look, 0), drawPet(p.species, p.look, 1, 'act'), drawPet(p.species, p.look, 2, 'act'), drawPet(p.species, p.look, 2, 'hurt')]) : POSES.map(f.draw));
      x = Math.round(x);
      this.add.ellipse(x, y - 1, pet ? 30 : 36, 7, num(R.night[0]), 0.45).setDepth(4);
      const sprite = this.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(10 + y / 100).setFlipX(side === 1);
      const a: Actor = { sprite, breath: new Breather(sprite, 4, !pet), x, y, pet, max: pet ? p.hp : f.loadout.wand.hp, down: false };
      if (pet) { this.add.rectangle(x - 12, y + 3, 24, 4, num(R.night[0])).setOrigin(0).setDepth(20); a.bar = this.add.rectangle(x - 11, y + 4, 22, 2, num(side ? R.rose[3] : R.moss[4])).setOrigin(0).setDepth(21); }
      this.actors.push(a);
      if (!calm()) { sprite.x = x + (side ? 90 : -90); this.tweens.add({ targets: sprite, x, duration: 420, delay: pet ? 120 : 0, ease: 'Back.out' }); }
    });
    this.night = this.add.rectangle(0, 0, w, h, num(R.night[0]), 0).setOrigin(0).setDepth(5);
    void this.run();
  }
  override update(_: number, dt: number): void {
    dt = Math.min(dt, 60);
    for (const a of this.actors) a.breath.tick(dt);
    this.tweens.timeScale = this.pace;
    this.clock += dt * this.pace;
    const ready = this.waits.filter((x) => x.at <= this.clock);
    if (ready.length) { this.waits = this.waits.filter((x) => x.at > this.clock); ready.forEach((x) => x.go()); }
  }
  skip(): void { this.skipping = true; this.waits.splice(0).forEach((x) => x.go()); }
  /** Stop without finishing, for example when leaving the screen. */
  abandon(): void { this.over = true; this.skip(); }
  private wait(ms: number): Promise<void> { return this.skipping ? Promise.resolve() : new Promise((go) => this.waits.push({ at: this.clock + ms, go })); }

  private origin(by: Cause): Actor | null {
    if (by.kind === 'spell' || by.kind === 'act') return this.actors[by.unit]!;
    if (by.kind === 'pet') return this.actors[by.side * 2 + 1]!;
    if (by.kind === 'nature' || by.kind === 'wand') return this.actors[by.side * 2]!;
    return null;
  }
  private colorOf(by: Cause): string {
    if (by.kind === 'spell') return SPELL_COLOR[by.id] ?? R.wax[4];
    if (by.kind === 'burn') return R.gold[4];
    if (by.kind === 'thorns') return R.moss[4];
    if (by.kind === 'dark') return R.night[5];
    return by.kind === 'wand' ? R.gold[5] : by.kind === 'nature' ? R.rose[4] : R.wax[3];
  }
  /** Where the wand tip is, in a casting pose. */
  private tip(a: Actor): { x: number; y: number } { return a.pet ? { x: a.x, y: a.y - 16 } : { x: a.x + (a.sprite.flipX ? -15 : 15), y: a.y - 40 }; }
  private pop(a: Actor, text: string, color: string, big = false): void {
    const key = `n${text}${color}${big ? 'b' : ''}`;
    if (!this.textures.exists(key)) {
      const c = document.createElement('canvas'), g = c.getContext('2d')!, size = big ? 20 : 15, font = `${size}px "Jersey 10"`;
      g.font = font; c.width = Math.ceil(g.measureText(text).width) + 4; c.height = size + 2; g.font = font; g.textBaseline = 'top';
      g.fillStyle = R.night[0]; for (const [x, y] of [[1, 0], [0, 1], [2, 1], [1, 2], [0, 0], [2, 2], [0, 2], [2, 0]] as const) g.fillText(text, x + 1, y);
      g.fillStyle = color; g.fillText(text, 2, 1);
      // Fonts are smoothed by the browser; snap every pixel to fully on or off so numbers match the art.
      const d = g.getImageData(0, 0, c.width, c.height); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 110 ? 255 : 0; g.putImageData(d, 0, 0);
      this.textures.addCanvas(key, c);
    }
    const t = this.add.image(Math.round(a.x + (Math.random() - 0.5) * 18), a.y - (a.pet ? 22 : 44), key).setDepth(70);
    this.tweens.add({ targets: t, y: t.y - 16, duration: 640, ease: 'Cubic.out' });
    this.tweens.add({ targets: t, alpha: 0, delay: 480, duration: 200, onComplete: () => t.destroy() });
  }
  private fly(from: { x: number; y: number }, to: Actor, color: string, size = 3, ms = 170): void {
    const o = this.light(from.x, from.y, 8, color, 1).setDepth(55), core = this.add.rectangle(from.x, from.y, size, size, num(R.wax[4])).setDepth(56);
    const x = to.x, y = to.y - (to.pet ? 12 : 26);
    this.tweens.add({ targets: [o, core], x, y, duration: ms, ease: 'Quad.in', onUpdate: () => { if (Math.random() < 0.6) { const d = this.add.image(core.x, core.y, this.dotTex()).setTint(num(color)).setDepth(54); this.tweens.add({ targets: d, alpha: 0, duration: 260, onComplete: () => d.destroy() }); } }, onComplete: () => { o.destroy(); core.destroy(); } });
  }
  private pose(a: Actor, frame: number, ms: number): void { a.breath.hold = frame; const at = this.clock + ms; this.waits.push({ at, go: () => { if (!a.down && a.breath.hold === frame) a.breath.hold = null; } }); }
  private flash(a: Actor, color: number): void {
    a.sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.waits.push({ at: this.clock + 70, go: () => { a.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); if (a.ice) a.sprite.setTint(num(R.ice[4])); } });
  }

  private async run(): Promise<void> {
    const { sides, result, hud } = this.bout, loadouts = [sides[0].loadout, sides[1].loadout] as const;
    await this.wait(650);
    let combo = 0, shotFrom: Cause | null = null;
    for (const e of result.log) {
      if (this.over) return;
      const quick = combo > 0 ? Math.max(0.34, 1 - combo * 0.07) : 1;
      switch (e.k) {
        case 'turn': {
          if (!e.given && combo) { combo = 0; hud.combo(0, ''); this.lightRunes(0); }
          shotFrom = null;
          if (e.given && !this.skipping) { hud.shout('Right away!', e.u < 2 ? 0 : 1); await this.wait(160); }
          await this.wait(e.u % 2 ? 90 : 170);
          break;
        }
        case 'cast': {
          const a = this.actors[e.u]!, side = (e.u < 2 ? 0 : 1) as Side, s = loadouts[side].spells[e.slot]!;
          hud.slot(side, e.slot);
          if (this.skipping) break;
          hud.shout(e.again ? `${s.name}, again!` : s.name, side);
          this.pose(a, POSE.cast, 430);
          play.cast(side === 0);
          const icon = this.add.image(a.x, a.y - 66, this.tex('i' + s.id, () => drawIcon(s.id))).setDepth(65).setScale(1);
          this.tweens.add({ targets: icon, y: icon.y - 7, duration: 320, ease: 'Back.out', onComplete: () => icon.destroy() });
          this.burst(this.tip(a).x, this.tip(a).y, SPELL_COLOR[s.id] ?? R.wax[4], 7, 14, 4);
          await this.wait(e.again ? 250 : 330);
          if (s.id === 'moon') await this.dropMoon(this.actors[side ? 0 : 2]!);
          break;
        }
        case 'act': {
          const a = this.actors[e.u]!;
          if (this.skipping) break;
          this.pose(a, POSE.cast, 260);
          play.pet();
          if (!calm()) this.tweens.add({ targets: a.sprite, y: a.y - 6, duration: 90, yoyo: true });
          await this.wait(200);
          break;
        }
        case 'proc': {
          combo = e.combo;
          hud.combo(combo, causeName(e.by, loadouts));
          this.lightRunes(combo);
          if (this.skipping) break;
          play.combo(combo);
          const a = this.origin(e.by)!, t = e.by.kind === 'wand' ? this.tip(a) : { x: a.x, y: a.y - (a.pet ? 14 : 24) };
          const ring = this.add.circle(t.x, t.y, 3).setStrokeStyle(1, num(this.colorOf(e.by))).setDepth(58);
          this.tweens.add({ targets: ring, scale: e.by.kind === 'nature' ? 7 : 4, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
          if (combo % 5 === 0 && !calm()) this.cameras.main.shake(120, 0.004 + Math.min(combo, 20) * 0.0004);
          shotFrom = null;
          await this.wait(190 * quick);
          break;
        }
        case 'hit': {
          const a = this.actors[e.to]!;
          if (!this.skipping) {
            const o = this.origin(e.by), again = shotFrom && JSON.stringify(shotFrom) === JSON.stringify(e.by);
            if (o && o !== a && !(e.by.kind === 'spell' && e.by.id === 'moon')) { this.fly(this.tip(o), a, this.colorOf(e.by), e.n > 11 ? 5 : 3, again ? 110 : 160 * quick + 20); await this.wait(again ? 100 : 150 * quick + 20); }
            shotFrom = e.by;
          }
          hud.hp(e.to, e.hp, e.ward);
          if (a.bar) a.bar.width = Math.max(0, Math.round((22 * e.hp) / a.max));
          if (this.skipping) break;
          if (e.soaked) { play.ward(); this.pop(a, String(e.soaked), R.night[6]); this.burst(a.x, a.y - 24, R.night[7], 6, 22); }
          if (e.n) {
            play.hit(e.n);
            this.pose(a, POSE.hurt, 190);
            this.flash(a, 0xffffff);
            this.pop(a, String(e.n), e.by.kind === 'burn' ? R.gold[4] : e.by.kind === 'thorns' ? R.moss[5] : R.wax[4], e.n >= 12);
            this.burst(a.x, a.y - (a.pet ? 12 : 26), this.colorOf(e.by), Math.min(22, 5 + e.n), 16 + e.n * 1.6);
            if (!calm()) {
              this.tweens.add({ targets: a.sprite, x: { from: a.x + (e.to < 2 ? -4 : 4), to: a.x }, duration: 150, ease: 'Quad.out' });
              if (e.n >= 10) this.cameras.main.shake(90 + e.n * 4, 0.003 + e.n * 0.0004);
            }
          }
          await this.wait(e.n >= 14 ? 210 : 100 * quick);
          break;
        }
        case 'give': {
          hud.status(e.to, e.status, e.total);
          if (this.skipping) break;
          const a = this.actors[e.to]!, o = this.origin(e.by);
          play.status(e.status);
          const m = this.add.image(o && o !== a ? this.tip(o).x : a.x, o && o !== a ? this.tip(o).y : a.y - 14, this.tex('m' + e.status, () => drawMark(e.status))).setDepth(64);
          this.tweens.add({ targets: m, x: a.x, y: a.y - (a.pet ? 20 : 38), duration: 190, ease: 'Quad.out' });
          this.tweens.add({ targets: m, alpha: 0, y: '-=8', delay: 240, duration: 160, onComplete: () => m.destroy() });
          this.burst(a.x, a.y - 20, STATUS_COLOR[e.status], 4, 14);
          await this.wait(130 * quick);
          break;
        }
        case 'fade': hud.status(e.to, e.status, e.total); break;
        case 'heal': {
          hud.hp(e.to, e.hp, -1);
          if (this.skipping) break;
          play.heal(); this.pop(this.actors[e.to]!, `+${e.n}`, R.moss[5]);
          await this.wait(140 * quick);
          break;
        }
        case 'freeze': {
          const a = this.actors[e.to]!;
          hud.status(e.to, 'frost', e.total);
          if (this.skipping) break;
          play.freeze(); hud.shout('Frozen!', e.to < 2 ? 0 : 1);
          a.sprite.setTint(num(R.ice[4])); a.ice = this.light(a.x, a.y - 24, 30, R.ice[4], 0.7).setDepth(30); a.breath.hold = POSE.hurt;
          this.burst(a.x, a.y - 26, R.ice[5], 18, 34);
          await this.wait(260);
          break;
        }
        case 'skip': {
          const a = this.actors[e.u]!;
          a.ice?.destroy(); a.ice = undefined; a.breath.hold = null; a.sprite.clearTint();
          if (this.skipping) break;
          hud.shout('Too cold to move', e.u < 2 ? 0 : 1); this.burst(a.x, a.y - 20, R.ice[4], 12, 28); play.ward();
          await this.wait(420);
          break;
        }
        case 'stay': {
          hud.hp(e.u, e.hp, 0);
          if (this.skipping) break;
          const a = this.actors[e.u]!;
          hud.shout('Not on my shift!', e.u < 2 ? 0 : 1); play.reveal('plain'); this.burst(a.x, a.y - 20, R.wax[3], 26, 46); this.cameras.main.flash(160, 255, 241, 184);
          await this.wait(620);
          break;
        }
        case 'dark': {
          this.night.setAlpha(Math.min(0.55, 0.2 + e.n * 0.03));
          if (this.skipping) break;
          if (e.n === 1) { hud.shout('The Dark leans in', 'middle'); play.dark(); await this.wait(700); }
          break;
        }
        case 'fall': {
          const a = this.actors[e.u]!;
          a.down = true; a.ice?.destroy(); a.ice = undefined;
          if (this.skipping) { a.sprite.setAlpha(a.pet ? 0 : 0.35); break; }
          a.breath.hold = POSE.hurt; a.sprite.clearTint();
          play.poof();
          if (a.pet) { this.burst(a.x, a.y - 12, R.stone[5], 16, 26); this.tweens.add({ targets: a.sprite, x: a.x + (e.u < 2 ? 110 : -110), duration: 480, ease: 'Quad.in' }); hud.shout(`${loadouts[e.u < 2 ? 0 : 1].pet.name} runs off!`, e.u < 2 ? 0 : 1); await this.wait(380); } else {
            const slow = this.pace; this.pace = Math.min(slow, 0.45);
            this.cameras.main.flash(120, 255, 248, 220); if (!calm()) this.cameras.main.shake(320, 0.012);
            this.burst(a.x, a.y - 26, R.gold[5], 40, 62); this.burst(a.x, a.y - 26, R.stone[5], 30, 40);
            this.tweens.add({ targets: a.sprite, angle: e.u < 2 ? -82 : 82, y: a.y - 6, alpha: 0.7, duration: 330, ease: 'Bounce.out' });
            await this.wait(300);
            this.pace = slow;
          }
          break;
        }
        case 'end': {
          hud.combo(0, '');
          const a = this.actors[e.winner * 2]!;
          a.breath.hold = POSE.castHigh;
          if (!this.skipping) { this.burst(this.tip(a).x, this.tip(a).y, R.gold[5], 26, 44, 30); await this.wait(750); }
        }
      }
    }
    if (!this.over) { this.over = true; this.bout.done(); }
  }
  private lightRunes(n: number): void { this.runes.forEach((r, i) => r.setAlpha(i < n ? 0.95 : 0).setTint(num(n > 12 ? R.rose[4] : R.gold[5]))); }
  private async dropMoon(a: Actor): Promise<void> {
    const m = this.add.image(a.x + 12, -20, this.tex('moon', () => moon(17))).setDepth(62), g = this.light(m.x, m.y, 44, R.wax[3], 0.6).setDepth(61);
    this.tweens.add({ targets: [m, g], x: a.x, y: a.y - 26, duration: 300, ease: 'Quad.in', onComplete: () => { g.destroy(); this.tweens.add({ targets: m, y: -30, duration: 480, delay: 60, ease: 'Quad.in', onComplete: () => m.destroy() }); } });
    await this.wait(300);
  }
}
