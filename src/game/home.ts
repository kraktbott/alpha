import { num, RAMPS as R } from '../art/palette';
import { drawPet } from '../art/pets';
import { castle, frameTrees, ground, moon, sky, treeline } from '../art/scenery';
import { lookOf } from '../art/wand';
import { flame } from '../art/wizards';
import { Paint } from '../art/paint';
import { drawYou } from '../art/you';
import { myPet, myWand, save } from '../state/save';
import { Breather, calm, POSES, Stage } from './stage';

/** The castle at night. The title screen, the home screen, and the place everything comes back to. */
export class Home extends Stage {
  private breathers: Breather[] = [];
  private people: Phaser.GameObjects.GameObject[] = [];
  private lawn = 0;
  constructor() { super('home'); }

  create(): void {
    const { w, h } = this, top = Math.round(h * 0.735), c = castle(), cx = Math.floor(w / 2 - 75), cy = top - 176;
    this.breathers = []; this.people = [];
    this.lawn = Math.min(h - 62, top + 44);
    this.add.image(0, 0, this.tex(`sky${w}x${h}`, () => sky(w, h, top))).setOrigin(0);
    const m = this.add.image(w * 0.82, Math.max(26, h * 0.2), this.tex('moon', () => moon(17)));
    this.light(m.x, m.y, 44, R.wax[3], 0.34);
    this.add.image(0, 0, this.tex(`far${w}x${h}`, () => treeline(w, h, top - 26, 74, R.night[3], R.night[4], 3))).setOrigin(0);
    this.fog(top - 40, 1);
    this.add.image(0, 0, this.tex(`near${w}x${h}`, () => treeline(w, h, top - 8, 60, R.night[2], R.night[3], 6))).setOrigin(0).setDepth(1);
    this.fog(top - 16, 1, R.night[4], 0.2);
    this.add.image(cx, cy, this.tex('castle', () => c.picture)).setOrigin(0).setDepth(2);

    for (const [i, l] of c.lights.entries()) {
      const g = this.light(cx + l.x, cy + l.y, l.r, R.gold[4], 0.5).setDepth(3);
      if (!calm()) this.tweens.add({ targets: g, alpha: 0.3 + (i % 3) * 0.06, duration: 700 + ((i * 370) % 900), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const f = this.add.image(cx + c.flame[0], cy + c.flame[1] + 2, this.tex('bigflame', () => [0, 1, 2, 3].map((b) => { const p = new Paint(20, 26); flame(p, 10, 24, b, 1.8); return p; }))).setOrigin(0.5, 1).setDepth(4);
    this.breathers.push(new Breather(f, 4, false));
    const halo = this.light(f.x, f.y - 8, 40, R.gold[4], 0.6).setDepth(3);
    if (!calm()) this.tweens.add({ targets: halo, alpha: 0.42, scale: 1.08, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // Smoke from a chimney that changed its mind
    this.time.addEvent({ delay: calm() ? 2400 : 700, loop: true, callback: () => {
      const s = this.add.circle(cx + c.smoke[0], cy + c.smoke[1], 1.5 + Math.random() * 1.5, num(R.stone[4]), 0.5).setDepth(3);
      this.tweens.add({ targets: s, x: s.x - 10 - Math.random() * 12, y: s.y - 34, scale: 2.6, alpha: 0, duration: 3600, onComplete: () => s.destroy() });
    } });
    this.motes(10, [R.gold[4], R.gold[5], R.gold[3]], { x: f.x - 10, y: f.y - 14, w: 20, h: 10 }, 60, 4);

    this.add.image(0, 0, this.tex(`lawn${w}x${h}`, () => ground(w, h, top))).setOrigin(0).setDepth(5);
    this.light(w / 2, top + 6, 40, R.gold[3], 0.24).setDepth(5);
    this.motes(9, [R.moss[5], R.gold[6]], { x: 6, y: top - 10, w: w - 12, h: h - top }, 12, 8);
    this.add.image(0, 0, this.tex(`frame${w}x${h}`, () => frameTrees(w, h))).setOrigin(0).setDepth(9);
    this.fog(h - 20, 9, R.night[2], 0.3);
    this.refresh();
  }

  /** Put the player's wizard and pet on the lawn, as they look right now. */
  refresh(): void {
    this.people.forEach((p) => p.destroy());
    this.breathers = this.breathers.slice(0, 1);
    this.people = [];
    if (!save.made) return;
    const wand = myWand(), pet = myPet(), look = lookOf(wand.parts, wand.rarity);
    this.drop('me'); this.drop('mypet');
    this.tex('me', () => POSES.map((p) => drawYou(save.look, look, p)));
    this.tex('mypet', () => [0, 1, 2, 3].map((b) => drawPet(pet.species, pet.look, b)));
    const y = this.lawn, x = Math.round(this.w * 0.4);
    const shade = (sx: number, sw: number) => this.add.ellipse(sx, y, sw, 6, num(R.night[0]), 0.5).setDepth(6);
    const me = this.add.image(x, y + 2, 'me', 0).setOrigin(0.5, 1).setDepth(7), pt = this.add.image(x + 42, y + 3, 'mypet', 0).setOrigin(0.5, 1).setDepth(7).setFlipX(true);
    this.people.push(shade(x, 34), shade(x + 42, 30), me, pt, this.light(x + 15, y - 28, 14, R.gold[5], 0.5).setDepth(8));
    this.breathers.push(new Breather(me), new Breather(pt, 4, false));
  }
  override update(_: number, dt: number): void { for (const b of this.breathers) b.tick(dt); }
}
