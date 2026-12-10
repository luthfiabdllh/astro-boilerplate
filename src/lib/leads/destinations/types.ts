import type { Lead } from '../schema';

/** Where a lead goes. Implementations throw on failure. */
export interface LeadDestination {
  readonly name: string;
  deliver(lead: Lead): Promise<void>;
}

export const DESTINATION_TIMEOUT_MS = 10_000;
