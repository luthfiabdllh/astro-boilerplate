import { createHmac } from 'node:crypto';
import type { Lead } from '../schema';
import { DESTINATION_TIMEOUT_MS, type LeadDestination } from './types';

export interface WebhookOptions {
  url: string;
  format: 'json' | 'slack';
  /** json: signs the body — `X-Signature: sha256=<hmac(secret, "<timestamp>.<body>")>`. */
  secret?: string;
  siteName: string;
  fetch?: typeof fetch;
  now?: () => number;
}

/** HMAC-SHA256 signature receivers recompute to trust the request (and reject old ones). */
export function signWebhook(secret: string, timestamp: number, body: string): string {
  return `sha256=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`;
}

export function slackMessage(lead: Lead, siteName: string) {
  const fields = [
    `*Email:* ${lead.email}`,
    lead.company && `*Company:* ${lead.company}`,
    lead.source && `*Page:* ${lead.source}`,
  ].filter(Boolean);
  return {
    text: `New enquiry on ${siteName} from ${lead.name}`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: `New enquiry — ${lead.name}` } },
      { type: 'section', text: { type: 'mrkdwn', text: fields.join('\n') } },
      { type: 'section', text: { type: 'plain_text', text: lead.message } },
    ],
  };
}

/** POSTs each lead to a URL: signed JSON, or a Slack Incoming Webhook message. */
export function webhookDestination(options: WebhookOptions): LeadDestination {
  const doFetch = options.fetch ?? fetch;
  return {
    name: 'webhook',
    async deliver(lead) {
      const body = JSON.stringify(
        options.format === 'slack'
          ? slackMessage(lead, options.siteName)
          : { event: 'lead.created', lead },
      );
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (options.format === 'json' && options.secret) {
        const timestamp = Math.floor((options.now?.() ?? Date.now()) / 1000);
        headers['X-Signature-Timestamp'] = String(timestamp);
        headers['X-Signature'] = signWebhook(options.secret, timestamp, body);
      }
      const res = await doFetch(options.url, {
        method: 'POST',
        headers,
        body,
        signal: AbortSignal.timeout(DESTINATION_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`webhook answered ${res.status}`);
    },
  };
}
