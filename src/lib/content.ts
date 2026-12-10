import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { defaultLocale, locales, type Locale } from '@/i18n/config';
import { isLocale, localizedPath } from '@/i18n/utils';

export type SiteData = CollectionEntry<'site'>['data'];
export type PageEntry = CollectionEntry<'pages'>;
export type Section = PageEntry['data']['sections'][number];
export type LegalEntry = CollectionEntry<'legal'>;

/** Site data (brand, navigation, footer) of a locale — `src/content/site/<locale>.yaml`. */
export async function getSite(locale: Locale): Promise<SiteData> {
  const entry = (await getEntry('site', locale)) ?? (await getEntry('site', defaultLocale));
  if (!entry) throw new Error(`Missing src/content/site/${defaultLocale}.yaml`);
  return entry.data;
}

/** `id/pricing` → `{ locale: 'id', slug: 'pricing' }`; `home` is the root page. */
export function splitEntryId(id: string): { locale: Locale; slug: string } {
  const [locale, ...rest] = id.split('/');
  if (!isLocale(locale)) {
    throw new Error(`"${id}": content must live in a locale folder (${locales.join(', ')})`);
  }
  const slug = rest.join('/');
  return { locale, slug: slug === 'home' ? '' : slug };
}

/** URL path of a page or legal entry. */
export function entryPath(collection: 'pages' | 'legal', id: string): string {
  const { locale, slug } = splitEntryId(id);
  const path = collection === 'legal' ? `/legal/${slug}` : `/${slug}`;
  return localizedPath(path, locale);
}

/** The same entry in other locales (same file name) — for hreflang and the language picker. */
export async function alternatesOf(
  collection: 'pages' | 'legal',
  id: string,
): Promise<Partial<Record<Locale, string>>> {
  const { slug } = splitEntryId(id);
  const entries = await getCollection(collection);
  const alternates: Partial<Record<Locale, string>> = {};
  for (const entry of entries) {
    const other = splitEntryId(entry.id);
    if (other.slug === slug) alternates[other.locale] = entryPath(collection, entry.id);
  }
  return alternates;
}

/**
 * Links in content are written without a locale (`/pricing`, `/#features`,
 * `#contact`): internal paths get the page's locale prefix, the rest is kept.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (href.startsWith('/') && !href.startsWith('//')) return localizedPath(href, locale);
  return href;
}
