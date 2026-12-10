import type { Lead } from './schema';
import type { LeadDestination } from './destinations/types';

export interface DeliveryResult {
  delivered: string[];
  failed: { name: string; error: string }[];
}

/**
 * Sends the lead to every destination in parallel. It counts as received when
 * at least one succeeded; failures are logged (without the lead's content).
 */
export async function deliverLead(
  lead: Lead,
  destinations: readonly LeadDestination[],
  logError: (line: string) => void = console.error,
): Promise<DeliveryResult> {
  const results = await Promise.allSettled(destinations.map((d) => d.deliver(lead)));
  const result: DeliveryResult = { delivered: [], failed: [] };
  results.forEach((outcome, i) => {
    const name = destinations[i]!.name;
    if (outcome.status === 'fulfilled') {
      result.delivered.push(name);
    } else {
      const error =
        outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason);
      result.failed.push({ name, error });
      logError(`[lead] delivery to "${name}" failed: ${error}`);
    }
  });
  return result;
}
