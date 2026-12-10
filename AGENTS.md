# Project conventions

Astro 7 **landing page template**. Pages are prerendered to static HTML; only the lead form (an Astro Action) and `/health` run on the server (`@astrojs/node`, standalone). These conventions are final unless the user approves a change.

## Definition of done

```bash
npm run lint && npm run format:check && npm run check && npm test && npm run build
```

- Also run `npm run test:e2e` when touching pages, layouts, sections, the form, the consent banner, routing or `astro.config.ts` (first time: `npx playwright install chromium`).
- Also run `npm run build && npm run lighthouse` when adding scripts, fonts, images or islands (thresholds in `lighthouserc.json`).
- Also run `docker build .` when touching the `Dockerfile` or moving dependencies.

## Runtime

- Node 24 (`.nvmrc`). Astro 7 needs Node ≥ 22.23.4.
- **Env:** every variable is declared in `astro.config.ts` → `env.schema` and read through `astro:env/client` / `astro:env/server` — never `import.meta.env` or `process.env` in `src/`. Add new variables to the schema **and** `.env.example`. Client (`context: 'client'`, public) values are inlined at build time. **Server variables use `access: 'secret'`** — the only kind read at runtime; a server `public` value would be frozen into the build and ignore the container's environment.
- `SITE_URL` is also read in `astro.config.ts` (for `site`), via Vite's `loadEnv`.

## Structure

- `src/i18n/config.ts` is the single source of the languages (also read by `astro.config.ts`). Interface strings live in `src/i18n/ui.ts`; page copy lives in content collections.
- Links between pages go through `localizedPath()`; never hard-code `/en/...`.
- **URLs have no trailing slash** (`trailingSlash: 'never'`): `/pricing`, `/en`. Canonical, hreflang and the sitemap use that form; `/pricing/` redirects. Never write links ending in `/` (except the root).
- `src/components/ui/` holds shadcn primitives: keep them as generated (excluded from lint/format); add new ones with `npx shadcn@latest add <name>`.
- **Astro components first.** Use React (`client:*` islands) only for interactive parts (the lead form, dialogs). Sections ship zero JavaScript.

## Content (page builder)

- All copy lives in `src/content/` and is validated by `src/content.config.ts` (the build fails on bad data):
  - `site/<locale>.yaml` — brand (`name`, square `logo` mark, `ogImage` 1200×630 PNG), nav, footer, contact, social.
  - `pages/<locale>/<slug>.yaml` — a page made of `sections` → `/<slug>` (`home.yaml` → `/`), `/<locale>/<slug>` for other locales. **Use the same file name in every locale** — that is how hreflang and the language picker pair pages.
  - `legal/<locale>/<slug>.md` → `/legal/<slug>`.
- Every route comes from `src/pages/[...path].astro`; do not add per-page `.astro` files for content pages.
- Links in content are written without a locale (`/pricing`, `/#features`, `#contact`); `localizeHref()` adds the prefix.
- **Add a section type:** schema in `sectionSchema()` (`src/content.config.ts`) → component in `src/components/sections/` (props `section`, `index`, `level`, `locale`) → a `case` in `SectionRenderer.astro`.
- Headings: one `<h1>` per page — the hero's, or the first section's (`level={1}` via `SectionHeading`); every other section uses `<h2>` with `aria-labelledby`. The hero belongs first on a page.
- Icons: Lucide names in kebab-case (`icon: shield-check`), validated at build, rendered as static SVG by `Icon.astro` (no JS). Brand/social logos are not in Lucide.
- Images: put them in `src/assets/` and reference them relative to the YAML file; `<Image />` optimizes them. Astro 7 does not rasterize SVGs (`image.dangerouslyProcessSVG` off): the OG image is a PNG (`og.svg` is its editable source).
- Theme: colors/radius in `src/styles/theme.css` (light + `prefers-color-scheme: dark`); keep text/background pairs at WCAG AA.
- SEO is automatic: title template, canonical, hreflang + `x-default`, Open Graph/Twitter, JSON-LD (Organization + WebSite on the home page, FAQPage from FAQ sections), sitemap, robots. `SITE_INDEXABLE=false` → `Disallow: /` + `noindex`.

## Lead form

- The only server code besides `/health`: the `contact.submit` Astro Action (`src/actions/index.ts`), called by the `ContactForm.tsx` island (`client:visible`). Pages stay static.
- Pipeline: Zod input (`src/lib/leads/schema.ts`) → honeypot (`website`: fake success, nothing sent) → per-IP rate limit (`LEAD_RATE_LIMIT` per 10 min, in memory) → Turnstile when `TURNSTILE_SECRET` is set → `deliverLead()` to every destination in `LEAD_DESTINATIONS` (success if at least one succeeds; failures are logged without the lead's content).
- Destinations (`src/lib/leads/destinations/`): `log` (dev only — prints personal data), `email` (SMTP, Reply-To = visitor, STARTTLS required except to localhost), `webhook` (`json`: `X-Signature: sha256=HMAC(secret, "<X-Signature-Timestamp>.<body>")`; or `slack`), `nest` (`POST {NEST_API_URL}/leads` + `X-Api-Key`, forwards the visitor IP; the payload must match nest-boilerplate's `createLeadBodySchema` — change both together; wiring in nest-boilerplate `docs/orkestrasi.md`). Add one: implement `LeadDestination`, register it in `src/lib/leads/config.ts`.
- The submit button is disabled until the island hydrates — a click before that would submit natively (GET, fields in the URL).
- Field errors are mapped to localized text in the island (`form.invalid.<field>` in `src/i18n/ui.ts`); the schema's own messages are not shown.

## Analytics

- `ANALYTICS_PROVIDER` (build time): `none` | `plausible` | `umami` (cookie-free, loaded directly) | `ga4` (loaded **only after consent**: `ConsentBanner.astro`, Accept/Decline equally prominent, choice in `localStorage`, "Cookie settings" in the footer). Nothing loads in `astro dev`.
- Conversions: the form dispatches `lead:submitted` → `generate_lead` (GA4), `Lead` (Plausible), `lead_submitted` (Umami) in `Analytics.astro`.

## Testing

- **Vitest** (`src/**/*.test.ts`, globals on, config via Astro's `getViteConfig`): pure logic — lead schema, rate limit, delivery, destinations (fake `fetch` / SMTP transport), `buildDestinations()`, i18n, content parity across locales. Keep server code testable by passing values in (`buildDestinations(env)`) — in Vitest, `astro:env` does not see `process.env` and `getCollection()` is empty.
- **Playwright** (`e2e/`, smoke only, < 1 min): runs against the production build (`playwright.config.ts` builds with GA4 and a fake id, `LEAD_DESTINATIONS=log`). The `e2e/fixtures.ts` `page` declines analytics up front and intercepts every Google request; `test.use({ freshVisitor: true })` shows the banner. Tests tagged `@mobile` run only in the `mobile` project.
- **Lighthouse CI** on the default build (no analytics): home id/en and pricing.

## E2E selectors (contract)

Used by `e2e/` (and any external regression suite): do not rename without flagging it.

| Area    | Selectors                                                                                                                                                                                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form    | fields by label (`Nama`/`Name`, `Email kerja`/`Work email`, `Pesan`/`Message`, the consent checkbox), the form by its section heading, button `Kirim pesan`/`Send message`, `[data-testid=contact-success]`, `[data-testid=contact-error]`, honeypot `input[name=website]` |
| Layout  | `#mobile-menu-button`, navigation `Mobile`, language navigation `Bahasa`/`Language` with links named `Bahasa Indonesia` / `English`, section ids from content (`#kontak`, `#contact`, `#fitur`, `#features`)                                                               |
| Consent | region `Cookie analitik` / `Analytics cookies`, `[data-consent=granted]`, `[data-consent=denied]`, `[data-consent-open]`, storage key `analytics-consent`                                                                                                                  |
| Ops     | `/health` → `{ status, version }`                                                                                                                                                                                                                                          |

## Docker & dependencies

- One image per site/environment: client env values are build args (`Dockerfile`, `release.yml` repository variables); server values come from the container environment.
- The runtime image installs `dependencies` only. Anything the server imports at runtime (Action code, `/health`, adapters) belongs in `dependencies`; build-only packages (React, Tailwind, Lucide, shadcn/Radix, `@astrojs/react`, `@astrojs/sitemap`) stay in `devDependencies`. After moving one, run `docker build .` and submit the form against the container.
- `@playwright/test` is pinned exactly, same version as next-boilerplate and Playwright-Boilerplate.

## Astro 7 notes

- The Rust compiler rejects invalid HTML (unclosed tags, `<div>` inside `<p>`).
- `compressHTML` defaults to `'jsx'`: whitespace between inline elements is removed — add an explicit `{' '}` where a space matters.
- Markdown uses Sätteri: no remark/rehype plugins unless `@astrojs/markdown-remark` is added.
- `src/fetch.ts` is reserved by Astro.

## Tooling

- ESLint 10 (flat): `eslint-plugin-astro` + `jsx-a11y` rules via `eslint-plugin-jsx-a11y-x` (the ESLint-10-compatible fork), `typescript-eslint`. The other templates use ESLint 9 (blocked by `eslint-config-next` / `eslint-plugin-jsx-a11y`); this one does not need that constraint.
- Prettier with `prettier-plugin-astro` and `prettier-plugin-tailwindcss` (class order).
- Conventional Commits, enforced by commitlint (husky `commit-msg`).
