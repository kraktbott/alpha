import { INK, RAMPS, rgb, type RampName } from './palette';

export type Pt = readonly [number, number];

/** A set of pixels, built from simple shapes. */
export class Mask {
  readonly on: Uint8Array;
  /** The area that may contain pixels, so big canvases stay cheap. */
  x0 = 1e9; y0 = 1e9; x1 = -1; y1 = -1;
  constructor(readonly w: number, readonly h: number) { this.on = new Uint8Array(w * h); }

  private each(x0: number, y0: number, x1: number, y1: number, test: (x: number, y: number) => boolean): this {
    const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(this.w - 1, Math.ceil(x1)), Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(this.h - 1, Math.ceil(y1));
    if (X1 < X0 || Y1 < Y0) return this;
    this.x0 = Math.min(this.x0, X0); this.x1 = Math.max(this.x1, X1); this.y0 = Math.min(this.y0, Y0); this.y1 = Math.max(this.y1, Y1);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) if (test(x + 0.5, y + 0.5)) this.on[y * this.w + x] = 1;
    return this;
  }
  oval(cx: number, cy: number, rx: number, ry: number): this { return this.each(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1); }
  rect(x0: number, y0: number, w: number, h: number): this { return this.each(x0, y0, x0 + w, y0 + h, (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h); }
  poly(pts: readonly Pt[]): this { return this.each(...box(pts, 1), (x, y) => inside(pts, x, y)); }
  /** A smooth closed outline through the points. */
  blob(pts: readonly Pt[]): this { return this.poly(smooth(pts, true)); }
  /** A line with thickness that can taper. */
  stroke(pts: readonly Pt[], from: number, to = from, curved = true): this {
    const path = curved && pts.length > 2 ? smooth(pts, false) : pts;
    const n = path.length - 1;
    return this.each(...box(path, Math.max(from, to) + 1), (x, y) => {
      for (let i = 0; i < n; i++) {
        const [ax, ay] = path[i]!, [bx, by] = path[i + 1]!;
        const dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const r = from + (to - from) * ((i + t) / n);
        if ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 <= r * r) return true;
      }
      return false;
    });
  }
  cut(shape: (m: Mask) => void): this {
    const m = new Mask(this.w, this.h);
    shape(m);
    for (let i = 0; i < this.on.length; i++) if (m.on[i]) this.on[i] = 0;
    return this;
  }
  keep(shape: (m: Mask) => void): this {
    const m = new Mask(this.w, this.h);
    shape(m);
    for (let i = 0; i < this.on.length; i++) if (!m.on[i]) this.on[i] = 0;
    return this;
  }
}

function box(p: readonly Pt[], pad: number): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
}
function inside(p: readonly Pt[], x: number, y: number): boolean {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i]!, [xj, yj] = p[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}
function smooth(p: readonly Pt[], closed: boolean): Pt[] {
  const n = p.length, out: Pt[] = [];
  const at = (i: number) => (closed ? p[(i + n) % n]! : p[Math.max(0, Math.min(n - 1, i))]!);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let k = 0; k < 6; k++) {
      const t = k / 6, t2 = t * t, t3 = t2 * t;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(p[n - 1]!);
  return out;
}

export interface Shade {
  /** How rounded the form looks, in pixels from the edge. 0 = flat. */
  round?: number;
  /** Middle step of the ramp. */
  base?: number;
  /** How far light and dark move from the middle. */
  contrast?: number;
  /** Darker toward the bottom by this many steps. */
  fall?: number;
  /** Outline: 'ink' (default), 'soft' (darkest of its own ramp) or none. */
  line?: 'ink' | 'soft' | 'none';
  /** Lines or areas pushed darker (-) or lighter (+). */
  folds?: readonly { by: number; shape: (m: Mask) => void }[];
}

/** Light comes from the moon: up and to the left. */
const LX = -0.62, LY = -0.78;

export class Paint {
  /** 0 = clear, otherwise 1 + index into `colors`. */
  readonly px: Uint8Array;
  static readonly colors: string[] = [];
  private static readonly ids = new Map<string, number>();
  constructor(readonly w: number, readonly h: number) { this.px = new Uint8Array(w * h); }

  static id(hex: string): number {
    let i = Paint.ids.get(hex);
    if (!i) { Paint.colors.push(hex); i = Paint.colors.length; Paint.ids.set(hex, i); }
    return i;
  }

  dot(x: number, y: number, hex: string): this {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = Paint.id(hex);
    return this;
  }
  dots(hex: string, ...pts: Pt[]): this { for (const [x, y] of pts) this.dot(x, y, hex); return this; }
  row(x: number, y: number, n: number, hex: string): this { for (let i = 0; i < n; i++) this.dot(x + i, y, hex); return this; }
  col(x: number, y: number, n: number, hex: string): this { for (let i = 0; i < n; i++) this.dot(x, y + i, hex); return this; }
  clear(x: number, y: number): this { this.px[y * this.w + x] = 0; return this; }

  flat(hex: string, shape: (m: Mask) => void): this {
    const m = new Mask(this.w, this.h);
    shape(m);
    const id = Paint.id(hex);
    for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) { const i = y * this.w + x; if (m.on[i]) this.px[i] = id; }
    return this;
  }

  /** One solid form: shaded from a ramp, lit by the moon, with its own outline. */
  part(ramp: RampName, shape: (m: Mask) => void, o: Shade = {}): this {
    const colors = RAMPS[ramp];
    const { round = 4, base = Math.floor(colors.length / 2), contrast = 1.5, fall = 0, line = 'ink' } = o;
    const m = new Mask(this.w, this.h);
    shape(m);
    if (m.x1 < 0) return this;
    // Work on just the part of the canvas this form covers, plus a 2-pixel margin.
    const ox = m.x0 - 2, oy = m.y0 - 2, w = m.x1 - m.x0 + 5, h = m.y1 - m.y0 + 5;
    const on = new Uint8Array(w * h);
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) on[y * w + x] = m.on[(y + oy) * this.w + x + ox]!;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : on[y * w + x]!);
    const put = (x: number, y: number, id: number) => { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.px[Y * this.w + X] = id; };

    if (line !== 'none') {
      const id = Paint.id(line === 'ink' ? INK : colors[0]!);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) put(x, y, id);
    }
    // Height above the page, from distance to the edge, then blurred so shading bands are clean clusters.
    let hgt = new Float32Array(w * h);
    if (round) {
      const dist = distance(on, w, h);
      for (let i = 0; i < hgt.length; i++) if (on[i]) { const t = Math.min(1, dist[i]! / Math.max(0.01, round)); hgt[i] = round * Math.sqrt(1 - (1 - t) ** 2); }
      hgt = blur(blur(hgt, w, h), w, h);
    }
    const lift = new Float32Array(w * h);
    for (const f of o.folds ?? []) {
      const fm = new Mask(this.w, this.h);
      f.shape(fm);
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (fm.on[(y + oy) * this.w + x + ox]) lift[y * w + x] = lift[y * w + x]! + f.by;
    }
    let y0 = h, y1 = 0;
    for (let i = 0; i < on.length; i++) if (on[i]) { const y = Math.floor(i / w); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const g = (a: number, b: number) => (a < 0 || b < 0 || a >= w || b >= h ? 0 : hgt[b * w + a]!);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!on[i]) continue;
      let lit = 0;
      if (round) { const nx = (g(x - 1, y) - g(x + 1, y)) / 2, ny = (g(x, y - 1) - g(x, y + 1)) / 2; lit = (nx * LX + ny * LY) / Math.sqrt(nx * nx + ny * ny + 1); }
      const v = base + lit * contrast * 1.6 - fall * ((y - y0) / Math.max(1, y1 - y0)) + lift[i]! + 0.5;
      put(x, y, Paint.id(colors[Math.max(line === 'none' ? 0 : 1, Math.min(colors.length - 1, Math.floor(v)))]!));
    }
    return this;
  }

  /** Copy another picture on top. */
  stamp(o: Paint, dx = 0, dy = 0, flip = false): this {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const c = o.px[y * o.w + (flip ? o.w - 1 - x : x)]!;
      const X = x + dx, Y = y + dy;
      if (c && X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.px[Y * this.w + X] = c;
    }
    return this;
  }
  /** Small hand-placed details, drawn as text. Space = skip. */
  text(x: number, y: number, key: Record<string, string>, rows: readonly string[]): this {
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== ' ' && c !== '.') this.dot(x + i, y + j, key[c]!); }));
    return this;
  }
  rgba(): Uint8ClampedArray {
    const out = new Uint8ClampedArray(this.w * this.h * 4);
    const table = Paint.colors.map(rgb);
    for (let i = 0; i < this.px.length; i++) {
      const c = this.px[i]!;
      if (c) { const [r, g, b] = table[c - 1]!; out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = 255; }
    }
    return out;
  }
}

function distance(on: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  const D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = on[i] ? 999 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (d[i]) d[i] = Math.min(d[i]!, at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + D, at(x + 1, y - 1) + D);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (d[i]) d[i] = Math.min(d[i]!, at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + D, at(x - 1, y + 1) + D);
  }
  return d;
}
function blur(a: Float32Array, w: number, h: number): Float32Array<ArrayBuffer> {
  const o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const X = x + i, Y = y + j;
      if (X >= 0 && Y >= 0 && X < w && Y < h) s += a[Y * w + X]! * (i && j ? 1 : i || j ? 2 : 4);
    }
    o[y * w + x] = s / 16;
  }
  return o;
}
