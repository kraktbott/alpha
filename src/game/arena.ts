import Phaser from 'phaser';
import { drawNumber } from '../art/numbers';
import { num, RAMPS as R, STATUS_COLOR } from '../art/palette';
import { drawPet } from '../art/pets';
import { glade, moon } from '../art/scenery';
import { drawIcon, drawMark } from '../art/things';
import { play } from '../audio/sound';
import type { PetLook } from '../content/pets';
import type { Paint } from '../art/paint';
import { causeName } from '../sim/report';
import { SPELLS } from '../content/spells';
import type { Duel } from '../sim/duel';
import type { Cause, Ev, Loadout, Side, Status } from '../sim/types';
import { short } from '../ui/words';
import { Breather, calm, POSE, POSES, Stage } from './stage';
import type { Pose } from '../art/wizards';

/** What the battle view needs from the overlay. */
export interface Hud {
  hp(s: Side, hp: number, ward: number): void;
  status(side: Side, s: Status, total: number): void;
  magic(s: Side, n: number): void;
  guard(s: Side, up: boolean): void;
  /** The other wizard has just cast this. */
  theirs(spell: string): void;
  shout(text: string, side: Side | 'middle'): void;
  combo(n: number, from: string): void;
}
export interface Fighter { loadout: Loadout; draw: (pose: Pose) => Paint; key: string }
export interface Bout { sides: readonly [Fighter, Fighter]; duel: Duel; hud: Hud; top: number; bottom: number; ready: () => void }

/** Everyone on the grass: 0 and 1 are the player's wizard and pet, 2 and 3 the other side's. */
interface Actor { sprite: Phaser.GameObjects.Image; breath: Breather; x: number; y: number; pet: boolean; ice?: Phaser.GameObjects.Image | undefined; down: boolean }

const SCHOOL_COLOR: Record<string, string> = { candle: R.gold[4], frost: R.ice[4], moss: R.moss[4], ink: R.night[6], moth: R.rose[4], burrow: R.gold[5], grave: R.stone[5] };
const colorOf = (id: string): string => SCHOOL_COLOR[SPELLS[id]!.school]!;

/** On short screens the two sides stand almost level, so they spread out sideways instead. */
export const CLOSE = 34;
/** Where the two wizards' feet go, given the room the overlay leaves. */
export function standing(h: number, top: number, bottom: number): { foeY: number; meY: number } {
  const room = h - bottom - top;
  return { foeY: Math.round(top + Math.max(58, room * 0.44)), meY: Math.round(h - bottom - Math.max(4, room * 0.05)) };
}

export class Arena extends Stage {
  private bout!: Bout;
  private actors: Actor[] = [];
  private clock = 0;
  private waits: { at: number; go: () => void }[] = [];
  private runes: Phaser.GameObjects.Image[] = [];
  private night!: Phaser.GameObjects.Rectangle;
  private over = false;
  private todo: Ev[] = [];
  private running = false;
  private resting: (() => void)[] = [];
  private combo = 0;
  private shotFrom: Cause | null = null;
  pace = 1;
  constructor() { super('arena'); }

  init(b: Bout): void { this.bout = b; this.over = false; this.todo = []; this.running = false; this.resting = []; this.combo = 0; this.shotFrom = null; this.waits = []; this.actors = []; this.runes = []; this.clock = 0; }

  create(): void {
    const { w, h } = this, { sides, top, bottom } = this.bout;
    const { foeY, meY } = standing(h, top, bottom);
    const horizon = Math.max(24, foeY - 34), ringY = (foeY + meY) / 2 + 2;
    this.add.image(0, 0, this.tex(`glade${w}x${h}x${horizon}`, () => glade(w, h, horizon, ringY))).setOrigin(0);
    this.fog(horizon + 2, 1, R.night[6], 0.12);
    const rx = w * 0.45, ry = (h - horizon) * 0.3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; this.runes.push(this.light(w / 2 + Math.cos(a) * rx, ringY + Math.sin(a) * ry - 1, 10, R.gold[5], 0).setDepth(2)); }
    this.motes(8, [R.moss[5], R.gold[6]], { x: 4, y: horizon, w: w - 8, h: h - horizon - bottom }, 14, 3);
    const spots: [number, number][] = meY - foeY < CLOSE ? [[w * 0.17, meY], [w * 0.4, meY + 1], [w * 0.83, foeY], [w * 0.6, foeY - 1]] : [[w * 0.3, meY], [w * 0.74, meY + 2], [w * 0.7, foeY], [w * 0.26, foeY - 1]];
    spots.forEach(([x, y], u) => {
      const side = u < 2 ? 0 : 1, pet = u % 2 === 1, f = sides[side]!, p = f.loadout.pet as Loadout['pet'] & { look: PetLook };
      const key = `f${u}`;
      this.drop(key);
      this.tex(key, () => pet ? [0, 1, 2, 3].map((b) => drawPet(p.species, p.look, b)).concat([drawPet(p.species, p.look, 0), drawPet(p.species, p.look, 1, 'act'), drawPet(p.species, p.look, 2, 'act'), drawPet(p.species, p.look, 2, 'hurt')]) : POSES.map(f.draw));
      x = Math.round(x);
      this.add.ellipse(x, y - 1, pet ? 30 : 36, 7, num(R.night[0]), 0.45).setDepth(4);
      const sprite = this.add.image(x, y, key, 0).setOrigin(0.5, 1).setDepth(10 + y / 100).setFlipX(side === 1);
      const a: Actor = { sprite, breath: new Breather(sprite, 4, !pet), x, y, pet, down: false };
      this.actors.push(a);
      if (!calm()) { sprite.x = x + (side ? 90 : -90); this.tweens.add({ targets: sprite, x, duration: 420, delay: pet ? 120 : 0, ease: 'Back.out' }); }
    });
    this.night = this.add.rectangle(0, 0, w, h, num(R.night[0]), 0).setOrigin(0).setDepth(5);
    ([0, 1] as const).forEach((x) => { if (this.bout.duel.f[x].frozen) this.ice(this.actors[x * 2]!); });
    this.bout.ready();
  }
  override update(_: number, dt: number): void {
    dt = Math.min(dt, 60);
    for (const a of this.actors) a.breath.tick(dt);
    this.tweens.timeScale = this.pace;
    this.clock += dt * this.pace;
    const ready = this.waits.filter((x) => x.at <= this.clock);
    if (ready.length) { this.waits = this.waits.filter((x) => x.at > this.clock); ready.forEach((x) => x.go()); }
  }
  /** Show what just happened. Anything asked for while something is still playing waits its turn, and hurries things along. */
  show(events: readonly Ev[]): void { this.todo.push(...events); if (!this.running) void this.run(); }
  /** Resolves once everything asked for has been shown. */
  rest(): Promise<void> { return this.running ? new Promise((go) => this.resting.push(go)) : Promise.resolve(); }
  /** Stop without finishing, for example when leaving the screen. */
  abandon(): void { this.over = true; this.todo = []; this.resting = []; this.waits.splice(0).forEach((x) => x.go()); }
  private hurry = 1;
  /** The player has already moved on, so catch up with them. */
  rush(): void { if (this.running) this.hurry = 2.6; }
  private wait(ms: number): Promise<void> { return this.over ? Promise.resolve() : new Promise((go) => this.waits.push({ at: this.clock + ms / this.hurry, go })); }

  private origin(by: Cause): Actor | null {
    if (by.kind === 'pet' || by.kind === 'act' || by.kind === 'trick') return this.actors[by.side * 2 + 1]!;
    if (by.kind === 'spell' || by.kind === 'nature' || by.kind === 'wand' || by.kind === 'charm') return this.actors[by.side * 2]!;
    return null;
  }
  private colorOf(by: Cause): string {
    if (by.kind === 'spell') return colorOf(by.id);
    if (by.kind === 'burn') return R.gold[4];
    if (by.kind === 'thorns') return R.moss[4];
    if (by.kind === 'dark') return R.night[5];
    return by.kind === 'wand' ? R.gold[5] : by.kind === 'nature' ? R.rose[4] : R.wax[3];
  }
  /** Where the wand tip is, in a casting pose. */
  private tip(a: Actor): { x: number; y: number } { return a.pet ? { x: a.x, y: a.y - 16 } : { x: a.x + (a.sprite.flipX ? -15 : 15), y: a.y - 40 }; }
  private pop(a: Actor, text: string, color: string, big = false): void {
    const key = this.tex(`n${text}${color}${big ? 'b' : ''}`, () => drawNumber(text, color, big ? 2 : 1));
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
    if (calm()) return;
    a.sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.waits.push({ at: this.clock + 70, go: () => { a.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); if (a.ice) a.sprite.setTint(num(R.ice[4])); } });
  }

  private ice(a: Actor): void {
    a.sprite.setTint(num(R.ice[4])); a.ice?.destroy(); a.ice = this.light(a.x, a.y - 24, 30, R.ice[4], 0.7).setDepth(30); a.breath.hold = POSE.hurt;
  }
  private async run(): Promise<void> {
    this.running = true;
    while (this.todo.length && !this.over) await this.one(this.todo.shift()!);
    this.running = false; this.hurry = 1;
    if (!this.over) this.resting.splice(0).forEach((go) => go());
  }
  private async one(e: Ev): Promise<void> {
    const { sides, hud } = this.bout, loadouts = [sides[0].loadout, sides[1].loadout] as const, at = (s: Side): Actor => this.actors[s * 2]!;
    const quick = this.combo > 0 ? Math.max(0.34, 1 - this.combo * 0.07) : 1;
    switch (e.k) {
      case 'turn': {
        if (this.combo) { this.combo = 0; hud.combo(0, ''); this.lightRunes(0); }
        this.shotFrom = null; this.hurry = 1;
        hud.guard(e.s, false); hud.magic(e.s, e.magic);
        if (e.s === 1) { hud.shout('Their turn', 1); await this.wait(420); } else await this.wait(160);
        break;
      }
      case 'cast': {
        const a = at(e.s), s = SPELLS[e.spell]!;
        if (this.combo) { this.combo = 0; hud.combo(0, ''); this.lightRunes(0); }
        hud.magic(e.s, e.magic);
        if (e.s === 1) hud.theirs(s.id);
        hud.shout(e.again ? `${s.name}, again!` : s.name, e.s);
        this.pose(a, s.cost >= 6 ? POSE.castHigh : POSE.cast, 430);
        play.cast(e.s === 0);
        const icon = this.add.image(a.x + (e.s ? -30 : 30), a.y - 50, this.tex('i' + s.id, () => drawIcon(s.id))).setDepth(65);
        this.tweens.add({ targets: icon, y: icon.y - 7, duration: e.s ? 620 : 380, ease: 'Back.out', onComplete: () => icon.destroy() });
        this.burst(this.tip(a).x, this.tip(a).y, colorOf(s.id), s.cost >= 6 ? 22 : 7, s.cost >= 6 ? 30 : 14, 4);
        // Their spells get a moment longer, so there is time to read what is coming.
        await this.wait(e.again ? 200 : e.s ? 560 : s.cost >= 6 ? 380 : 220);
        if (s.id === 'moon') await this.dropMoon(at(e.s ? 0 : 1));
        break;
      }
      case 'act': case 'trick': {
        const a = this.actors[e.s * 2 + 1]!;
        this.pose(a, POSE.cast, 260);
        play.pet();
        if (e.k === 'trick') { hud.shout(loadouts[e.s].pet.trick.name, e.s); this.burst(a.x, a.y - 14, R.wax[3], 12, 22); }
        if (!calm()) this.tweens.add({ targets: a.sprite, y: a.y - (e.k === 'trick' ? 12 : 6), duration: 90, yoyo: true });
        await this.wait(e.k === 'trick' ? 320 : 170);
        break;
      }
      case 'proc': {
        this.combo = e.combo;
        hud.combo(this.combo, causeName(e.by, loadouts));
        this.lightRunes(this.combo);
        play.combo(this.combo);
        const a = this.origin(e.by)!, t = e.by.kind === 'wand' ? this.tip(a) : { x: a.x, y: a.y - (a.pet ? 14 : 24) };
        const ring = this.add.circle(t.x, t.y, 3).setStrokeStyle(1, num(this.colorOf(e.by))).setDepth(58);
        this.tweens.add({ targets: ring, scale: e.by.kind === 'nature' ? 7 : 4, alpha: 0, duration: 300, onComplete: () => ring.destroy() });
        if (this.combo % 5 === 0 && !calm()) this.cameras.main.shake(120, 0.004 + Math.min(this.combo, 20) * 0.0004);
        this.shotFrom = null;
        await this.wait(170 * quick);
        break;
      }
      case 'hit': {
        const a = at(e.to), o = this.origin(e.by), again = this.shotFrom && JSON.stringify(this.shotFrom) === JSON.stringify(e.by);
        if (o && o !== a && !(e.by.kind === 'spell' && e.by.id === 'moon')) { this.fly(this.tip(o), a, this.colorOf(e.by), this.weight(e.to, e.n) > 11 ? 5 : 3, again ? 110 : 160 * quick + 20); await this.wait(again ? 100 : 150 * quick + 20); }
        this.shotFrom = e.by;
        hud.hp(e.to, e.hp, e.ward);
        if (e.soaked) { play.ward(); this.pop(a, short(e.soaked), R.night[6]); this.burst(a.x, a.y - 24, R.night[7], 6, 22); }
        if (e.n) {
          // How heavy it feels depends on the share of health it took, not on the size of the number.
          const w = this.weight(e.to, e.n);
          play.hit(w);
          this.pose(a, POSE.hurt, 190);
          this.flash(a, 0xffffff);
          this.pop(a, short(e.n), e.by.kind === 'burn' ? R.gold[4] : e.by.kind === 'thorns' ? R.moss[5] : R.wax[4], w >= 12);
          this.burst(a.x, a.y - 26, this.colorOf(e.by), Math.min(26, 5 + w), 16 + Math.min(60, w * 1.6));
          if (!calm()) {
            this.tweens.add({ targets: a.sprite, x: { from: a.x + (e.to ? 4 : -4), to: a.x }, duration: 150, ease: 'Quad.out' });
            if (w >= 10) this.cameras.main.shake(90 + Math.min(200, w * 4), 0.003 + Math.min(0.018, w * 0.0004));
          }
        }
        await this.wait(this.weight(e.to, e.n) >= 18 ? 260 : 100 * quick);
        break;
      }
      case 'give': {
        hud.status(e.to, e.status, e.total);
        const a = at(e.to), o = this.origin(e.by);
        play.status(e.status);
        const m = this.add.image(o && o !== a ? this.tip(o).x : a.x, o && o !== a ? this.tip(o).y : a.y - 14, this.tex('m' + e.status, () => drawMark(e.status))).setDepth(64);
        this.tweens.add({ targets: m, x: a.x, y: a.y - 38, duration: 190, ease: 'Quad.out' });
        this.tweens.add({ targets: m, alpha: 0, y: '-=8', delay: 240, duration: 160, onComplete: () => m.destroy() });
        this.burst(a.x, a.y - 20, STATUS_COLOR[e.status], 4, 14);
        await this.wait(120 * quick);
        break;
      }
      case 'fade': hud.status(e.to, e.status, e.total); break;
      case 'pay': { hud.hp(e.s, e.hp, -1); this.pop(at(e.s), short(e.n), R.night[6]); play.status('hex'); await this.wait(120); break; }
      case 'heal': { hud.hp(e.to, e.hp, -1); play.heal(); this.pop(at(e.to), `+${short(e.n)}`, R.moss[5]); await this.wait(130 * quick); break; }
      case 'magic': {
        hud.magic(e.to, e.magic);
        if (!e.by) break;
        const a = at(e.to), m = this.add.image(a.x, a.y - (e.n > 0 ? 20 : 40), this.tex('mmagic', () => drawMark('magic'))).setDepth(64);
        this.tweens.add({ targets: m, y: m.y + (e.n > 0 ? -22 : 14), alpha: { from: 1, to: 0 }, duration: 420, onComplete: () => m.destroy() });
        this.burst(a.x, a.y - 26, R.ice[5], 6, 18); play.magic(e.n > 0);
        await this.wait(120 * quick);
        break;
      }
      case 'freeze': {
        const a = at(e.to);
        hud.status(e.to, 'frost', e.total);
        play.freeze(); hud.shout('Frozen!', e.to); this.ice(a);
        this.burst(a.x, a.y - 26, R.ice[5], 18, 34);
        await this.wait(260);
        break;
      }
      case 'thaw': { const a = at(e.s); a.ice?.destroy(); a.ice = undefined; a.breath.hold = null; a.sprite.clearTint(); this.burst(a.x, a.y - 20, R.ice[4], 12, 28); break; }
      case 'guard': {
        const a = at(e.s);
        hud.magic(e.s, e.magic); hud.guard(e.s, true); hud.shout(e.s ? 'They set a hidden guard' : 'Guard set', e.s);
        play.ward(); this.ring(a, R.night[7]);
        await this.wait(e.s ? 520 : 220);
        break;
      }
      case 'spring': {
        const a = at(e.s), s = SPELLS[e.spell]!;
        hud.shout(e.guard === 'door' ? 'The door is shut!' : e.guard === 'mirror' ? `${s.name}, returned!` : 'Laces tied! It fizzles', e.s);
        if (e.guard !== 'door') hud.guard(e.s, false);
        play.spring(); this.ring(a, R.gold[5]);
        const icon = this.add.image(a.x + (e.s ? -26 : 26), a.y - 34, this.tex('i' + e.guard, () => drawIcon(e.guard))).setDepth(66).setScale(calm() ? 1 : 2);
        this.tweens.add({ targets: icon, scale: 1, duration: 160 });
        this.tweens.add({ targets: icon, alpha: 0, delay: 700, duration: 160, onComplete: () => icon.destroy() });
        if (!calm()) this.cameras.main.shake(140, 0.006);
        await this.wait(620);
        break;
      }
      case 'unguard': { hud.guard(e.s, false); hud.shout('Guard knocked away', e.s); play.no(); await this.wait(300); break; }
      case 'stay': {
        hud.hp(e.s, e.hp, 0);
        const a = at(e.s);
        hud.shout('Not on my shift!', e.s); play.reveal('plain'); this.burst(a.x, a.y - 20, R.wax[3], 26, 46); if (!calm()) this.cameras.main.flash(160, 255, 241, 184);
        await this.wait(620);
        break;
      }
      case 'dark': {
        this.night.setAlpha(Math.min(0.55, 0.2 + e.n * 0.03));
        if (e.n <= 2) { hud.shout('The Dark leans in', 'middle'); play.dark(); await this.wait(700); }
        break;
      }
      case 'fall': {
        const a = at(e.s);
        a.down = true; a.ice?.destroy(); a.ice = undefined;
        a.breath.hold = POSE.hurt; a.sprite.clearTint(); play.poof();
        const slow = this.pace; this.pace = Math.min(slow, 0.45);
        if (!calm()) { this.cameras.main.flash(120, 255, 248, 220); this.cameras.main.shake(320, 0.012); }
        this.burst(a.x, a.y - 26, R.gold[5], 40, 62); this.burst(a.x, a.y - 26, R.stone[5], 30, 40);
        this.tweens.add({ targets: a.sprite, angle: e.s ? 82 : -82, y: a.y - 6, alpha: 0.7, duration: 330, ease: 'Bounce.out' });
        await this.wait(300);
        this.pace = slow;
        break;
      }
      case 'end': {
        hud.combo(0, '');
        const a = at(e.winner);
        a.breath.hold = POSE.castHigh;
        this.burst(this.tip(a).x, this.tip(a).y, R.gold[5], 26, 44, 30); await this.wait(750);
      }
    }
  }
  /** Damage as if both wizards had ordinary health, so big numbers late in the game feel no louder than small ones early on. */
  private weight(s: Side, n: number): number { return (n / this.bout.duel.f[s].max) * 174; }
  private ring(a: Actor, color: string): void {
    const r = this.add.circle(a.x, a.y - 24, 8).setStrokeStyle(2, num(color)).setDepth(57);
    this.tweens.add({ targets: r, scale: 4, alpha: 0, duration: 420, onComplete: () => r.destroy() });
  }
  private lightRunes(n: number): void { this.runes.forEach((r, i) => r.setAlpha(i < n ? 0.95 : 0).setTint(num(n > 12 ? R.rose[4] : R.gold[5]))); }
  private async dropMoon(a: Actor): Promise<void> {
    const m = this.add.image(a.x + 12, -20, this.tex('moon', () => moon(17))).setDepth(62), g = this.light(m.x, m.y, 44, R.wax[3], 0.6).setDepth(61);
    this.tweens.add({ targets: [m, g], x: a.x, y: a.y - 26, duration: 300, ease: 'Quad.in', onComplete: () => { g.destroy(); this.tweens.add({ targets: m, y: -30, duration: 480, delay: 60, ease: 'Quad.in', onComplete: () => m.destroy() }); } });
    await this.wait(300);
  }
}
