'use client';

import * as React from 'react';
import { Container } from '@/components/ui/container';
import { ErrorState } from '@/components/ui/error-state';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main-content" className="flex min-h-[70vh] items-center py-20">
      <Container width="narrow">
        <ErrorState
          title="An unexpected error occurred"
          description="Please retry loading this page. No customer or payment data was affected."
          onRetry={reset}
        />
      </Container>
    </main>
  );
}
