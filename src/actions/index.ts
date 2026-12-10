import { ActionError, defineAction } from 'astro:actions';
import { LEAD_RATE_LIMIT, TURNSTILE_SECRET } from 'astro:env/server';
import { defaultLocale } from '@/i18n/config';
import { getSite } from '@/lib/content';
import { destinationsFromEnv } from '@/lib/leads/config';
import { deliverLead } from '@/lib/leads/deliver';
import type { LeadDestination } from '@/lib/leads/destinations/types';
import { RateLimiter } from '@/lib/leads/rate-limit';
import { leadInputSchema, toLead } from '@/lib/leads/schema';
import { verifyTurnstile } from '@/lib/leads/turnstile';

const limiter = new RateLimiter(LEAD_RATE_LIMIT, 10 * 60_000);
let destinations: LeadDestination[] | undefined;

/**
 * Server actions — the only server code of the site besides /health.
 * Called from the contact form island: `actions.contact.submit(formData)`.
 */
export const server = {
  contact: {
    submit: defineAction({
      accept: 'form',
      input: leadInputSchema,
      handler: async (input, context) => {
        // Bots that fill the hidden field get a normal "success" and nothing is sent
        if (input.website) return { ok: true };

        const ip = context.clientAddress;
        const { allowed, retryAfterSeconds } = limiter.hit(ip);
        if (!allowed) {
          throw new ActionError({
            code: 'TOO_MANY_REQUESTS',
            message: `Too many submissions. Try again in ${retryAfterSeconds} seconds.`,
          });
        }

        if (
          TURNSTILE_SECRET &&
          !(await verifyTurnstile(TURNSTILE_SECRET, input['cf-turnstile-response'], ip))
        ) {
          throw new ActionError({ code: 'FORBIDDEN', message: 'Spam check failed.' });
        }

        destinations ??= destinationsFromEnv((await getSite(defaultLocale)).name);
        const lead = toLead(input, {
          ip,
          userAgent: context.request.headers.get('user-agent') ?? undefined,
        });
        const { delivered } = await deliverLead(lead, destinations);
        if (delivered.length === 0) {
          throw new ActionError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'The message could not be sent.',
          });
        }
        return { ok: true };
      },
    }),
  },
};
