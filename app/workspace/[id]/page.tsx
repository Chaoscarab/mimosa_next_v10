'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { useSocket } from '@/lib/socket/SocketProvider';
import { useRequestAllWorkerStates } from '@/lib/redux/hooks/useWorkerEvent';
import type { WorkspaceSummary } from '@/global_actions/database/workspaceCRUD';
import AccountCard, { type AccountCardAccount } from './components/AccountCard';
import WorkspaceConnectAccountButton from './WorkspaceConnectAccountButton';
import DeleteAccountModal from './components/DeleteAccountModal';
import StopWorkerModal from './components/StopWorkerModal';

// ── page ─────────────────────────────────────────────────────────────────────

export default function WorkspacePage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const workspaceId = params.id as string;

  const socket = useSocket();

  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'accounts' | 'processes' | 'users'>('accounts');
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });

  // Modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<AccountCardAccount | null>(null);
  const [showStopModal, setShowStopModal] = useState(false);
  const [workerToStop, setWorkerToStop] = useState<{
    mediaAccountId: string;
    accountName: string;
    status?: string;
  } | null>(null);

  // Add user by friend code
  const [showAddUser, setShowAddUser] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [addUserLoading, setAddUserLoading] = useState(false);
  const [addUserError, setAddUserError] = useState('');

  // All media account IDs — used to batch-subscribe on load
  const mediaAccountIds = workspace?.mediaAccounts.map((a) => a.id) ?? [];
  useRequestAllWorkerStates(mediaAccountIds);

  // ── Workspace-level socket subscriptions ─────────────────────────────────
  useEffect(() => {
    if (!socket || !workspaceId) return;

    // Subscribe to workspace-level room so server sends workspace events
    socket.emit('worker:request', { id: workspaceId });

    const handleWorkspaceEvent = (payload: {
      id: string;
      type: string;
      data: unknown;
      workspaceId: string;
    }) => {
      if (payload.workspaceId !== workspaceId) return;
      // Workspace-scoped updates (e.g. account connected, workspace refresh)
      if (payload.type === 'account_connected' || payload.type === 'workspace_updated') {
        fetchWorkspace();
      }
    };

    socket.on('worker:event', handleWorkspaceEvent);
    return () => {
      socket.off('worker:event', handleWorkspaceEvent);
    };
  }, [socket, workspaceId]);

  // ── Auth guard & URL param handling ──────────────────────────────────────
  useEffect(() => {
    if (sessionStatus === 'loading') return;
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    const success = searchParams.get('success');
    const error = searchParams.get('error');
    const accountName = searchParams.get('account');
    const provider = searchParams.get('provider');
    const action = searchParams.get('action');

    if (success === 'true') {
      const accountInfo = accountName ?? provider ?? 'account';
      const verb = action === 'reconnected' ? 'reconnected' : 'connected';
      setNotification({
        type: 'success',
        message: `Successfully ${verb} ${accountInfo}! You can now use this account.`,
      });
    } else if (error) {
      const msgs: Record<string, string> = {
        exchange_failed: 'Authentication failed during token exchange. Please try again.',
        account_creation_failed: 'Failed to create account record. Contact support if this persists.',
        invalid_request: 'Invalid authentication request. Please try again.',
        access_denied: 'Access was denied. Please grant permissions and try again.',
        timeout: 'Connection timed out. Check your network and try again.',
      };
      setNotification({
        type: 'error',
        message: msgs[error] ?? 'Failed to connect account. Please try again.',
      });
    }

    if (success || error) {
      const url = new URL(window.location.href);
      ['success', 'error', 'account', 'provider', 'action'].forEach((k) =>
        url.searchParams.delete(k),
      );
      window.history.replaceState({}, '', url.toString());
    }

    fetchWorkspace();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, sessionStatus, router, searchParams, workspaceId]);

  // Auto-dismiss notification
  useEffect(() => {
    if (!notification.type) return;
    const t = setTimeout(() => setNotification({ type: null, message: '' }), 10_000);
    return () => clearTimeout(t);
  }, [notification]);

  // ── Data fetching ─────────────────────────────────────────────────────────
  const fetchWorkspace = useCallback(async () => {
    try {
      const res = await fetch('/api/workspaces');
      if (res.ok) {
        const data = await res.json();
        const found = (data.workspaces as WorkspaceSummary[]).find((w) => w.id === workspaceId);
        if (found) {
          setWorkspace(found);
        } else {
          setNotification({ type: 'error', message: 'Workspace not found or access denied.' });
          router.push('/');
        }
      }
    } catch {
      setNotification({ type: 'error', message: 'Failed to load workspace. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, [workspaceId, router]);

  // ── Account actions ───────────────────────────────────────────────────────
  const handleReconnectAccount = async (account: AccountCardAccount) => {
    try {
      setLoading(true);
      const res = await fetch('/api/unipile/hosted-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'reconnect',
          providers: [account.provider],
          workspaceId,
          reconnectAccountId: account.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        throw new Error('Failed to get auth URL');
      }
    } catch {
      setNotification({
        type: 'error',
        message: `Failed to reconnect ${account.name ?? account.provider}. Please try again.`,
      });
      setLoading(false);
    }
  };

  const handleDeleteAccount = (account: AccountCardAccount) => {
    setAccountToDelete(account);
    setShowDeleteModal(true);
  };

  const confirmDeleteAccount = async () => {
    if (!accountToDelete) return;
    const res = await fetch(`/api/accounts/${accountToDelete.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unipileAccountId: accountToDelete.providerId ?? accountToDelete.id,
        workspaceId,
      }),
    });
    const result = await res.json();
    if (result.success) {
      setNotification({
        type: 'success',
        message: `Deleted ${accountToDelete.name ?? accountToDelete.provider} and ${result.deletedCounts?.posts ?? 0} posts.`,
      });
      await fetchWorkspace();
    } else {
      throw new Error(result.error ?? 'Failed to delete account');
    }
  };

  const handleStopRequest = useCallback(
    (mediaAccountId: string, accountName: string, status?: string) => {
      setWorkerToStop({ mediaAccountId, accountName, status });
      setShowStopModal(true);
    },
    [],
  );

  const confirmStopWorker = useCallback(() => {
    if (workerToStop && socket?.connected) {
      socket.emit('stop_worker', { mediaAccountId: workerToStop.mediaAccountId });
    }
    setShowStopModal(false);
    setWorkerToStop(null);
  }, [workerToStop, socket]);

  // ── Render guards ─────────────────────────────────────────────────────────
  if (sessionStatus === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session) return null;

  const allAccounts = workspace?.mediaAccounts ?? [];
  const connectedAccounts = allAccounts.filter((a) => a.status === 'connected');
  const accountsNeedingAttention = allAccounts.filter((a) => a.status !== 'connected');

  // ── UI ────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      {/* Notification banner */}
      {notification.type && (
        <div
          className={`border-b ${
            notification.type === 'success'
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {notification.type === 'success' ? (
                <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <p className={`text-sm font-medium ${notification.type === 'success' ? 'text-green-800 dark:text-green-200' : 'text-red-800 dark:text-red-200'}`}>
                {notification.message}
              </p>
            </div>
            <button
              onClick={() => setNotification({ type: null, message: '' })}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {!workspace ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400">
              Workspace not found or you don&apos;t have access.
            </p>
          </div>
        ) : (
          <>
            {/* Page header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {workspace.name}
              </h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Manage accounts, members, and processes for this workspace
              </p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                {
                  label: 'Total Accounts',
                  value: allAccounts.length,
                  icon: (
                    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                    </svg>
                  ),
                  bg: 'bg-blue-100 dark:bg-blue-900/20',
                },
                {
                  label: 'Connected',
                  value: connectedAccounts.length,
                  icon: (
                    <svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ),
                  bg: 'bg-green-100 dark:bg-green-900/20',
                },
                {
                  label: 'Need Attention',
                  value: accountsNeedingAttention.length,
                  icon: (
                    <svg className="w-5 h-5 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  ),
                  bg: 'bg-yellow-100 dark:bg-yellow-900/20',
                },
                {
                  label: 'Team Members',
                  value: (workspace.users?.length ?? 0) + 1,
                  icon: (
                    <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197" />
                    </svg>
                  ),
                  bg: 'bg-purple-100 dark:bg-purple-900/20',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 flex items-center space-x-3"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${stat.bg}`}>
                    {stat.icon}
                  </div>
                  <div>
                    <p className="text-xl font-semibold text-gray-900 dark:text-white">{stat.value}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tab bar */}
            <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
              <nav className="flex gap-1 px-1">
                {(
                  [
                    {
                      key: 'accounts',
                      label: `Accounts (${allAccounts.length})`,
                      icon: (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      ),
                    },
                    {
                      key: 'processes',
                      label: `Processes (${allAccounts.length})`,
                      icon: (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                      ),
                    },
                    {
                      key: 'users',
                      label: `Team (${(workspace.users?.length ?? 0) + 1})`,
                      icon: (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      ),
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-all ${
                      activeTab === tab.key
                        ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20'
                        : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {tab.icon}
                    </svg>
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* ── Accounts tab ──────────────────────────────────────────────── */}
            {activeTab === 'accounts' && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                {/* Column header */}
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Workspace Accounts
                  </h3>
                  <WorkspaceConnectAccountButton
                    provider="LINKEDIN"
                    compact
                    workspace={{ id: workspace.id, name: workspace.name }}
                    onConnect={fetchWorkspace}
                  />
                </div>

                {/* Attention banner */}
                {accountsNeedingAttention.length > 0 && (
                  <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start space-x-3">
                    <svg className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      {accountsNeedingAttention.length} account{accountsNeedingAttention.length !== 1 ? 's' : ''}{' '}
                      need{accountsNeedingAttention.length === 1 ? 's' : ''} attention — expand to reconnect.
                    </p>
                  </div>
                )}

                {/* Account list */}
                {allAccounts.length > 0 ? (
                  <div className="space-y-2">
                    {allAccounts.map((account) => (
                      <AccountCard
                        key={account.id}
                        account={account}
                        workspace={{ id: workspace.id, name: workspace.name }}
                        onReconnect={handleReconnectAccount}
                        onDelete={handleDeleteAccount}
                        onStopRequest={handleStopRequest}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <div className="w-14 h-14 mx-auto bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                      <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      No accounts connected yet
                    </p>
                    <WorkspaceConnectAccountButton
                      provider="LINKEDIN"
                      workspace={{ id: workspace.id, name: workspace.name }}
                      onConnect={fetchWorkspace}
                    />
                  </div>
                )}
              </div>
            )}

            {/* ── Processes tab ─────────────────────────────────────────────── */}
            {activeTab === 'processes' && (
              <div className="space-y-3">
                {allAccounts.length > 0 ? (
                  allAccounts.map((account) => (
                    <AccountCard
                      key={account.id}
                      account={account}
                      workspace={{ id: workspace.id, name: workspace.name }}
                      onReconnect={handleReconnectAccount}
                      onDelete={handleDeleteAccount}
                      onStopRequest={handleStopRequest}
                      defaultExpanded
                      showProcesses
                    />
                  ))
                ) : (
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 text-center py-12">
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      No accounts to show processes for
                    </p>
                    <WorkspaceConnectAccountButton
                      provider="LINKEDIN"
                      workspace={{ id: workspace.id, name: workspace.name }}
                      onConnect={fetchWorkspace}
                    />
                  </div>
                )}
              </div>
            )}

            {/* ── Users tab ─────────────────────────────────────────────────── */}
            {activeTab === 'users' && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                    Team Members
                  </h3>
                  <button
                    onClick={() => { setShowAddUser((prev) => !prev); setAddUserError(''); }}
                    className="text-xs font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                  >
                    {showAddUser ? 'Cancel' : '+ Add User'}
                  </button>
                </div>

                {/* Add user by friend code */}
                {showAddUser && (
                  <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const code = friendCodeInput.trim();
                        if (!code) return;
                        setAddUserLoading(true);
                        setAddUserError('');
                        try {
                          const res = await fetch('/api/workspaces/add-member', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ workspaceId, friendCode: code }),
                          });
                          const data = await res.json();
                          if (!res.ok) {
                            setAddUserError(data.error || 'Failed to add user');
                          } else {
                            setFriendCodeInput('');
                            setShowAddUser(false);
                            await fetchWorkspace();
                            setNotification({ type: 'success', message: 'User added to workspace' });
                          }
                        } catch {
                          setAddUserError('Failed to add user');
                        } finally {
                          setAddUserLoading(false);
                        }
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={friendCodeInput}
                        onChange={(e) => setFriendCodeInput(e.target.value)}
                        placeholder="Enter user code"
                        className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        maxLength={20}
                      />
                      <button
                        type="submit"
                        disabled={addUserLoading || !friendCodeInput.trim()}
                        className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {addUserLoading ? 'Adding…' : 'Add'}
                      </button>
                    </form>
                    {addUserError && (
                      <p className="mt-2 text-xs text-red-600 dark:text-red-400">{addUserError}</p>
                    )}
                  </div>
                )}

                {/* Owner */}
                <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-2">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                    {workspace.owner.first_name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {workspace.owner.first_name} {workspace.owner.last_name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Owner</p>
                  </div>
                </div>

                {/* Other members */}
                {(workspace.users ?? []).map((u) => (
                  <div key={u.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-2">
                    <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                      {u.first_name?.[0] ?? '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {u.first_name} {u.last_name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Member</p>
                    </div>
                  </div>
                ))}

                {(workspace.users ?? []).length === 0 && (
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
                    No additional members yet
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <DeleteAccountModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setAccountToDelete(null);
        }}
        onConfirm={confirmDeleteAccount}
        accountName={accountToDelete?.name ?? accountToDelete?.provider ?? 'Account'}
      />

      <StopWorkerModal
        isOpen={showStopModal}
        onClose={() => {
          setShowStopModal(false);
          setWorkerToStop(null);
        }}
        onConfirm={confirmStopWorker}
        accountName={workerToStop?.accountName ?? 'Account'}
        workerStatus={workerToStop?.status}
      />
    </div>
  );
}
