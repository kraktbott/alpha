import { expect, test } from '@playwright/test';

test('opens to a playable title with no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('./');
  await expect(page.locator('body')).toHaveAttribute('data-ready', '1', { timeout: 15_000 });
  await expect(page).toHaveTitle(/Crookwick/);
  const want = process.env.EXPECT_BUILD;
  if (want) await expect(page.locator('body')).toHaveAttribute('data-build', want.slice(0, 7));
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});
