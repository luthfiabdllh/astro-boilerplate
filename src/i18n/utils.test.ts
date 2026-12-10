import { defaultLocale, locales } from './config';
import { ui } from './ui';
import { alternatePaths, getLocaleFromUrl, localizedPath, useTranslations } from './utils';

const url = (path: string) => new URL(path, 'https://nimbus.example');

describe('i18n utils', () => {
  it('reads the locale from the first path segment', () => {
    expect(getLocaleFromUrl(url('/en/pricing'))).toBe('en');
    expect(getLocaleFromUrl(url('/harga'))).toBe(defaultLocale);
    expect(getLocaleFromUrl(url('/english'))).toBe(defaultLocale);
  });

  it('prefixes every locale except the default one', () => {
    expect(localizedPath('/', 'id')).toBe('/');
    expect(localizedPath('/', 'en')).toBe('/en');
    expect(localizedPath('pricing', 'en')).toBe('/en/pricing');
  });

  it('maps a page to the same page in every locale', () => {
    expect(alternatePaths(url('/en/pricing'))).toEqual({ id: '/pricing', en: '/en/pricing' });
    expect(alternatePaths(url('/en'))).toEqual({ id: '/', en: '/en' });
  });

  it('translates, falling back to the default locale', () => {
    const key = Object.keys(ui[defaultLocale])[0] as keyof (typeof ui)[typeof defaultLocale];
    expect(useTranslations('en')(key)).toBeTruthy();
  });

  it('has every UI string in every locale', () => {
    const keys = Object.keys(ui[defaultLocale]).sort();
    for (const locale of locales) expect(Object.keys(ui[locale]).sort()).toEqual(keys);
  });
});
