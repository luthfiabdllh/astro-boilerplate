import { readdirSync } from 'node:fs';
import { locales } from '@/i18n/config';
import { entryPath, localizeHref, splitEntryId } from './content';

describe('content helpers', () => {
  it('derives locale and URL from the entry id', () => {
    expect(splitEntryId('id/home')).toEqual({ locale: 'id', slug: '' });
    expect(splitEntryId('en/pricing')).toEqual({ locale: 'en', slug: 'pricing' });
    expect(() => splitEntryId('home')).toThrow(/locale folder/);
    expect(entryPath('pages', 'en/home')).toBe('/en');
    expect(entryPath('legal', 'id/privacy')).toBe('/legal/privacy');
  });

  it('localizes internal links only', () => {
    expect(localizeHref('/pricing', 'en')).toBe('/en/pricing');
    expect(localizeHref('#contact', 'en')).toBe('#contact');
    expect(localizeHref('https://example.com', 'en')).toBe('https://example.com');
    expect(localizeHref('//cdn.example.com', 'en')).toBe('//cdn.example.com');
  });
});

/**
 * The schemas validate each entry at build time (`astro build` / `astro check`);
 * these check what a schema can't see: every page exists in every language.
 */
describe('content files', () => {
  const dir = (path: string) => new URL(`../content/${path}`, import.meta.url);
  const files = (path: string) =>
    readdirSync(dir(path), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.(ya?ml|md)$/.test(file))
      .map((file) => file.replace(/\.\w+$/, ''))
      .sort();

  it.each(['pages', 'legal'])('has every %s entry in every locale', (collection) => {
    const reference = files(`${collection}/${locales[0]}`);
    expect(reference.length).toBeGreaterThan(0);
    for (const locale of locales)
      expect(files(`${collection}/${locale}`), locale).toEqual(reference);
  });

  it('has site data for every locale', () => {
    expect(files('site')).toEqual([...locales].sort());
  });
});
