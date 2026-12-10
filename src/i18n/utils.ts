import { defaultLocale, locales, type Locale } from './config';
import { ui, type UiKey } from './ui';

export function isLocale(value: string | undefined): value is Locale {
  return (locales as readonly string[]).includes(value ?? '');
}

/** The locale of a URL: its first path segment, or the default locale. */
export function getLocaleFromUrl(url: URL): Locale {
  const [, segment] = url.pathname.split('/');
  return isLocale(segment) ? segment : defaultLocale;
}

/** `t('nav.menu')` in the given locale, falling back to the default locale. */
export function useTranslations(locale: Locale) {
  return (key: UiKey): string => ui[locale][key] ?? ui[defaultLocale][key];
}

/** `/about` → `/about` (default locale) or `/en/about`. */
export function localizedPath(path: string, locale: Locale): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return `/${locale}${clean === '/' ? '' : clean}`;
}

/** The same page in every locale (for `hreflang` and the language picker). */
export function alternatePaths(url: URL): Record<Locale, string> {
  const locale = getLocaleFromUrl(url);
  const base =
    locale === defaultLocale ? url.pathname : url.pathname.replace(`/${locale}`, '') || '/';
  return Object.fromEntries(locales.map((l) => [l, localizedPath(base, l)])) as Record<
    Locale,
    string
  >;
}
