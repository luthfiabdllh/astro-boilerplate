import { emailDestination, leadEmail } from '../destinations/email';
import { nestDestination } from '../destinations/nest';
import { signWebhook, slackMessage, webhookDestination } from '../destinations/webhook';
import { fakeFetch, lead } from './fixtures';

describe('webhook destination', () => {
  it('posts signed JSON (HMAC over "<timestamp>.<body>")', async () => {
    const fetch = fakeFetch();
    await webhookDestination({
      url: 'https://hooks.example.test/leads',
      format: 'json',
      secret: 's3cret',
      siteName: 'Nimbus',
      fetch,
      now: () => 1_765_353_600_000,
    }).deliver(lead);

    const { url, init } = fetch.calls[0]!;
    const headers = init.headers as Record<string, string>;
    expect(url).toBe('https://hooks.example.test/leads');
    expect(JSON.parse(init.body as string)).toEqual({ event: 'lead.created', lead });
    expect(headers['X-Signature-Timestamp']).toBe('1765353600');
    expect(headers['X-Signature']).toBe(signWebhook('s3cret', 1765353600, init.body as string));
    expect(headers['X-Signature']).toMatch(/^sha256=[0-9a-f]{64}$/);
  });

  it('does not sign without a secret, and sends Slack messages unsigned', async () => {
    const fetch = fakeFetch();
    await webhookDestination({ url: 'u', format: 'json', siteName: 'Nimbus', fetch }).deliver(lead);
    await webhookDestination({
      url: 'u',
      format: 'slack',
      secret: 's',
      siteName: 'Nimbus',
      fetch,
    }).deliver(lead);
    for (const { init } of fetch.calls) expect(init.headers).not.toHaveProperty('X-Signature');
    expect(JSON.parse(fetch.calls[1]!.init.body as string)).toEqual(slackMessage(lead, 'Nimbus'));
  });

  it('fails on a non-2xx answer', async () => {
    const destination = webhookDestination({
      url: 'u',
      format: 'json',
      siteName: 'Nimbus',
      fetch: fakeFetch(500),
    });
    await expect(destination.deliver(lead)).rejects.toThrow('webhook answered 500');
  });
});

describe('nest destination', () => {
  it('posts to {NEST_API_URL}/leads with the API key and the visitor IP and browser', async () => {
    const fetch = fakeFetch(201);
    await nestDestination({ apiUrl: 'http://api.test/v1/', apiKey: 'key', fetch }).deliver(lead);
    const { url, init } = fetch.calls[0]!;
    expect(url).toBe('http://api.test/v1/leads');
    expect(init.headers).toMatchObject({
      'X-Api-Key': 'key',
      'X-Forwarded-For': lead.ip,
      'User-Agent': lead.userAgent,
    });
    // Exactly nest-boilerplate's createLeadBodySchema
    expect(Object.keys(JSON.parse(init.body as string)).sort()).toEqual([
      'company',
      'email',
      'locale',
      'message',
      'name',
      'source',
      'utm',
    ]);
  });

  it('fails when the API refuses the lead', async () => {
    const destination = nestDestination({ apiUrl: 'u', apiKey: 'k', fetch: fakeFetch(401) });
    await expect(destination.deliver(lead)).rejects.toThrow('nest-boilerplate answered 401');
  });
});

describe('email destination', () => {
  it('sends to the team with Reply-To the visitor', async () => {
    const sendMail = vi.fn().mockResolvedValue({});
    await emailDestination(
      {
        smtpUrl: 'smtp://localhost:1025',
        from: 'Nimbus <no-reply@x>',
        to: 'sales@x',
        siteName: 'Nimbus',
      },
      { sendMail },
    ).deliver(lead);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'sales@x',
        replyTo: { name: lead.name, address: lead.email },
        subject: `[Nimbus] New enquiry from ${lead.name}`,
      }),
    );
  });

  it('escapes visitor input in the HTML body', () => {
    const { html, text } = leadEmail({ ...lead, message: '<script>x</script>' }, 'Nimbus');
    expect(html).toContain('Ani &lt;Lestari&gt;');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(text).toContain('utm_campaign: launch');
  });
});
