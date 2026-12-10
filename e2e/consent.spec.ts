import { expect, test } from './fixtures';

test.use({ freshVisitor: true });

test.describe('analytics consent (GA4)', () => {
  test('nothing loads before a choice, nor after declining', async ({ page, googleRequests }) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Cookie analitik' });
    await expect(banner).toBeVisible();
    expect(googleRequests).toEqual([]);

    await banner.locator('[data-consent=denied]').click();
    await expect(banner).toBeHidden();
    await page.reload();
    await expect(banner).toBeHidden();
    expect(googleRequests).toEqual([]);
  });

  test('accepting loads GA4; "Cookie settings" reopens the banner', async ({
    page,
    googleRequests,
  }) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Cookie analitik' });
    await banner.locator('[data-consent=granted]').click();
    await expect.poll(() => googleRequests.some((url) => url.includes('G-E2ETEST'))).toBe(true);

    await page.locator('[data-consent-open]').click();
    await expect(banner).toBeVisible();
    await expect(banner.locator('[data-consent]').first()).toBeFocused();
  });

  test('both choices are equally prominent', async ({ page }) => {
    await page.goto('/');
    const style = (choice: string) =>
      page.locator(`[data-consent=${choice}]`).evaluate((el) => {
        const s = getComputedStyle(el);
        return [
          s.backgroundColor,
          s.color,
          s.fontSize,
          s.fontWeight,
          el.getBoundingClientRect().height,
        ];
      });
    expect(await style('granted')).toEqual(await style('denied'));
  });
});
