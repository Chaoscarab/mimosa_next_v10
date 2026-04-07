'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import DeleteOrganizationModal from './DeleteOrganizationModal';

interface Organization {
  id: string;
  name: string;
  seatCount: number;
  seatLimitBypass: boolean;
  seatsPendingNextCycle: number | null;
  billingStatus: string;
  gracePeriodEnd: string | null;
  currentPeriodEnd: string | null;
  stripeSubscriptionId: string | null;
}

interface OrgMember {
  id: string;
  role: string;
  user: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  };
}

export default function OrganizationSettingsPage() {
  const params = useParams();
  const organizationId = params.id as string;
  const searchParams = useSearchParams();
  const router = useRouter();
  const [org, setOrg] = useState<Organization | null>(null);
  const [role, setRole] = useState<string>('member');
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [editSeats, setEditSeats] = useState<number | null>(null);
  const [checkoutSeats, setCheckoutSeats] = useState(1);
  const [saving, setSaving] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [totalMediaAccounts, setTotalMediaAccounts] = useState<number>(0);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);

  const [editName, setEditName] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [linkSubId, setLinkSubId] = useState('');
  const [linkCustId, setLinkCustId] = useState('');
  const [linking, setLinking] = useState(false);

  const [seatPreview, setSeatPreview] = useState<{ currentSeats: number; newSeats: number; amountDue: number; formattedAmount: string; isCredit?: boolean } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const checkoutResult = searchParams.get('checkout');
  const isOwnerOrAdmin = role === 'owner' || role === 'admin';

  const fetchOrg = useCallback(async () => {
    try {
      const res = await fetch(`/api/organization?id=${organizationId}`);
      if (res.ok) {
        const data = await res.json();
        setOrg(data.organization);
        if (data.role) setRole(data.role);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  const fetchMembers = useCallback(async () => {
    try {
      const res = await fetch(`/api/organization/members?organizationId=${organizationId}`);
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members || []);
      }
    } catch {
      // silently fail
    }
  }, [organizationId]);

  useEffect(() => {
    fetchOrg();
    fetchMembers();
    // Fetch total media accounts for seat usage display
    fetch('/api/organization/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.totalMediaAccounts != null) setTotalMediaAccounts(data.totalMediaAccounts);
      })
      .catch(() => {});
  }, [fetchOrg, fetchMembers]);

  useEffect(() => {
    if (checkoutResult === 'success') {
      setNotification({ type: 'success', message: 'Subscription created successfully!' });
      // Poll for subscription data — webhook may not have fired yet
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const res = await fetch(`/api/organization?id=${organizationId}`);
          if (res.ok) {
            const data = await res.json();
            if (data.organization?.stripeSubscriptionId) {
              setOrg(data.organization);
              if (data.role) setRole(data.role);
              clearInterval(poll);
            }
          }
        } catch { /* ignore */ }
        if (attempts >= 10) clearInterval(poll);
      }, 2000);
      return () => clearInterval(poll);
    } else if (checkoutResult === 'canceled') {
      setNotification({ type: 'error', message: 'Checkout was canceled.' });
    }
  }, [checkoutResult, organizationId]);

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    try {
      const res = await fetch('/api/organization/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId, seats: checkoutSeats }),
      });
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
    setPreviewLoading(true);
    setNotification(null);
    try {
      const res = await fetch(`/api/organization/subscription/preview?seats=${editSeats}&organizationId=${organizationId}`);
      const data = await res.json();
      if (res.ok) {
        setSeatPreview(data);
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to get charge preview.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmSeatUpdate = async () => {
    if (editSeats === null || !org) return;
    setSaving(true);
    setNotification(null);
    try {
      const res = await fetch('/api/organization/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seats: editSeats, organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrg(data.organization);
        setEditSeats(null);
        setSeatPreview(null);
        setNotification({ type: 'success', message: 'Seat count updated on subscription.' });
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to update seats.' });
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

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setNotification(null);
    try {
      const res = await fetch('/api/organization/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole, organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setInviteEmail('');
        setNotification({ type: 'success', message: 'Member added successfully.' });
        fetchMembers();
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to add member.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Remove this member from the organization?')) return;
    try {
      const res = await fetch('/api/organization/members', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: 'Member removed.' });
        fetchMembers();
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to remove member.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    try {
      const res = await fetch('/api/organization/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, role: newRole, organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({ type: 'success', message: 'Role updated.' });
        fetchMembers();
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to update role.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    }
  };

  const handleRenameSave = async () => {
    if (editName === null || !org || editName.trim() === org.name) {
      setEditName(null);
      return;
    }
    setSavingName(true);
    setNotification(null);
    try {
      const res = await fetch('/api/organization', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim(), organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrg(data.organization);
        setEditName(null);
        setNotification({ type: 'success', message: 'Organization name updated.' });
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to update name.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleDeleteOrganization = async () => {
    try {
      const res = await fetch('/api/organization', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/');
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to delete organization.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    }
  };

  const handleLinkSubscription = async () => {
    if (!linkSubId.trim()) return;
    setLinking(true);
    setNotification(null);
    try {
      const res = await fetch('/api/organization/link-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          stripeSubscriptionId: linkSubId.trim(),
          ...(linkCustId.trim() ? { stripeCustomerId: linkCustId.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrg(data.organization);
        setLinkSubId('');
        setLinkCustId('');
        setNotification({ type: 'success', message: 'Subscription linked successfully.' });
      } else {
        setNotification({ type: 'error', message: data.error || 'Failed to link subscription.' });
      }
    } catch {
      setNotification({ type: 'error', message: 'Something went wrong.' });
    } finally {
      setLinking(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded" />
        </div>
      </main>
    );
  }

  if (!org) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-red-600 dark:text-red-400">Failed to load organization data.</p>
      </main>
    );
  }

  const hasSubscription = !!org.stripeSubscriptionId;
  const isActive = org.billingStatus === 'active';
  const isGracePeriod = org.billingStatus === 'grace_period';
  const isPastDue = org.billingStatus === 'past_due';
  const isCanceled = org.billingStatus === 'canceled';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        {org.name} — Settings
      </h1>

      {notification && (
        <div className={`mb-6 px-4 py-3 rounded-lg text-sm ${
          notification.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Organization Name Card */}
      {role === 'owner' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Organization Name</h2>
          {editName !== null ? (
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                maxLength={100}
                className="flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
                disabled={savingName}
              />
              <button
                onClick={handleRenameSave}
                disabled={savingName || !editName.trim() || editName.trim() === org.name}
                className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {savingName ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={() => setEditName(null)}
                disabled={savingName}
                className="px-4 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-gray-900 dark:text-white font-medium">{org.name}</p>
              <button
                onClick={() => setEditName(org.name)}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors"
              >
                Rename
              </button>
            </div>
          )}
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

      {/* Members Card */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Members ({members.length}/{org.seatCount})
        </h2>
        <div className="space-y-3 mb-4">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between py-2 px-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {member.user.first_name} {member.user.last_name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{member.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {member.role === 'owner' ? (
                  <span className="text-xs font-medium text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 rounded-full">Owner</span>
                ) : (
                  <>
                    {role === 'owner' && (
                      <select
                        value={member.role}
                        onChange={(e) => handleChangeRole(member.id, e.target.value)}
                        className="text-xs border border-gray-300 dark:border-gray-600 rounded px-1.5 py-0.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                      </select>
                    )}
                    {!isOwnerOrAdmin && (
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full capitalize">{member.role}</span>
                    )}
                    {isOwnerOrAdmin && (
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        className="text-xs text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                      >
                        Remove
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {isOwnerOrAdmin && (
          <div className="flex items-end gap-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div className="flex-1">
              <label htmlFor="inviteEmail" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Email address</label>
              <input
                id="inviteEmail"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            {role === 'owner' && (
              <div>
                <label htmlFor="inviteRole" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Role</label>
                <select
                  id="inviteRole"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            )}
            <button
              onClick={handleInviteMember}
              disabled={inviting || !inviteEmail.trim()}
              className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {inviting ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        )}
      </div>

      {/* Seats Card — only for owner with active subscription */}
      {role === 'owner' && hasSubscription && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Seats</h2>
          <div className="flex items-center gap-6 mb-4">
            <div>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">{org.seatCount}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {org.seatCount === 1 ? 'seat' : 'seats'} on current plan
              </p>
            </div>
            {!org.seatLimitBypass && (
              <div>
                <p className={`text-3xl font-bold ${totalMediaAccounts >= org.seatCount ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
                  {totalMediaAccounts}/{org.seatCount}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  connected accounts used
                </p>
              </div>
            )}
            {org.seatLimitBypass && (
              <div>
                <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                  Unlimited accounts (custom plan)
                </p>
              </div>
            )}
          </div>
          {org.seatsPendingNextCycle && (
            <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
              Changing to <span className="font-semibold">{org.seatsPendingNextCycle}</span>{' '}
              {org.seatsPendingNextCycle === 1 ? 'seat' : 'seats'} next billing cycle.
            </p>
          )}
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
                disabled={previewLoading || saving || editSeats === org.seatCount}
                className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {previewLoading ? 'Checking...' : 'Save'}
              </button>
              <button
                onClick={() => { setEditSeats(null); setSeatPreview(null); }}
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
              Change seat count
            </button>
          )}
        </div>
      )}

      {/* Billing Actions Card — only for owner */}
      {role === 'owner' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Billing</h2>
          {!hasSubscription && (
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Subscribe to activate your organization.
              </p>
              <div className="flex items-end gap-3 mb-4">
                <div>
                  <label htmlFor="checkoutSeats" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Number of seats</label>
                  <input
                    id="checkoutSeats"
                    type="number"
                    min={1}
                    max={500}
                    value={checkoutSeats}
                    onChange={(e) => setCheckoutSeats(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-24 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {checkoutLoading ? 'Redirecting to Stripe...' : 'Subscribe with Stripe'}
                </button>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Already have a Stripe subscription? Link it to this organization.
                </p>
                <div className="space-y-2 mb-3">
                  <div>
                    <label htmlFor="linkSubId" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Subscription ID (sub_...)</label>
                    <input
                      id="linkSubId"
                      type="text"
                      value={linkSubId}
                      onChange={(e) => setLinkSubId(e.target.value)}
                      placeholder="sub_xxxxxxxxxxxxx"
                      className="w-full px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="linkCustId" className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Customer ID (cus_...) — optional</label>
                    <input
                      id="linkCustId"
                      type="text"
                      value={linkCustId}
                      onChange={(e) => setLinkCustId(e.target.value)}
                      placeholder="cus_xxxxxxxxxxxxx"
                      className="w-full px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
                <button
                  onClick={handleLinkSubscription}
                  disabled={linking || !linkSubId.trim()}
                  className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {linking ? 'Linking...' : 'Link Subscription'}
                </button>
              </div>
            </div>
          )}
          {hasSubscription && isActive && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Your subscription is active. Manage your billing below.</p>
              <button
                onClick={handleCancel}
                disabled={cancelLoading}
                className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {cancelLoading ? 'Canceling...' : 'Cancel Subscription'}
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
                {checkoutLoading ? 'Redirecting...' : 'Update Payment Method'}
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
                {checkoutLoading ? 'Redirecting to Stripe...' : 'Resubscribe'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Danger Zone — only for owner */}
      {role === 'owner' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-red-200 dark:border-red-800 p-6 mt-6">
          <h2 className="text-lg font-semibold text-red-600 dark:text-red-400 mb-2">Danger Zone</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Deleting the organization is permanent and cannot be undone. All workspaces, accounts, and data will be removed.
          </p>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            Delete Organization
          </button>
        </div>
      )}

      {seatPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Confirm Seat Change</h3>
            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Current seats</span>
                <span className="font-medium text-gray-900 dark:text-white">{seatPreview.currentSeats}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">New seats</span>
                <span className="font-medium text-gray-900 dark:text-white">{seatPreview.newSeats}</span>
              </div>
              <hr className="border-gray-200 dark:border-gray-700" />
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  {seatPreview.isCredit ? 'Credit applied to account' : 'Prorated charge due now'}
                </span>
                <span className={`font-semibold ${seatPreview.isCredit ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
                  {seatPreview.isCredit ? '-' : ''}{seatPreview.formattedAmount}
                </span>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setSeatPreview(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSeatUpdate}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Updating...' : 'Confirm & Pay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {org && (
        <DeleteOrganizationModal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDeleteOrganization}
          organizationName={org.name}
        />
      )}
    </main>
  );
}
