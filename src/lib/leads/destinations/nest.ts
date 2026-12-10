import { DESTINATION_TIMEOUT_MS, type LeadDestination } from './types';

export interface NestOptions {
  /** nest-boilerplate API including `/v1`. */
  apiUrl: string;
  apiKey: string;
  fetch?: typeof fetch;
}

/**
 * Stores the lead in nest-boilerplate: `POST /v1/leads` with `X-Api-Key`.
 * Forwards the visitor's IP (X-Forwarded-For) for the API's rate limits —
 * the API must trust this server (TRUST_PROXY).
 */
export function nestDestination(options: NestOptions): LeadDestination {
  const doFetch = options.fetch ?? fetch;
  return {
    name: 'nest',
    async deliver(lead) {
      // The API records its own timestamp; IP and browser travel as headers
      const { ip, userAgent, submittedAt, ...body } = lead;
      const res = await doFetch(`${options.apiUrl.replace(/\/$/, '')}/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': options.apiKey,
          ...(ip ? { 'X-Forwarded-For': ip } : {}),
          ...(userAgent ? { 'User-Agent': userAgent } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(DESTINATION_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`nest-boilerplate answered ${res.status}`);
    },
  };
}
