/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// getViteConfig loads astro.config.ts, so tests can import `astro:content`
// and `astro:env` like the app does.
export default getViteConfig({
  test: {
    include: ['src/**/*.test.ts'],
    globals: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/lib/**', 'src/i18n/**', 'src/actions/**'],
      reporter: ['text-summary', 'html'],
    },
  },
});
