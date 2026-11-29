import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'stabilization.spec.js', workers: 1, retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'stabilization-report', open: 'never' }]],
  outputDir: 'stabilization-results',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:5182', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
