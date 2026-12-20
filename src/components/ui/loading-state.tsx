import { cn } from '@/lib/utils';

export interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = 'Loading content...',
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-slot="loading-state"
      className={cn(
        'flex min-h-[160px] flex-col items-center justify-center gap-3 border border-border-subtle bg-beige/40 p-8 text-center',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin rounded-full border-2 border-border-warm border-t-burgundy"
      />
      <p className="text-xs uppercase tracking-[0.14em] text-umber">{label}</p>
    </div>
  );
}
