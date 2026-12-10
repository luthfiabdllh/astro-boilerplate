import { leadInputSchema, toLead } from '../schema';

const valid = {
  name: ' Ani ',
  email: 'ani@example.test',
  message: 'Kami ingin demo untuk tim produk.',
  consent: true,
  locale: 'id',
};

describe('leadInputSchema', () => {
  it('accepts a complete submission and trims text', () => {
    const parsed = leadInputSchema.parse({ ...valid, source: '/harga', utm_source: 'ads' });
    expect(parsed.name).toBe('Ani');
  });

  it.each([
    ['a short name', { name: 'A' }, 'name'],
    ['an invalid email', { email: 'nope' }, 'email'],
    ['a short message', { message: 'halo' }, 'message'],
    ['no consent', { consent: false }, 'consent'],
    ['an unknown locale', { locale: 'fr' }, 'locale'],
    ['an absolute source URL', { source: 'https://evil.test/' }, 'source'],
  ])('rejects %s', (_label, change, field) => {
    const result = leadInputSchema.safeParse({ ...valid, ...change });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toContain(field);
  });
});

describe('toLead', () => {
  it('groups UTM parameters, drops empty ones and the form-only fields', () => {
    const input = leadInputSchema.parse({
      ...valid,
      company: '',
      utm_source: 'ads',
      utm_medium: '',
      website: '',
      'cf-turnstile-response': 'token',
    });
    const lead = toLead(input, {
      ip: '203.0.113.7',
      userAgent: 'x'.repeat(400),
      now: new Date('2026-12-10T08:00:00Z'),
    });
    expect(lead).toEqual({
      name: 'Ani',
      email: 'ani@example.test',
      message: valid.message,
      locale: 'id',
      utm: { source: 'ads' },
      submittedAt: '2026-12-10T08:00:00.000Z',
      ip: '203.0.113.7',
      userAgent: 'x'.repeat(300),
    });
  });
});
