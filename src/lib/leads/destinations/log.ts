import type { LeadDestination } from './types';

/** Development: prints the lead to the server log (contains personal data — not for production). */
export function logDestination(log: (line: string) => void = console.info): LeadDestination {
  return {
    name: 'log',
    async deliver(lead) {
      log(`[lead] ${JSON.stringify(lead)}`);
    },
  };
}
