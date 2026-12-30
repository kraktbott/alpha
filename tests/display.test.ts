import { expect, test } from 'vitest';
import { measure } from '../src/game/display';

test('art pixels always land on whole screen pixels', () => {
  for (const dpr of [1, 1.5, 2, 2.625, 3, 3.5]) {
    (globalThis as { window?: unknown }).window = { devicePixelRatio: dpr };
    const d = measure({ getBoundingClientRect: () => ({ width: 390, height: 844 }) } as unknown as HTMLElement);
    expect(Number.isInteger(+(d.px * dpr).toFixed(6))).toBe(true);
    expect(d.w * d.px).toBeGreaterThanOrEqual(390);
  }
});
