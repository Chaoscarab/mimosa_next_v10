'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';

interface Organization {
  id: string;
  seatCount: number;
  seatsPendingNextCycle: number | null;
  billingStatus: string;
  gracePeriodEnd: string | null;
  currentPeriodEnd: string | null;
  stripeSubscriptionId: string | null;
}

export default function OrganizationPage() {
  const searchParams = useSearchParams();
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [editSeats, setEditSeats] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const checkoutResult = searchParams.get('checkout');

  const fetchOrg = useCallback(async () => {
    try {
      const res = await fetch('/api/organization');
      if (res.ok) {
        const data = await res.json();
        setOrg(data.organization);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  useEffect(() => {
    if (checkoutResult === 'success') {
      setNotification({ type: 'success', message: 'Subscription created successfully!' });
      fetchOrg();
    } else if (checkoutResult === 'canceled') {
      setNotification({ type: 'error', message: 'Checkout was canceled.' });
    }
  }, [checkoutResult, fetchOrg]);

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    try {
      const res = await fetch('/api/organization/checkout', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to start checkout.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleUpdateSeats = async () => {
    if (editSeats === null || !org) return;
    setSaving(true);
    setNotification(null);

    try {
      if (org.stripeSubscriptionId) {
        // Update via Stripe subscription endpoint
        const res = await fetch('/api/organization/subscription', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seats: editSeats }),
        });
        const data = await res.json();
        if (res.ok) {
          setOrg(data.organization);
          setEditSeats(null);
          setNotification({ type: 'success', message: 'Seat count updated.' });
        } else {
          setNotification({ type: 'error', message: data.error || 'Failed to update seats.' });
        }
      } else {
        // No subscription yet — update via org PATCH
        const res = await fetch('/api/organization', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ seatsPendingNextCycle: editSeats }),
        });
        const data = await res.json();
        if (res.ok) {
          setOrg(data.organization);
          setEditSeats(null);
          setNotification({ type: 'success', message: 'Seat count updated.' });
        } else {
          setNotification({ type: 'error', message: data.error || 'Failed to update seats.' });
        }
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will retain access until the end of your current billing period.')) return;
    setCancelLoading(true);
    try {
      const res = await fetch('/api/organization/subscription', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setOrg(data.organization);
        setNotification({ type: 'success', message: 'Subscription will be canceled at end of billing period.' });
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to cancel.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
          </div>
        </main>
      </div>
    );
  }

  if (!org) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <p className="text-red-600 dark:text-red-400">Failed to load organization data.</p>
        </main>
      </div>
    );
  }

  const hasSubscription = !!org.stripeSubscriptionId;
  const isActive = org.billingStatus === 'active';
  const isGracePeriod = org.billingStatus === 'grace_period';
  const isPastDue = org.billingStatus === 'past_due';
  const isCanceled = org.billingStatus === 'canceled';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Organization</h1>

        {/* Notification */}
        {notification && (
          <div className={`mb-6 px-4 py-3 rounded-lg text-sm ${
            notification.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
          }`}>
            {notification.message}
          </div>
        )}

        {/* Billing Status Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Subscription Status</h2>
          <div className="flex items-center gap-3 mb-4">
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              isActive ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
              isGracePeriod || isPastDue ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
              isCanceled ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
              'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
            }`}>
              {isActive ? 'Active' :
               isGracePeriod ? 'Grace Period' :
               isPastDue ? 'Past Due' :
               isCanceled ? 'Canceled' :
               'No Subscription'}
            </span>
          </div>

          {org.currentPeriodEnd && isActive && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Current period ends: <span className="font-medium">{new Date(org.currentPeriodEnd).toLocaleDateString()}</span>
            </p>
          )}

          {isGracePeriod && org.gracePeriodEnd && (
            <p className="text-sm text-yellow-700 dark:text-yellow-400">
              Payment past due. Service will end on{' '}
              <span className="font-medium">{new Date(org.gracePeriodEnd).toLocaleDateString()}</span>{' '}
              unless payment is resolved.
            </p>
          )}

          {isCanceled && org.currentPeriodEnd && (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Access remains until <span className="font-medium">{new Date(org.currentPeriodEnd).toLocaleDateString()}</span>.
            </p>
          )}
        </div>

        {/* Seats Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Seats</h2>
          <div className="flex items-center gap-4 mb-4">
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{org.seatCount}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {org.seatCount === 1 ? 'seat' : 'seats'} on current plan
              </p>
            </div>
          </div>

          {org.seatsPendingNextCycle && (
            <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
              Changing to <span className="font-semibold">{org.seatsPendingNextCycle}</span>{' '}
              {org.seatsPendingNextCycle === 1 ? 'seat' : 'seats'} next billing cycle.
            </p>
          )}

          {/* Edit seats */}
          {editSeats !== null ? (
            <div className="flex items-center gap-3">
              <label htmlFor="seatInput" className="text-sm text-gray-700 dark:text-gray-300">New seat count:</label>
              <input
                id="seatInput"
                type="number"
                min={1}
                max={500}
                value={editSeats}
                onChange={(e) => setEditSeats(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-24 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={handleUpdateSeats}
                disabled={saving || editSeats === org.seatCount}
                className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                onClick={() => setEditSeats(null)}
                className="px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditSeats(org.seatCount)}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
            >
              Edit seat count
            </button>
          )}
        </div>

        {/* Actions Card */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Billing</h2>

          {!hasSubscription && (
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Subscribe to activate your organization with {org.seatCount} {org.seatCount === 1 ? 'seat' : 'seats'}.
              </p>
              <button
                onClick={handleCheckout}
                disabled={checkoutLoading}
                className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {checkoutLoading ? 'Redirecting to Stripe…' : 'Subscribe with Stripe'}
              </button>
            </div>
          )}

          {hasSubscription && isActive && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Your subscription is active. Manage your billing below.
              </p>
              <button
                onClick={handleCancel}
                disabled={cancelLoading}
                className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {cancelLoading ? 'Canceling…' : 'Cancel Subscription'}
              </button>
            </div>
          )}

          {hasSubscription && (isGracePeriod || isPastDue) && (
            <div className="space-y-4">
              <p className="text-sm text-yellow-700 dark:text-yellow-400">
                Your payment is past due. Please update your payment method to avoid losing access.
              </p>
              <button
                onClick={handleCheckout}
                disabled={checkoutLoading}
                className="px-6 py-2.5 text-sm font-medium text-white bg-yellow-600 rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {checkoutLoading ? 'Redirecting…' : 'Update Payment Method'}
              </button>
            </div>
          )}

          {isCanceled && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Your subscription has been canceled. Subscribe again to continue using the service.
              </p>
              <button
                onClick={handleCheckout}
                disabled={checkoutLoading}
                className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {checkoutLoading ? 'Redirecting to Stripe…' : 'Resubscribe'}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
