import { deliverLead } from '../deliver';
import type { LeadDestination } from '../destinations/types';
import { lead } from './fixtures';

const ok = (name: string): LeadDestination => ({ name, deliver: async () => {} });
const failing = (name: string): LeadDestination => ({
  name,
  deliver: async () => {
    throw new Error('connection refused');
  },
});

describe('deliverLead', () => {
  it('delivers to every destination and reports failures without the lead content', async () => {
    const logs: string[] = [];
    const result = await deliverLead(lead, [ok('log'), failing('nest'), ok('email')], (line) =>
      logs.push(line),
    );
    expect(result).toEqual({
      delivered: ['log', 'email'],
      failed: [{ name: 'nest', error: 'connection refused' }],
    });
    expect(logs).toEqual(['[lead] delivery to "nest" failed: connection refused']);
    expect(logs.join()).not.toContain(lead.email);
  });

  it('reports nothing delivered when every destination fails', async () => {
    const result = await deliverLead(lead, [failing('webhook')], () => {});
    expect(result.delivered).toEqual([]);
  });
});
