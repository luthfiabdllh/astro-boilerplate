import type { Lead } from '../schema';

export const lead: Lead = {
  name: 'Ani <Lestari>',
  email: 'ani@example.test',
  company: 'Acme',
  message: 'Kami ingin demo untuk tim produk.',
  locale: 'id',
  source: '/harga',
  utm: { source: 'newsletter', campaign: 'launch' },
  submittedAt: '2026-12-10T08:00:00.000Z',
  ip: '203.0.113.7',
  userAgent: 'Mozilla/5.0 (test)',
};

/** A `fetch` that records calls and answers with `status`. */
export function fakeFetch(status = 200, json: unknown = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = (async (url: string | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(json), { status });
  }) as typeof fetch;
  return Object.assign(fn, { calls });
}
