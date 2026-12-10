import { test as base, expect } from '@playwright/test';

/**
 * Every page answers the GA4 consent banner with "Decline" up front (so it
 * never covers the form), and nothing reaches Google. consent.spec.ts uses
 * `freshVisitor` to see the banner.
 */
export const test = base.extend<{ freshVisitor: boolean; googleRequests: string[] }>({
  freshVisitor: [false, { option: true }],
  googleRequests: async ({ page }, use) => {
    const requests: string[] = [];
    await page.route(/google-analytics\.com|googletagmanager\.com/, (route) => {
      requests.push(route.request().url());
      return route.fulfill({ status: 204 });
    });
    await use(requests);
  },
  page: async ({ page, freshVisitor }, use) => {
    if (!freshVisitor) {
      await page.addInitScript(() => localStorage.setItem('analytics-consent', 'denied'));
    }
    await use(page);
  },
});

export { expect };
