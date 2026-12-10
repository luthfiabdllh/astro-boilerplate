import type { Locale } from './config';

/**
 * Interface strings (labels, buttons, messages). Page copy lives in the
 * content collections (`src/content/`), not here.
 */
export const ui = {
  id: {
    'a11y.skipToContent': 'Langsung ke konten',
    'nav.menu': 'Menu',
    'nav.close': 'Tutup menu',
    'nav.language': 'Bahasa',
    notFound: 'Halaman tidak ditemukan',
    notFoundBody: 'Halaman yang Anda cari tidak ada atau sudah dipindahkan.',
    notFoundBack: 'Kembali ke beranda',
  },
  en: {
    'a11y.skipToContent': 'Skip to content',
    'nav.menu': 'Menu',
    'nav.close': 'Close menu',
    'nav.language': 'Language',
    notFound: 'Page not found',
    notFoundBody: 'The page you are looking for does not exist or has moved.',
    notFoundBack: 'Back to home',
  },
} as const satisfies Record<Locale, Record<string, string>>;

export type UiKey = keyof (typeof ui)['id'];
