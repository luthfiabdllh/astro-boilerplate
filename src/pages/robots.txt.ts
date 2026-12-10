import type { APIRoute } from 'astro';
import { SITE_INDEXABLE } from 'astro:env/client';

/** Staging / previews (`SITE_INDEXABLE=false`) are hidden from search engines. */
export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL('sitemap-index.xml', site).href;
  const body = SITE_INDEXABLE
    ? `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
