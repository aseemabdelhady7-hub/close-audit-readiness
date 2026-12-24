import { defineConfig, devices } from '@playwright/test';

/** Served under a sub-path, as on GitHub Pages. Run "npm run build" first: the tests use the build. */
const PORT = process.env.PORT ?? '4173';
export const SITE = `http://127.0.0.1:${PORT}/close-audit-readiness/`;

const laptop = { viewport: { width: 1280, height: 720 } };
/** Installed browsers to test besides the bundled engines, e.g. BROWSER_CHANNELS=chrome,msedge */
const channels = (process.env.BROWSER_CHANNELS ?? '').split(',').filter(Boolean);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  timeout: 30_000,
  reporter: [['list']],
  use: { baseURL: SITE, locale: 'ar-SA', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...laptop } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...laptop } },
    ...channels.map((channel) => ({
      name: channel,
      use: { ...devices['Desktop Chrome'], ...laptop, channel },
    })),
  ],
  webServer: {
    command: `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort --base /close-audit-readiness/`,
    url: SITE,
    // Lets several local runs share one "vite preview"; CI always starts its own.
    reuseExistingServer: !process.env.CI,
  },
});
