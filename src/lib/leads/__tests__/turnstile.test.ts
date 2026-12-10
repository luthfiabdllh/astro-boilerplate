import { verifyTurnstile } from '../turnstile';
import { fakeFetch } from './fixtures';

describe('verifyTurnstile', () => {
  it('accepts a token Cloudflare confirms, sending secret, token and IP', async () => {
    const fetch = fakeFetch(200, { success: true });
    expect(await verifyTurnstile('secret', 'token', '203.0.113.7', fetch)).toBe(true);
    const body = fetch.calls[0]!.init.body as URLSearchParams;
    expect(Object.fromEntries(body)).toEqual({
      secret: 'secret',
      response: 'token',
      remoteip: '203.0.113.7',
    });
  });

  it('rejects a missing token, a refused token and network errors', async () => {
    expect(await verifyTurnstile('secret', undefined, undefined, fakeFetch())).toBe(false);
    expect(await verifyTurnstile('s', 't', undefined, fakeFetch(200, { success: false }))).toBe(
      false,
    );
    const broken = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await verifyTurnstile('s', 't', undefined, broken)).toBe(false);
  });
});
