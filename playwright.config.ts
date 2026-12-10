import { defineConfig, devices } from '@playwright/test';

const PORT = 4322;
const baseURL = `http://localhost:${PORT}`;

/**
 * Smoke tests against the production build (`astro build` + the Node server).
 * Built with GA4 (fake id) so the consent flow is covered; Google is never
 * contacted — tests intercept its requests.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: `${baseURL}/health`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      PORT: String(PORT),
      SITE_URL: baseURL,
      SITE_INDEXABLE: 'true',
      ANALYTICS_PROVIDER: 'ga4',
      GA4_MEASUREMENT_ID: 'G-E2ETEST',
      LEAD_DESTINATIONS: 'log',
      // Every test submits from 127.0.0.1; the limiter itself is unit-tested
      LEAD_RATE_LIMIT: '1000',
      APP_VERSION: 'e2e',
    },
  },
});
