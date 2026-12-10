import {
  LEAD_DESTINATIONS,
  LEAD_EMAIL_FROM,
  LEAD_EMAIL_TO,
  LEAD_WEBHOOK_FORMAT,
  LEAD_WEBHOOK_SECRET,
  LEAD_WEBHOOK_URL,
  LEADS_API_KEY,
  NEST_API_URL,
  SMTP_STARTTLS,
  SMTP_URL,
} from 'astro:env/server';
import { emailDestination } from './destinations/email';
import { logDestination } from './destinations/log';
import { nestDestination } from './destinations/nest';
import type { LeadDestination } from './destinations/types';
import { webhookDestination } from './destinations/webhook';

const KNOWN = ['log', 'email', 'webhook', 'nest'] as const;

/** Fails with the missing variable's name instead of at the first submission. */
function required(value: string | undefined, name: string, destination: string): string {
  if (!value) throw new Error(`LEAD_DESTINATIONS includes "${destination}" but ${name} is not set`);
  return value;
}

/** Destinations from LEAD_DESTINATIONS (comma-separated), validated once. */
export function destinationsFromEnv(siteName: string): LeadDestination[] {
  const names = LEAD_DESTINATIONS.split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  if (names.length === 0) throw new Error('LEAD_DESTINATIONS is empty');

  return names.map((name) => {
    switch (name as (typeof KNOWN)[number]) {
      case 'log':
        return logDestination();
      case 'email':
        return emailDestination({
          smtpUrl: required(SMTP_URL, 'SMTP_URL', name),
          to: required(LEAD_EMAIL_TO, 'LEAD_EMAIL_TO', name),
          from: LEAD_EMAIL_FROM ?? `${siteName} <no-reply@${new URL(SMTP_URL!).hostname}>`,
          startTls: SMTP_STARTTLS,
          siteName,
        });
      case 'webhook':
        return webhookDestination({
          url: required(LEAD_WEBHOOK_URL, 'LEAD_WEBHOOK_URL', name),
          format: LEAD_WEBHOOK_FORMAT,
          secret: LEAD_WEBHOOK_SECRET,
          siteName,
        });
      case 'nest':
        return nestDestination({
          apiUrl: required(NEST_API_URL, 'NEST_API_URL', name),
          apiKey: required(LEADS_API_KEY, 'LEADS_API_KEY', name),
        });
      default:
        throw new Error(`Unknown lead destination "${name}" (use: ${KNOWN.join(', ')})`);
    }
  });
}
