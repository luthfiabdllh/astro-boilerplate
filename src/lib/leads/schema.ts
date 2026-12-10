import { z } from 'astro/zod';
import { locales } from '@/i18n/config';

/**
 * What the contact form posts (FormData, parsed by the Astro Action).
 * Messages are not shown to visitors — the form maps field errors to
 * localized text (src/i18n/ui.ts).
 */
export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254),
  company: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10).max(2000),
  // Checkbox: present ("on") = true
  consent: z.boolean().refine((value) => value, { error: 'Consent is required' }),
  locale: z.enum(locales),
  /** Path of the page the form was sent from. */
  source: z.string().max(200).regex(/^\//).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  utm_term: z.string().max(100).optional(),
  utm_content: z.string().max(100).optional(),
  /** Honeypot: hidden from people, filled by naive bots. */
  website: z.string().max(200).optional(),
  /** Cloudflare Turnstile token, when TURNSTILE_* is configured. */
  'cf-turnstile-response': z.string().max(2048).optional(),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

/** A lead as sent to every destination. */
export interface Lead {
  name: string;
  email: string;
  company?: string;
  message: string;
  locale: string;
  source?: string;
  utm: Partial<Record<'source' | 'medium' | 'campaign' | 'term' | 'content', string>>;
  submittedAt: string;
  /** Visitor IP and browser — for spam checks and the backend's rate limits. */
  ip?: string;
  userAgent?: string;
}

export function toLead(
  input: LeadInput,
  meta: { ip?: string; userAgent?: string; now?: Date } = {},
): Lead {
  const utm = Object.fromEntries(
    (['source', 'medium', 'campaign', 'term', 'content'] as const)
      .map((key) => [key, input[`utm_${key}`]])
      .filter(([, value]) => value),
  );
  return {
    name: input.name,
    email: input.email,
    ...(input.company ? { company: input.company } : {}),
    message: input.message,
    locale: input.locale,
    ...(input.source ? { source: input.source } : {}),
    utm,
    submittedAt: (meta.now ?? new Date()).toISOString(),
    ...(meta.ip ? { ip: meta.ip } : {}),
    ...(meta.userAgent ? { userAgent: meta.userAgent.slice(0, 300) } : {}),
  };
}
