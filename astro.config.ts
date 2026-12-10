import node from '@astrojs/node';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, envField } from 'astro/config';
import { loadEnv } from 'vite';
import { defaultLocale, localeTags, locales } from './src/i18n/config';

// The config runs before `astro:env` exists: read SITE_URL from the environment / .env
const { SITE_URL = 'http://localhost:4321' } = loadEnv(
  process.env.NODE_ENV ?? 'production',
  process.cwd(),
  '',
);

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: SITE_URL,
  // Pages are prerendered to static HTML. Only actions (the lead form) and
  // routes with `export const prerender = false` (/health) run on the server.
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  // One URL per page, without a trailing slash (`/pricing`, `/en`): links,
  // canonical, hreflang and the sitemap all use it; `/pricing/` redirects.
  trailingSlash: 'never',

  i18n: {
    defaultLocale,
    locales: [...locales],
    routing: { prefixDefaultLocale: false },
  },

  integrations: [
    react(),
    sitemap({
      i18n: { defaultLocale, locales: localeTags },
    }),
  ],

  env: {
    schema: {
      // ── Public (inlined at build time) ───────────────────────────────────
      SITE_URL: envField.string({
        context: 'client',
        access: 'public',
        url: true,
        default: SITE_URL,
      }),
      /** false on staging/previews: robots.txt disallows everything + noindex. */
      SITE_INDEXABLE: envField.boolean({ context: 'client', access: 'public', default: true }),
      ANALYTICS_PROVIDER: envField.enum({
        context: 'client',
        access: 'public',
        values: ['none', 'ga4', 'plausible', 'umami'],
        default: 'none',
      }),
      GA4_MEASUREMENT_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      PLAUSIBLE_DOMAIN: envField.string({ context: 'client', access: 'public', optional: true }),
      PLAUSIBLE_SCRIPT_URL: envField.string({
        context: 'client',
        access: 'public',
        url: true,
        default: 'https://plausible.io/js/script.js',
      }),
      UMAMI_WEBSITE_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      UMAMI_SCRIPT_URL: envField.string({
        context: 'client',
        access: 'public',
        url: true,
        default: 'https://cloud.umami.is/script.js',
      }),
      TURNSTILE_SITE_KEY: envField.string({ context: 'client', access: 'public', optional: true }),

      // ── Server: `access: 'secret'` = read from the environment at runtime ──
      // (server "public" values would be frozen into the build — wrong for a
      // Docker image configured per environment)
      /** Comma-separated: log, email, webhook, nest. */
      LEAD_DESTINATIONS: envField.string({ context: 'server', access: 'secret', default: 'log' }),
      /** Lead form submissions per IP per 10 minutes. */
      LEAD_RATE_LIMIT: envField.number({
        context: 'server',
        access: 'secret',
        int: true,
        default: 5,
      }),
      SMTP_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** `opportunistic` only for a mail catcher without TLS (Mailpit). */
      SMTP_STARTTLS: envField.enum({
        context: 'server',
        access: 'secret',
        values: ['required', 'opportunistic'],
        optional: true,
      }),
      LEAD_EMAIL_FROM: envField.string({ context: 'server', access: 'secret', optional: true }),
      LEAD_EMAIL_TO: envField.string({ context: 'server', access: 'secret', optional: true }),
      LEAD_WEBHOOK_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
      LEAD_WEBHOOK_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** `json` (signed, for n8n/Make/Zapier/Apps Script) or `slack` (Incoming Webhook message). */
      LEAD_WEBHOOK_FORMAT: envField.enum({
        context: 'server',
        access: 'secret',
        values: ['json', 'slack'],
        default: 'json',
      }),
      NEST_API_URL: envField.string({
        context: 'server',
        access: 'secret',
        url: true,
        optional: true,
      }),
      LEADS_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      TURNSTILE_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      /** Set by the release build (Docker build arg); reported by /health. */
      APP_VERSION: envField.string({ context: 'server', access: 'secret', default: 'dev' }),
    },
  },

  vite: {
    plugins: [tailwindcss()],
  },
});
