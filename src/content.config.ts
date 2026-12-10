import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { isIconName } from './lib/icons';

/**
 * Content of the site — edit the files in `src/content/`, not the components.
 * A build fails with a readable message when a file does not match its schema.
 */

const link = z.object({ label: z.string().min(1), href: z.string().min(1) });
const icon = z
  .string()
  .refine(isIconName, { error: 'Unknown Lucide icon name (kebab-case, see lucide.dev/icons)' });
/** Optional anchor id (`#features`) so navigation can link to a section. */
const anchor = z
  .string()
  .regex(/^[a-z0-9-]+$/, { error: 'Use lowercase letters, digits and dashes' })
  .optional();

function sectionSchema({ image }: SchemaContext) {
  const heading = { id: anchor, eyebrow: z.string().optional(), title: z.string().min(1) };

  return z.discriminatedUnion('type', [
    z.object({
      type: z.literal('hero'),
      ...heading,
      subtitle: z.string(),
      primaryCta: link,
      secondaryCta: link.optional(),
      note: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
    }),
    z.object({
      type: z.literal('logos'),
      id: anchor,
      title: z.string().optional(),
      items: z.array(z.object({ name: z.string(), logo: image() })).min(1),
    }),
    z.object({
      type: z.literal('features'),
      ...heading,
      subtitle: z.string().optional(),
      items: z.array(z.object({ icon, title: z.string(), description: z.string() })).min(1),
    }),
    z.object({
      type: z.literal('stats'),
      ...heading,
      items: z.array(z.object({ value: z.string(), label: z.string() })).min(1),
    }),
    z.object({
      type: z.literal('testimonials'),
      ...heading,
      subtitle: z.string().optional(),
      items: z
        .array(
          z.object({
            quote: z.string(),
            name: z.string(),
            role: z.string(),
            company: z.string().optional(),
            avatar: image().optional(),
          }),
        )
        .min(1),
    }),
    z.object({
      type: z.literal('caseStudies'),
      ...heading,
      subtitle: z.string().optional(),
      items: z
        .array(
          z.object({
            company: z.string(),
            summary: z.string(),
            metric: z.object({ value: z.string(), label: z.string() }),
            href: z.string().optional(),
          }),
        )
        .min(1),
    }),
    z.object({
      type: z.literal('pricing'),
      ...heading,
      subtitle: z.string().optional(),
      plans: z
        .array(
          z.object({
            name: z.string(),
            price: z.string(),
            period: z.string().optional(),
            description: z.string(),
            features: z.array(z.string()).min(1),
            cta: link,
            highlighted: z.boolean().default(false),
            badge: z.string().optional(),
          }),
        )
        .min(1),
      note: z.string().optional(),
    }),
    z.object({
      type: z.literal('comparison'),
      ...heading,
      subtitle: z.string().optional(),
      columns: z.array(z.string()).min(2),
      rows: z
        .array(
          z.object({ feature: z.string(), values: z.array(z.union([z.boolean(), z.string()])) }),
        )
        .min(1),
    }),
    z.object({
      type: z.literal('faq'),
      ...heading,
      subtitle: z.string().optional(),
      items: z.array(z.object({ question: z.string(), answer: z.string() })).min(1),
    }),
    z.object({
      type: z.literal('cta'),
      ...heading,
      subtitle: z.string().optional(),
      primaryCta: link,
      secondaryCta: link.optional(),
    }),
    z.object({
      type: z.literal('contact'),
      ...heading,
      subtitle: z.string().optional(),
    }),
  ]);
}

/** Brand, navigation, footer and contact details — one file per language. */
const site = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/site' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      description: z.string(),
      /** Square mark (icon); the name next to it is `name`, rendered as text. */
      logo: image(),
      /** `%s` = page title; the home page uses the plain site name. */
      titleTemplate: z.string().includes('%s').default('%s'),
      ogImage: image(),
      nav: z.array(link),
      navCta: link.optional(),
      footer: z.object({
        tagline: z.string(),
        columns: z.array(z.object({ title: z.string(), links: z.array(link) })),
        legal: z.array(link),
      }),
      contact: z.object({
        email: z.email(),
        phone: z.string().optional(),
        address: z.string().optional(),
      }),
      social: z
        .array(
          z.object({
            platform: z.enum(['linkedin', 'x', 'instagram', 'facebook', 'youtube', 'github']),
            url: z.url(),
          }),
        )
        .default([]),
    }),
});

/**
 * Pages built from sections: `src/content/pages/<locale>/<slug>.yaml` →
 * `/<slug>` (default locale) or `/<locale>/<slug>`; `home.yaml` → `/`.
 */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/pages' }),
  schema: (context) =>
    z.object({
      title: z.string(),
      description: z.string().max(170, { error: 'Keep meta descriptions under ~160 characters' }),
      sections: z.array(sectionSchema(context)).min(1),
    }),
});

/** Legal pages (Markdown): `src/content/legal/<locale>/<slug>.md` → `/legal/<slug>`. */
const legal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updatedAt: z.coerce.date(),
  }),
});

export const collections = { site, pages, legal };
