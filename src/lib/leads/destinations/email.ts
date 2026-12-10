import nodemailer, { type Transporter } from 'nodemailer';
import type { Lead } from '../schema';
import { DESTINATION_TIMEOUT_MS, type LeadDestination } from './types';

export interface EmailOptions {
  smtpUrl: string;
  from: string;
  to: string;
  /** `required` (default, except to localhost) or `opportunistic` for a mail catcher without TLS. */
  startTls?: 'required' | 'opportunistic';
  siteName: string;
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export function leadEmail(lead: Lead, siteName: string) {
  const rows: [string, string | undefined][] = [
    ['Name', lead.name],
    ['Email', lead.email],
    ['Company', lead.company],
    ['Language', lead.locale],
    ['Page', lead.source],
    ...Object.entries(lead.utm).map(([k, v]) => [`utm_${k}`, v] as [string, string]),
    ['Sent at', lead.submittedAt],
  ];
  const present = rows.filter((row): row is [string, string] => !!row[1]);
  return {
    subject: `[${siteName}] New enquiry from ${lead.name}`,
    text: `${present.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${lead.message}\n`,
    html:
      `<table>${present
        .map(([k, v]) => `<tr><th align="left">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
        .join('')}</table>` + `<p style="white-space:pre-wrap">${escapeHtml(lead.message)}</p>`,
  };
}

/** Sends each lead to the team's inbox (SMTP); "Reply" answers the visitor. */
export function emailDestination(
  options: EmailOptions,
  transport: Pick<Transporter, 'sendMail'> = createTransport(options),
): LeadDestination {
  return {
    name: 'email',
    async deliver(lead) {
      await transport.sendMail({
        from: options.from,
        to: options.to,
        replyTo: { name: lead.name, address: lead.email },
        ...leadEmail(lead, options.siteName),
      });
    },
  };
}

function createTransport(options: EmailOptions): Transporter {
  const url = new URL(options.smtpUrl);
  const secure = url.protocol === 'smtps:';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  return nodemailer.createTransport({
    host: url.hostname,
    port: url.port ? Number(url.port) : secure ? 465 : 587,
    secure,
    // STARTTLS: required unless explicitly opportunistic (or towards localhost)
    requireTLS: !secure && (options.startTls ? options.startTls === 'required' : !local),
    auth: url.username
      ? { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) }
      : undefined,
    connectionTimeout: DESTINATION_TIMEOUT_MS,
    socketTimeout: DESTINATION_TIMEOUT_MS,
  });
}
