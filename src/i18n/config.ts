/**
 * Languages of the site — the single source of truth, also read by
 * astro.config.ts. One language only: keep a single entry in `locales`.
 */
export const locales = ['id', 'en'] as const;
export type Locale = (typeof locales)[number];

/** Served without a URL prefix (`/`); the others live under `/<locale>/`. */
export const defaultLocale: Locale = 'id';

/** BCP 47 tags for `<html lang>`, `hreflang` and `og:locale`. */
export const localeTags: Record<Locale, string> = { id: 'id-ID', en: 'en-US' };

/** Names shown in the language picker (in their own language). */
export const localeNames: Record<Locale, string> = { id: 'Bahasa Indonesia', en: 'English' };
