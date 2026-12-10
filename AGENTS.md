# Project conventions

Astro 7 **landing page template**. Pages are prerendered to static HTML; only the lead form (an Astro Action) and `/health` run on the server (`@astrojs/node`, standalone). These conventions are final unless the user approves a change.

## Definition of done

```bash
npm run lint && npm run format:check && npm run check && npm run build
```

(Tests and Lighthouse are added in phase A5 and become part of this list.)

## Runtime

- Node 24 (`.nvmrc`). Astro 7 needs Node ≥ 22.23.4.
- **Env:** every variable is declared in `astro.config.ts` → `env.schema` and read through `astro:env/client` / `astro:env/server` — never `import.meta.env` or `process.env` in `src/`. Add new variables to the schema **and** `.env.example`. Public (`context: 'client'`) values are inlined at build time.
- `SITE_URL` is also read in `astro.config.ts` (for `site`), via Vite's `loadEnv`.

## Structure

- `src/i18n/config.ts` is the single source of the languages (also read by `astro.config.ts`). Interface strings live in `src/i18n/ui.ts`; page copy lives in content collections.
- Links between pages go through `localizedPath()`; never hard-code `/en/...`.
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

## Astro 7 notes

- The Rust compiler rejects invalid HTML (unclosed tags, `<div>` inside `<p>`).
- `compressHTML` defaults to `'jsx'`: whitespace between inline elements is removed — add an explicit `{' '}` where a space matters.
- Markdown uses Sätteri: no remark/rehype plugins unless `@astrojs/markdown-remark` is added.
- `src/fetch.ts` is reserved by Astro.

## Tooling

- ESLint 10 (flat): `eslint-plugin-astro` + `jsx-a11y` rules via `eslint-plugin-jsx-a11y-x` (the ESLint-10-compatible fork), `typescript-eslint`. The other templates use ESLint 9 (blocked by `eslint-config-next` / `eslint-plugin-jsx-a11y`); this one does not need that constraint.
- Prettier with `prettier-plugin-astro` and `prettier-plugin-tailwindcss` (class order).
- Conventional Commits, enforced by commitlint (husky `commit-msg`).
