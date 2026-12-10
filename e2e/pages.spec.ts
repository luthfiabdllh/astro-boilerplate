import { expect, test } from './fixtures';

test.describe('pages', () => {
  test('Indonesian home page (default locale, no prefix)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'id-ID');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('section#fitur')).toBeVisible();
    await expect(page.locator('section#kontak')).toBeAttached();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/$/);
    const hreflang = page.locator('link[rel=alternate][hreflang]');
    await expect(hreflang).toHaveCount(3);
    await expect(page.locator('link[hreflang=en-US]')).toHaveAttribute('href', /\/en$/);
    await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute('href', /\/$/);
  });

  test('English home page and the language picker', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Bahasa' })
      .getByRole('link', { name: 'English' })
      .click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
    await expect(page.locator('section#features')).toBeVisible();
  });

  test('legal pages exist in both languages', async ({ page }) => {
    for (const path of ['/legal/privacy', '/en/legal/privacy', '/legal/terms', '/en/legal/terms']) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
  });

  test('headings start at one h1 and never skip a level', async ({ page }) => {
    for (const path of ['/', '/en', '/pricing', '/en/pricing', '/legal/privacy']) {
      await page.goto(path);
      const levels = await page
        .locator('main :is(h1, h2, h3, h4, h5, h6)')
        .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
      expect(
        levels.filter((level) => level === 1),
        path,
      ).toHaveLength(1);
      expect(levels[0], path).toBe(1);
      levels.forEach((level, i) => {
        if (i > 0)
          expect(
            level - levels[i - 1]!,
            `${path}: h${levels[i - 1]} → h${level}`,
          ).toBeLessThanOrEqual(1);
      });
    }
  });

  test('unknown pages answer 404 without being indexed', async ({ page }) => {
    const res = await page.goto('/tidak-ada');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
  });

  test('mobile menu opens, closes with Escape and returns focus @mobile', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('#mobile-menu-button');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('navigation', { name: 'Mobile' })).toBeHidden();
    await expect(button).toBeFocused();
  });
});

test.describe('crawlers and operations', () => {
  test('robots.txt points to the sitemap, which lists both languages', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Allow: /');
    expect(robots).toMatch(/Sitemap: http:\/\/localhost:\d+\/sitemap-index\.xml/);

    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).toContain('<loc>http://localhost:4322/en</loc>');
    expect(sitemap).toContain('hreflang="en-US"');
    expect(sitemap).not.toContain('/health');
    expect(sitemap).not.toContain('404');
  });

  test('each page has one URL: a trailing slash redirects', async ({ request }) => {
    const res = await request.get('/en/pricing/', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers().location).toMatch(/\/en\/pricing$/);
  });

  test('/health reports the version, uncached', async ({ request }) => {
    const res = await request.get('/health');
    expect(res.headers()['cache-control']).toBe('no-store');
    expect(await res.json()).toEqual({ status: 'ok', version: 'e2e' });
  });
});
