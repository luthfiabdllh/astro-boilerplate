import { buildDestinations, type LeadEnv } from '../config';

const build = (env: Partial<LeadEnv>) =>
  buildDestinations({ LEAD_DESTINATIONS: 'log', LEAD_WEBHOOK_FORMAT: 'json', ...env }, 'Nimbus');

describe('buildDestinations', () => {
  it('builds every listed destination', () => {
    const list = build({
      LEAD_DESTINATIONS: 'log, email,webhook,nest',
      SMTP_URL: 'smtp://localhost:1025',
      LEAD_EMAIL_TO: 'sales@example.test',
      LEAD_WEBHOOK_URL: 'https://hooks.example.test',
      NEST_API_URL: 'http://localhost:4000/v1',
      LEADS_API_KEY: 'key',
    });
    expect(list.map((d) => d.name)).toEqual(['log', 'email', 'webhook', 'nest']);
  });

  it.each([
    ['email', 'SMTP_URL', {}],
    ['email', 'LEAD_EMAIL_TO', { SMTP_URL: 'smtp://localhost:1025' }],
    ['webhook', 'LEAD_WEBHOOK_URL', {}],
    ['nest', 'NEST_API_URL', { LEADS_API_KEY: 'key' }],
    ['nest', 'LEADS_API_KEY', { NEST_API_URL: 'http://api.test/v1' }],
  ])('names the missing variable for %s (%s)', (name, variable, env) => {
    expect(() => build({ LEAD_DESTINATIONS: name, ...env })).toThrow(
      `LEAD_DESTINATIONS includes "${name}" but ${variable} is not set`,
    );
  });

  it('rejects unknown and empty lists', () => {
    expect(() => build({ LEAD_DESTINATIONS: 'log,fax' })).toThrow('Unknown lead destination "fax"');
    expect(() => build({ LEAD_DESTINATIONS: ' , ' })).toThrow('LEAD_DESTINATIONS is empty');
  });
});
