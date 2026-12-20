'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function OrderCancelButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [reason, setReason] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleCancel = async () => {
    setError(null);
    if (reason.trim().length < 3) {
      setError('Please enter a brief reason (min 3 characters).');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not cancel order.');
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError('Network error. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Cancel Order
      </Button>
    );
  }

  return (
    <div className="space-y-2 border border-border-warm bg-ivory p-4">
      <label
        htmlFor="cancel-reason"
        className="block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-charcoal"
      >
        Cancellation Reason
      </label>
      <input
        id="cancel-reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason for cancelling..."
        className="min-h-[40px] w-full border border-border-warm bg-white px-3 text-xs text-charcoal focus:border-burgundy focus:outline-none"
      />
      {error ? <p className="text-xs text-burgundy">{error}</p> : null}
      <div className="flex gap-2">
        <Button
          variant="primary"
          size="sm"
          disabled={loading}
          onClick={handleCancel}
        >
          {loading ? 'Cancelling...' : 'Confirm Cancellation'}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Keep Order
        </Button>
      </div>
    </div>
  );
}
