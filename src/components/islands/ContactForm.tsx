import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { actions, isActionError, isInputError } from 'astro:actions';
import { TURNSTILE_SITE_KEY } from 'astro:env/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Locale } from '@/i18n/config';
import { useTranslations } from '@/i18n/utils';

interface Props {
  locale: Locale;
  privacyHref: string;
  /** Shown when sending fails: the visitor can still write directly. */
  email: string;
  /** Id of the section heading that names the form. */
  labelledBy?: string;
}

type Field = 'name' | 'email' | 'company' | 'message' | 'consent';
const FIELDS: Field[] = ['name', 'email', 'company', 'message', 'consent'];
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: { sitekey: string }) => string;
      reset: (id?: string) => void;
    };
  }
}

/**
 * Lead form — the site's only React island. Sends FormData to the
 * `contact.submit` Astro Action; field errors come back per field.
 */
export default function ContactForm({ locale, privacyHref, email, labelledBy }: Props) {
  const t = useTranslations(locale);
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [tracking, setTracking] = useState<Record<string, string>>({});
  // Server-rendered disabled: before hydration a click would submit the form
  // natively (GET with every field in the URL). A disabled default button also
  // blocks submitting with Enter.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  // Page and campaign the visitor came from
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const utm = Object.fromEntries(
      UTM_KEYS.map((key) => [key, params.get(key) ?? '']).filter(([, value]) => value),
    );
    setTracking({ source: window.location.pathname, ...utm });
  }, []);

  // Cloudflare Turnstile, only when configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !turnstileRef.current) return;
    const render = () =>
      window.turnstile?.render(turnstileRef.current!, { sitekey: TURNSTILE_SITE_KEY! });
    if (window.turnstile) return void render();
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, [status]);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('sending');
    setErrors({});
    setFormError(null);

    const { error } = await actions.contact.submit(new FormData(event.currentTarget));
    if (!error) {
      setStatus('sent');
      window.dispatchEvent(new CustomEvent('lead:submitted'));
      return;
    }

    setStatus('idle');
    window.turnstile?.reset();
    if (isInputError(error)) {
      const fieldErrors: Partial<Record<Field, string>> = {};
      for (const field of FIELDS) {
        if (error.fields[field]?.length) fieldErrors[field] = t(`form.invalid.${field}`);
      }
      setErrors(fieldErrors);
      const first = FIELDS.find((field) => fieldErrors[field]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setFormError(
      isActionError(error) && error.code === 'TOO_MANY_REQUESTS'
        ? t('form.errorRateLimited')
        : isActionError(error) && error.code === 'FORBIDDEN'
          ? t('form.errorSpam')
          : t('form.errorGeneric'),
    );
  }

  if (status === 'sent') {
    return (
      <div role="status" data-testid="contact-success" className="space-y-3 text-center">
        <p className="text-xl font-semibold">{t('form.successTitle')}</p>
        <p className="text-muted-foreground">{t('form.successBody')}</p>
        <Button type="button" variant="outline" onClick={() => setStatus('idle')}>
          {t('form.again')}
        </Button>
      </div>
    );
  }

  const describedBy = (field: Field) => (errors[field] ? `${id}-${field}-error` : undefined);
  const fieldError = (field: Field) =>
    errors[field] && (
      <p id={`${id}-${field}-error`} className="text-sm text-destructive">
        {errors[field]}
      </p>
    );

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      className="space-y-5"
      aria-labelledby={labelledBy}
    >
      <input type="hidden" name="locale" value={locale} />
      {Object.entries(tracking).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {/* Honeypot: invisible to people and screen readers */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${id}-name`}>{t('form.name')}</Label>
          <Input
            id={`${id}-name`}
            name="name"
            autoComplete="name"
            required
            aria-invalid={!!errors.name}
            aria-describedby={describedBy('name')}
          />
          {fieldError('name')}
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${id}-email`}>{t('form.email')}</Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={!!errors.email}
            aria-describedby={describedBy('email')}
          />
          {fieldError('email')}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-company`}>
          {t('form.company')}{' '}
          <span className="font-normal text-muted-foreground">({t('form.optional')})</span>
        </Label>
        <Input
          id={`${id}-company`}
          name="company"
          autoComplete="organization"
          aria-invalid={!!errors.company}
          aria-describedby={describedBy('company')}
        />
        {fieldError('company')}
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${id}-message`}>{t('form.message')}</Label>
        <textarea
          id={`${id}-message`}
          name="message"
          rows={5}
          required
          aria-invalid={!!errors.message}
          aria-describedby={describedBy('message')}
          className="w-full rounded-md border border-input bg-transparent px-2.5 py-2 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
        />
        {fieldError('message')}
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <input
            id={`${id}-consent`}
            name="consent"
            type="checkbox"
            required
            aria-invalid={!!errors.consent}
            aria-describedby={describedBy('consent')}
            className="mt-0.5 size-4 shrink-0 accent-primary"
          />
          <label htmlFor={`${id}-consent`} className="text-sm text-muted-foreground">
            {t('form.consentBefore')}{' '}
            <a href={privacyHref} className="text-foreground underline underline-offset-4">
              {t('form.consentLink')}
            </a>{' '}
            {t('form.consentAfter')}
          </label>
        </div>
        {fieldError('consent')}
      </div>

      {TURNSTILE_SITE_KEY && <div ref={turnstileRef} />}

      <div aria-live="polite">
        {formError && (
          <p role="alert" data-testid="contact-error" className="text-sm text-destructive">
            {formError}{' '}
            {formError === t('form.errorGeneric') && (
              <a href={`mailto:${email}`} className="font-medium underline">
                {email}
              </a>
            )}
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={!hydrated || status === 'sending'}
      >
        {status === 'sending' ? t('form.sending') : t('form.submit')}
      </Button>
    </form>
  );
}
