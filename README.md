# Astro Boilerplate — template landing page

Template landing page dengan **Astro 7**: halaman di-render statis (cepat dan murah), form lead berjalan di server lewat Astro Actions, konten dikelola di repo (Content Collections), multi-bahasa (id/en), SEO, dan analytics opsional dengan consent.

> Status: fase **A1–A4** selesai (fondasi, konten & section, SEO, i18n, form lead, analytics + consent, tujuan `nest` → modul leads nest-boilerplate). Test, Docker, dan CI menyusul (A5). Lihat `AGENTS.md` untuk konvensi.

## Mulai

```bash
nvm use            # Node 24
npm install
cp .env.example .env
npm run dev        # http://localhost:4321
```

## Perintah

| Command                                    | Deskripsi                                                    |
| ------------------------------------------ | ------------------------------------------------------------ |
| `npm run dev`                              | Server development                                           |
| `npm run build`                            | Build: HTML statis di `dist/client`, server di `dist/server` |
| `npm run start`                            | Menjalankan hasil build (`node dist/server/entry.mjs`)       |
| `npm run check`                            | `astro check` (typecheck `.astro` + TypeScript)              |
| `npm run lint` / `format` / `format:check` | ESLint & Prettier                                            |

## Stack

Astro 7 (static + `@astrojs/node`), Tailwind CSS 4, React 19 (hanya untuk island interaktif) + shadcn/ui, Zod, `astro:env`, `@astrojs/sitemap`, Partytown.

## Lisensi

MIT — lihat `LICENSE`.
