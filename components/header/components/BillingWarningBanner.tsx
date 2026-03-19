'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function BillingWarningBanner() {
  const [billingStatus, setBillingStatus] = useState<string | null>(null);
  const [gracePeriodEnd, setGracePeriodEnd] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch('/api/organization')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.organization) {
          setBillingStatus(data.organization.billingStatus);
          setGracePeriodEnd(data.organization.gracePeriodEnd);
        }
      })
      .catch(() => {});
  }, []);

  if (dismissed) return null;

  const showWarning =
    billingStatus === 'past_due' ||
    billingStatus === 'grace_period' ||
    billingStatus === 'canceled';

  if (!showWarning) return null;

  const isGrace = billingStatus === 'grace_period';
  const isPastDue = billingStatus === 'past_due';
  const isCanceled = billingStatus === 'canceled';

  const message = isGrace
    ? `Payment past due. Service will end ${gracePeriodEnd ? `on ${new Date(gracePeriodEnd).toLocaleDateString()}` : 'soon'} unless payment is resolved.`
    : isPastDue
    ? 'Your payment is past due. Please update your payment method.'
    : 'Your subscription has been canceled.';

  return (
    <div className={`border-b text-sm px-4 py-2 flex items-center justify-between ${
      isCanceled
        ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400'
        : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400'
    }`}>
      <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <span>{message}</span>
        <Link
          href="/organization"
          className="ml-2 font-medium underline hover:no-underline"
        >
          Manage billing
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className="ml-auto shrink-0 p-1 hover:opacity-70 transition-opacity"
          aria-label="Dismiss"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
