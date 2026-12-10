import type { SiteData, Section } from '@/lib/content';

type Thing = Record<string, unknown>;

/** schema.org Organization + WebSite for the home page. */
export function organizationJsonLd(site: SiteData, origin: string, logoUrl: string): Thing[] {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: site.name,
      url: origin,
      logo: logoUrl,
      email: site.contact.email,
      ...(site.contact.phone ? { telephone: site.contact.phone } : {}),
      sameAs: site.social.map((s) => s.url),
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: origin },
  ];
}

/** schema.org FAQPage from the page's FAQ sections (rich results in search). */
export function faqJsonLd(sections: Section[]): Thing | null {
  const questions = sections.flatMap((s) => (s.type === 'faq' ? s.items : []));
  if (questions.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: q.answer },
    })),
  };
}
