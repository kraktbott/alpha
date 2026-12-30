import { defineConfig } from '@playwright/test';

// WebKit is the closest thing to iPhone Safari we can automate. It is only installed on CI.
const webkit = !!process.env.CI;
const phone = (width: number, height: number, scale: number) => ({
  viewport: { width, height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true,
});

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  reporter: [['list']],
  use: { baseURL: process.env.PLAY_URL ?? 'http://localhost:4173/' },
  projects: [
    { name: 'phone', use: { browserName: 'chromium', ...phone(390, 844, 3) } },
    { name: 'small', use: { browserName: 'chromium', ...phone(360, 640, 2) } },
    ...(webkit ? [{ name: 'safari', use: { browserName: 'webkit' as const, ...phone(390, 844, 3) } }] : []),
  ],
  webServer: process.env.PLAY_URL ? undefined : { command: 'npm run preview', url: 'http://localhost:4173/', reuseExistingServer: true },
});
