'use client';

import * as React from 'react';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { Button } from '@/components/ui/button';

/**
 * Presentational newsletter section for Phase 2 ONLY.
 * Does NOT fabricate subscription success — clearly communicates backend arrives in later phases.
 */
export function NewsletterSection() {
  const [email, setEmail] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !consent) {
      setNotice('Please enter an email address and confirm consent before proceeding.');
      return;
    }
    setNotice(
      'Preview UI only: no email was sent or stored. Newsletter backend connects in a later phase.',
    );
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="bg-ivory py-20 lg:py-24"
    >
      <Container width="narrow">
        <div className="border border-border-warm bg-white px-6 py-12 text-center sm:px-12 sm:py-16">
          <div className="mx-auto max-w-lg">
            <SectionHeading
              headingId="newsletter-heading"
              eyebrow="Dispatches"
              title="Notes from the Loom"
              description="Preview interface for seasonal collection announcements and festive previews. No real subscriptions are processed during Phase 2."
              align="center"
            />
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mx-auto mt-8 max-w-md space-y-4 text-left"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="min-h-[44px] flex-1 border border-border-warm bg-ivory px-4 text-sm text-charcoal placeholder:text-umber/65 focus:border-burgundy focus:outline-none"
              />
              <Button type="submit" variant="primary" size="md">
                Preview
              </Button>
            </div>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-umber cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-burgundy"
              />
              <span>
                I consent to receiving collection updates (DPDP Act opt-in preview — not
                transmitted in Phase 2).
              </span>
            </label>

            {notice ? (
              <p
                role="status"
                aria-live="polite"
                className="border border-border-warm bg-beige/60 px-3.5 py-2.5 text-xs leading-relaxed text-charcoal"
              >
                {notice}
              </p>
            ) : null}
          </form>
        </div>
      </Container>
    </section>
  );
}
