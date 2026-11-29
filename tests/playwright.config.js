import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.LIVE_APP_URL || 'http://127.0.0.1:8080';
const url = new URL(baseURL);
if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash) {
  throw new Error('LIVE_APP_URL musi wskazywać domenę aplikacji bez /api ani /health.');
}

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  outputDir: 'test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
  ],
  use: {
    baseURL,
    proxy: process.env.TEST_PROXY ? { server: process.env.TEST_PROXY } : undefined,
    headless: true,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: 'api.test.js' },
    {
      name: 'chromium',
      testMatch: 'e2e.spec.js',
      use: { ...devices['Desktop Chrome'], locale: 'pl-PL', timezoneId: 'Europe/Warsaw' },
    },
  ],
});
