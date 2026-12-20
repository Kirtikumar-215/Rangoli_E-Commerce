import { AlertCircle } from 'lucide-react';
import { Button } from './button';
import { cn } from '@/lib/utils';

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Something interrupted this view',
  description = 'Please try again. If the issue persists, our team can assist you.',
  onRetry,
  retryLabel = 'Try Again',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      data-slot="error-state"
      className={cn(
        'flex min-h-[200px] flex-col items-center justify-center gap-4 border border-border-warm bg-white p-8 text-center',
        className,
      )}
    >
      <AlertCircle className="h-6 w-6 text-burgundy" aria-hidden="true" />
      <div className="max-w-md space-y-1.5">
        <h3 className="font-serif text-xl text-charcoal">{title}</h3>
        <p className="text-sm leading-relaxed text-umber">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
