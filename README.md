# Astro Boilerplate — template landing page

Template landing page dengan **Astro 7**. Isinya:

- halaman di-render statis (cepat dan murah);
- form lead yang berjalan di server lewat Astro Actions;
- konten dikelola di repo (Content Collections, divalidasi saat build);
- dua bahasa (id/en);
- SEO otomatis dan analytics opsional dengan consent.

Ini anggota keempat keluarga template, bersama **nest-boilerplate** (API), **next-boilerplate** (aplikasi), dan **Playwright-Boilerplate** (regresi). Konvensi untuk developer dan agen ada di `AGENTS.md`.

## Isi

- [Stack](#stack)
- [Mulai cepat](#mulai-cepat)
- [Memulai proyek baru dari template ini](#memulai-proyek-baru-dari-template-ini)
- [Konten & section](#konten--section)
- [Bahasa](#bahasa)
- [Form lead](#form-lead)
- [Analytics & consent](#analytics--consent)
- [SEO](#seo)
- [Test & kualitas](#test--kualitas)
- [Deploy (Docker)](#deploy-docker)
- [CI & rilis](#ci--rilis)
- [Upgrade](#upgrade)
- [Perintah](#perintah)

## Stack

| Area      | Teknologi                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------ |
| Framework | Astro 7: `output: 'static'` + `@astrojs/node` (standalone) untuk Action form dan `/health`       |
| Konten    | Content Collections (YAML/Markdown) dengan schema Zod (`astro/zod`)                              |
| UI        | Komponen `.astro` (nol JS); React 19 + shadcn/ui hanya untuk island form; Tailwind CSS 4; Lucide |
| Env       | `astro:env` (schema di `astro.config.ts`)                                                        |
| Kualitas  | ESLint 10, Prettier, `astro check`, Vitest, Playwright, Lighthouse CI, husky + commitlint        |
| Deploy    | Docker (`node:24-alpine`, non-root, healthcheck) → GHCR lewat release-please                     |

## Mulai cepat

```bash
nvm use            # Node 24
npm install
cp .env.example .env
npm run dev        # http://localhost:4321
```

Secara default, lead yang dikirim lewat form hanya dicetak di terminal (`LEAD_DESTINATIONS=log`). Untuk mencoba pengiriman email:

```bash
docker compose up -d mailpit
# .env: LEAD_DESTINATIONS=log,email  SMTP_URL=smtp://localhost:1026  LEAD_EMAIL_TO=sales@example.test
# email terlihat di http://localhost:8026
```

## Memulai proyek baru dari template ini

1. **Use this template** di GitHub untuk membuat repo baru, lalu ganti `name` di `package.json` dan `release-please-config.json`.
2. **Brand:** `src/content/site/<locale>.yaml` (nama, deskripsi, navigasi, footer, kontak, sosial). Logo adalah mark persegi di `src/assets/brand/logo.svg`, dan favicon ada di `public/favicon.svg`.
3. **Gambar OG** (1200×630 PNG): `src/assets/brand/og.png`. Sumbernya yang bisa diedit adalah `og.svg`, karena Astro 7 tidak merasterisasi SVG.
4. **Warna & radius:** `src/styles/theme.css` (mode terang dan gelap mengikuti sistem). Jaga kontras teks minimal WCAG AA.
5. **Halaman:** ganti isi `src/content/pages/<locale>/*.yaml` dan halaman legal di `src/content/legal/` (wajib ditinjau sesuai bisnis Anda).
6. **Env produksi:**
   - `SITE_URL` (domain asli);
   - `LEAD_DESTINATIONS` beserta variabel tujuannya;
   - `ANALYTICS_*` bila dipakai;
   - `TURNSTILE_*` bila spam menjadi masalah.
7. **Satu bahasa saja?** Lihat [Bahasa](#bahasa).
8. **Tidak memakai nest-boilerplate?** Jangan masukkan `nest` di `LEAD_DESTINATIONS`.

Konten contoh adalah produk SaaS fiktif "Nimbus". Semua teks, logo pelanggan, dan testimoni di dalamnya rekaan dan harus diganti.

## Konten & section

Semua teks ada di `src/content/` dan divalidasi oleh `src/content.config.ts`. Build gagal dengan pesan yang menunjuk file dan field bila datanya salah.

| File                         | Menjadi                                                                  |
| ---------------------------- | ------------------------------------------------------------------------ |
| `site/<locale>.yaml`         | Brand, navigasi, footer, kontak, default SEO                             |
| `pages/<locale>/<slug>.yaml` | Halaman `/<slug>` (`home.yaml` → `/`); bahasa lain di `/<locale>/<slug>` |
| `legal/<locale>/<slug>.md`   | `/legal/<slug>`                                                          |

Sebuah halaman adalah daftar `sections`. Setiap item punya `type`, dan urutannya di YAML menentukan urutan tampil:

```yaml
title: Harga
description: Paket untuk tim dari semua ukuran.
sections:
  - type: pricing
    title: Harga yang sederhana
    plans: [...]
  - type: faq
    id: faq
    title: Pertanyaan umum
    items: [...]
```

Tipe yang tersedia: `hero`, `logos`, `features`, `stats`, `testimonials`, `caseStudies`, `pricing`, `comparison`, `faq`, `cta`, `contact`. Field lengkap tiap tipe ada di `sectionSchema()`.

- **Gunakan nama file yang sama di setiap bahasa.** Dari situ hreflang dan pemilih bahasa memasangkan halaman, dan sebuah test memastikan tidak ada halaman yang hanya ada di satu bahasa.
- **Tautan** ditulis tanpa prefix bahasa (`/pricing`, `#kontak`); prefix ditambahkan otomatis.
- **Ikon** memakai nama Lucide (`icon: shield-check`); nama yang salah membuat build gagal.
- **Gambar** ditaruh di `src/assets/` dan dirujuk relatif dari file YAML.
- **Section baru:** schema di `sectionSchema()` → komponen di `src/components/sections/` → `case` di `SectionRenderer.astro`. Detailnya ada di `AGENTS.md`.

## Bahasa

`src/i18n/config.ts` adalah satu-satunya sumber daftar bahasa. Bahasa default (`id`) disajikan tanpa prefix, sedangkan bahasa lain di bawah `/<locale>`. Teks antarmuka (label form, banner cookie) ada di `src/i18n/ui.ts`.

- **Menambah bahasa:**
  - tambahkan ke `locales`, `localeTags`, dan `localeNames`;
  - tambahkan teks di `ui.ts`;
  - salin `src/content/{site,pages,legal}/<locale>`.
- **Hanya satu bahasa:**
  - sisakan satu entri di `locales`;
  - hapus folder konten bahasa lainnya.
  - Pemilih bahasa dan hreflang akan hilang sendiri.

## Form lead

Section `contact` memasang form (island React) yang memanggil Astro Action `contact.submit`. Halaman tetap statis; hanya pengiriman form yang diproses di server.

Urutan pemeriksaan: validasi → honeypot (bot mendapat "sukses" palsu) → rate limit per IP (`LEAD_RATE_LIMIT` per 10 menit) → Cloudflare Turnstile (bila `TURNSTILE_SECRET` diisi) → dikirim ke setiap tujuan di `LEAD_DESTINATIONS` (dipisah koma). Form dianggap terkirim bila minimal satu tujuan berhasil.

| Tujuan    | Variabel                                                         | Catatan                                                                                                                                     |
| --------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `log`     | —                                                                | Mencetak lead ke log server. Untuk development saja (berisi data pribadi).                                                                  |
| `email`   | `SMTP_URL`, `LEAD_EMAIL_TO`, `LEAD_EMAIL_FROM`, `SMTP_STARTTLS`  | Tombol "Balas" langsung ke pengunjung. STARTTLS wajib kecuali ke localhost; `opportunistic` hanya untuk Mailpit.                            |
| `webhook` | `LEAD_WEBHOOK_URL`, `LEAD_WEBHOOK_FORMAT`, `LEAD_WEBHOOK_SECRET` | `json` ditandatangani: `X-Signature: sha256=HMAC(secret, "<X-Signature-Timestamp>.<body>")`. `slack` untuk Incoming Webhook.                |
| `nest`    | `NEST_API_URL` (termasuk `/v1`), `LEADS_API_KEY`                 | Menyimpan lead di nest-boilerplate (`POST /v1/leads`) untuk ditriase admin. Konfigurasi lintas repo: `nest-boilerplate/docs/orkestrasi.md`. |

Variabel server dibaca saat runtime, jadi satu image yang sama bisa dipakai dengan pengaturan tujuan yang berbeda. Rate limit disimpan di memori per instance; bila berjalan di banyak instance, tambahkan juga limit di proxy/WAF.

## Analytics & consent

`ANALYTICS_PROVIDER` (dibaca saat build):

| Nilai       | Perilaku                                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `none`      | Tidak ada skrip apa pun                                                                                                                         |
| `plausible` | Skrip dimuat langsung, tanpa cookie dan tanpa banner (`PLAUSIBLE_DOMAIN`, opsional `PLAUSIBLE_SCRIPT_URL` untuk self-host)                      |
| `umami`     | Sama seperti Plausible (`UMAMI_WEBSITE_ID`, `UMAMI_SCRIPT_URL`)                                                                                 |
| `ga4`       | Banner consent tampil dulu (tombol Terima dan Tolak setara); GA4 baru dimuat setelah Terima. "Pengaturan cookie" di footer membuka banner lagi. |

Form yang berhasil terkirim mencatat konversi: `generate_lead` (GA4), `Lead` (Plausible), `lead_submitted` (Umami). Tidak ada analytics yang dimuat saat `npm run dev`.

## SEO

Semuanya berjalan otomatis dari konten:

- title template dan meta description;
- canonical, hreflang + `x-default`;
- Open Graph/Twitter;
- JSON-LD (Organization + WebSite di beranda, FAQPage dari section FAQ);
- `sitemap-index.xml` dan `robots.txt`.

Setiap halaman punya satu URL tanpa garis miring di akhir (`/pricing`); `/pricing/` di-redirect 301 ke sana.

Untuk staging/preview, set `SITE_INDEXABLE=false`: `robots.txt` menjadi `Disallow: /` dan setiap halaman mendapat `noindex`.

## Test & kualitas

```bash
npm run lint && npm run format:check && npm run check && npm test && npm run build
npm run test:e2e      # Playwright (pertama kali: npx playwright install chromium)
npm run lighthouse    # setelah npm run build
```

- **Vitest** (`src/**/*.test.ts`) menguji:
  - validasi lead, rate limit, dan pengiriman ke tujuan (fetch/SMTP dipalsukan);
  - signature webhook dan konfigurasi tujuan;
  - utilitas i18n;
  - kelengkapan konten di setiap bahasa.
- **Playwright** (`e2e/`): smoke test terhadap hasil build produksi.
  - Halaman: beranda id/en, pemilih bahasa, urutan heading, halaman legal, 404, dan menu mobile.
  - Form: validasi, sukses, dan honeypot.
  - Consent GA4.
  - Endpoint: `robots.txt`/sitemap, redirect trailing slash, dan `/health`.
  - Selektor yang dipakai adalah kontrak (lihat `AGENTS.md`).
- **Lighthouse CI** (`lighthouserc.json`) mengukur beranda id, en, dan halaman harga. Ambangnya: performance ≥ 0,9; aksesibilitas, best practices, dan SEO ≥ 0,95.

## Deploy (Docker)

```bash
docker build -t site --build-arg SITE_URL=https://www.example.com .
docker run -p 4321:4321 --env-file .env.production site
```

- **Variabel publik di-bake saat build** (`SITE_URL`, `SITE_INDEXABLE`, `ANALYTICS_*`, `TURNSTILE_SITE_KEY`): satu image untuk satu situs/lingkungan.
- **Variabel server diberikan saat `docker run`** (`LEAD_*`, `SMTP_*`, `NEST_API_URL`, `LEADS_API_KEY`, `TURNSTILE_SECRET`).
- **Container berjalan sebagai user `node`** (non-root), dengan `HEALTHCHECK` ke `/health` → `{ "status": "ok", "version": "<APP_VERSION>" }`.
- **Coba image lengkap dengan Mailpit:** `docker compose --profile site up --build` → http://localhost:4321 (email di http://localhost:8026).
- **Di belakang proxy/CDN:** pastikan IP asli pengunjung yang sampai ke server agar rate limit form bekerja per pengunjung.

## CI & rilis

- **`ci.yml`** (push ke `main` dan setiap PR):
  - lint, format, `astro check`, Vitest + coverage, `npm audit` (high);
  - Playwright smoke;
  - Lighthouse;
  - build image Docker beserta uji `/health` dan user non-root.
- **`release.yml`:** release-please merawat PR rilis dari Conventional Commits. Saat PR itu di-merge, image dipublikasikan ke `ghcr.io/<owner>/<repo>:x.y.z`, `:x.y`, dan `:latest`. Isi _repository variables_ `SITE_URL` (wajib), serta `ANALYTICS_*`/`TURNSTILE_SITE_KEY` bila dipakai.
- **Dependabot:**
  - npm mingguan, dikelompokkan per grup (astro, react, lint, playwright, minor-patch);
  - GitHub Actions dan Docker bulanan.

## Upgrade

- **Astro dan `@astrojs/*`** naik bersama (grup dependabot `astro`). Sebelum merge, jalankan seluruh test termasuk e2e dan Lighthouse.
- **`@playwright/test`** dipasang exact dan harus sama dengan next-boilerplate dan Playwright-Boilerplate.
- **Node** mengikuti `.nvmrc`: `engines`, `@types/node`, dan `NODE_VERSION` di Dockerfile ikut diubah.
- **TypeScript** tertahan di 6.0.x sampai `typescript-eslint` mendukung 7.
- **Dependency hanya-build** (React, Tailwind, Lucide, shadcn) ada di `devDependencies` agar image tetap kecil. Paket yang di-import kode server (Action, `/health`) harus masuk `dependencies`.

## Perintah

| Command                                    | Deskripsi                                                    |
| ------------------------------------------ | ------------------------------------------------------------ |
| `npm run dev`                              | Server development                                           |
| `npm run build`                            | Build: HTML statis di `dist/client`, server di `dist/server` |
| `npm run start`                            | Menjalankan hasil build (`node dist/server/entry.mjs`)       |
| `npm run check`                            | `astro check` (tipe `.astro`/TypeScript + konten)            |
| `npm run lint` / `format` / `format:check` | ESLint & Prettier                                            |
| `npm test` / `test:watch` / `test:cov`     | Vitest                                                       |
| `npm run test:e2e`                         | Playwright smoke (membangun dan menjalankan server sendiri)  |
| `npm run lighthouse`                       | Lighthouse CI terhadap `dist/`                               |

## Lisensi

MIT — lihat `LICENSE`.
