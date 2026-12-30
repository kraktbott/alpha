/**
 * One art pixel is about 2.5 CSS pixels, snapped so it is a whole number of real screen pixels.
 * The canvas is drawn at art resolution and scaled up by the browser, so nothing can break the grid.
 */
export interface Display { px: number; w: number; h: number }

export function measure(el: HTMLElement): Display {
  const dpr = window.devicePixelRatio || 1;
  const px = Math.max(1, Math.round(2.5 * dpr)) / dpr;
  const r = el.getBoundingClientRect();
  return { px, w: Math.ceil(r.width / px), h: Math.ceil(r.height / px) };
}
