'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from '@/lib/socket/SocketProvider';
import { useWorkerEvent } from '@/lib/redux/hooks/useWorkerEvent';
import WorkerControls from './WorkerControls';
import AddActionForm from './addActionForm';
import ProcessesPanel from './ProcessesPanel';
import VoiceContextForm from './addActionForm/sections/VoiceContextForm';
import { getVoiceContext } from '@/global_actions/database/voiceContextCRUD';
import type { ActionSubmitResult } from './addActionForm/types';

// ── Provider logos ───────────────────────────────────────────────────────────

const providerLogos: Record<string, React.ReactElement> = {
  LINKEDIN: (
    <svg className="w-5 h-5" fill="#0077B5" viewBox="0 0 24 24">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  ),
  TWITTER: (
    <svg className="w-5 h-5" fill="#1DA1F2" viewBox="0 0 24 24">
      <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
    </svg>
  ),
  FACEBOOK: (
    <svg className="w-5 h-5" fill="#1877F2" viewBox="0 0 24 24">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  ),
  INSTAGRAM: (
    <svg className="w-5 h-5" fill="#E4405F" viewBox="0 0 24 24">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  ),
};

// ── Types ────────────────────────────────────────────────────────────────────

export interface AccountCardAccount {
  id: string;
  provider: string;
  providerId: string;
  name?: string | null;
  status: string;
  processUrl?: string | null;
}

interface LogEntry {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
}

interface AccountCardProps {
  account: AccountCardAccount;
  workspace: { id: string; name: string };
  onReconnect: (account: AccountCardAccount) => void;
  onDelete: (account: AccountCardAccount) => void;
  onStopRequest: (mediaAccountId: string, accountName: string, status?: string) => void;
  /** Start the card pre-expanded (e.g. in the Processes tab). Default false. */
  defaultExpanded?: boolean;
  /** Show the full processes two-column panel instead of simple log. */
  showProcesses?: boolean;
}

// ── Status helpers ───────────────────────────────────────────────────────────

const accountStatusConfig: Record<string, { label: string; color: string; showReconnect: boolean }> = {
  connected: {
    label: 'Connected',
    color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    showReconnect: false,
  },
  disconnected: {
    label: 'Disconnected',
    color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    showReconnect: true,
  },
  expired: {
    label: 'Expired',
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
    showReconnect: true,
  },
  pending: {
    label: 'Pending',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    showReconnect: false,
  },
  error: {
    label: 'Error',
    color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    showReconnect: true,
  },
};

const workerStatusConfig: Record<string, { label: string; color: string }> = {
  running: { label: 'Running', color: 'text-green-600 dark:text-green-400' },
  idle: { label: 'Idle', color: 'text-blue-600 dark:text-blue-400' },
  paused: { label: 'Paused', color: 'text-yellow-600 dark:text-yellow-400' },
  'process shutdown': { label: 'Stopped', color: 'text-gray-500 dark:text-gray-400' },
  shutting_down: { label: 'Shutting down', color: 'text-orange-600 dark:text-orange-400' },
};

const logTypeColors: Record<string, string> = {
  success: 'text-green-600 dark:text-green-400',
  error: 'text-red-600 dark:text-red-400',
  warning: 'text-yellow-600 dark:text-yellow-400',
  info: 'text-blue-600 dark:text-blue-400',
};

// ── Component ────────────────────────────────────────────────────────────────

export default function AccountCard({
  account,
  workspace,
  onReconnect,
  onDelete,
  onStopRequest,
  defaultExpanded = false,
  showProcesses = false,
}: AccountCardProps) {
  const socket = useSocket();
  const event = useWorkerEvent(account.id);

  const [expanded, setExpanded] = useState(defaultExpanded);
  const [workerStatus, setWorkerStatus] = useState<string | undefined>(undefined);
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);
  const [showAddAction, setShowAddAction] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [hasVoiceProfile, setHasVoiceProfile] = useState(false);
  const notificationsSeeded = useRef(false);

  // ── Check if voice profile exists ──────────────────────────────────────────
  useEffect(() => {
    getVoiceContext(account.id).then(({ result }) => {
      setHasVoiceProfile(!!(result?.styleSummary || result?.textSample1));
    });
  }, [account.id]);

  const accountStatus = account.status || 'connected';
  const statusCfg = accountStatusConfig[accountStatus] ?? accountStatusConfig.connected;

  // ── Re-fetch worker state when expanded ────────────────────────────────────
  useEffect(() => {
    if (expanded && socket?.connected) {
      socket.emit('worker:request', { id: account.id });
    }
  }, [expanded, socket, account.id]);

  // ── React to worker:event updates ──────────────────────────────────────────
  useEffect(() => {
    if (!event) return;
    const { type, data } = event;

    const addLog = (message: string, logType: LogEntry['type'] = 'info') => {
      const serverTs = (event as unknown as Record<string, unknown>)?.timestamp;
      const ts = typeof serverTs === 'string' ? new Date(serverTs) : new Date();
      setLogEntries((prev) => [
        { id: `${Date.now()}_${Math.random()}`, message, type: logType, timestamp: ts },
        ...prev.slice(0, 99),
      ]);
    };

    if (type === 'status') {
      const status = (data as { status?: string })?.status;
      if (status) {
        setWorkerStatus(status);
        addLog(`Worker status: ${status}`, 'info');
      }
    } else if (type === 'worker_started') {
      setWorkerStatus('running');
      addLog('Worker started', 'success');
    } else if (type === 'worker_stopped') {
      setWorkerStatus('process shutdown');
      addLog('Worker stopped', 'warning');
    } else if (type === 'worker_paused') {
      setWorkerStatus('paused');
      addLog((data as { message?: string })?.message ?? 'Worker paused', 'info');
    } else if (type === 'worker_resumed') {
      setWorkerStatus('idle');
      addLog((data as { message?: string })?.message ?? 'Worker resumed', 'success');
    } else if (type === 'notification') {
      addLog(
        (data as { message?: string; notification?: string })?.message ??
          (data as { notification?: string })?.notification ??
          JSON.stringify(data),
        ((data as { type?: LogEntry['type'] })?.type as LogEntry['type']) ?? 'info',
      );
    } else if (type === 'error') {
      addLog((data as { message?: string })?.message ?? 'An error occurred', 'error');
    } else if (type === 'account_activity_response' && !notificationsSeeded.current) {
      const activityData = data as { notifications?: { id: number; message: string; type: string; updated_at: string }[] };
      if (activityData.notifications && activityData.notifications.length > 0) {
        notificationsSeeded.current = true;
        const persistedEntries: LogEntry[] = activityData.notifications.map((n) => ({
          id: `persisted_${n.id}`,
          message: n.message,
          type: (n.type === 'Error' ? 'error' : 'info') as LogEntry['type'],
          timestamp: new Date(
            n.updated_at.includes('T') ? n.updated_at : n.updated_at.replace(' ', 'T') + 'Z'
          ),
        }));
        setLogEntries((prev) => [...prev, ...persistedEntries].slice(0, 100));
      }
    }
  }, [event]);

  // ── Socket commands ────────────────────────────────────────────────────────
  const emitWorker = useCallback(
    (eventName: string) => {
      if (socket?.connected) {
        socket.emit(eventName, { mediaAccountId: account.id });
      }
    },
    [socket, account.id],
  );

  const handleStart = useCallback(() => emitWorker('start_worker'), [emitWorker]);
  const handlePause = useCallback(() => emitWorker('pause_worker'), [emitWorker]);
  const handleResume = useCallback(() => emitWorker('resume_worker'), [emitWorker]);
  const handleStop = useCallback(() => {
    onStopRequest(account.id, account.name ?? account.provider, workerStatus);
  }, [account.id, account.name, account.provider, workerStatus, onStopRequest]);

  const workerCfg = workerStatus ? workerStatusConfig[workerStatus] : null;
  const socketConnected = !!socket?.connected;

  return (
    <div className="bg-gray-50 dark:bg-gray-700/60 rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
      {/* ── Row header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between p-3 gap-3">
        {/* Left: logo + name + status text + calibrate voice */}
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <div className="flex-shrink-0">
            {providerLogos[account.provider] ?? (
              <div className="w-5 h-5 rounded-full bg-gray-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 dark:text-white truncate text-sm">
              {account.name ?? `${account.provider} Account`}
            </p>
            <div className="flex items-center space-x-1.5 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{account.provider}</span>
              {workerCfg && (
                <>
                  <span className="text-gray-400">•</span>
                  <span className={`font-medium ${workerCfg.color}`}>{workerCfg.label}</span>
                </>
              )}
              {!socketConnected && (
                <>
                  <span className="text-gray-400">•</span>
                  <span className="text-amber-500 dark:text-amber-400">Connecting…</span>
                </>
              )}
            </div>
          </div>

          {/* Calibrate Voice button */}
          <button
            onClick={(e) => { e.stopPropagation(); setShowVoiceModal(true); }}
            className="flex items-center space-x-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-sm active:bg-indigo-200 dark:active:bg-indigo-900/70 transition-all cursor-pointer flex-shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Calibrate Voice</span>
            {hasVoiceProfile ? (
              <svg className="w-3.5 h-3.5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <div className="w-3 h-3 rounded-full border-2 border-gray-300 dark:border-gray-500" />
            )}
          </button>
        </div>

        {/* Right: status badge + expand arrow */}
        <div className="flex items-center space-x-2 flex-shrink-0">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusCfg.color}`}>
            {statusCfg.label}
          </span>

          {/* Expand / collapse chevron */}
          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
            aria-label={expanded ? 'Collapse details' : 'Expand details'}
          >
            <svg
              className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Expanded panel ─────────────────────────────────────────────────── */}
      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800">
          {/* Worker controls + action buttons */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              {/* Worker controls — shown when socket is up */}
              {socketConnected ? (
                <WorkerControls
                  mediaAccountId={account.id}
                  workerStatus={workerStatus}
                  onStart={handleStart}
                  onPause={handlePause}
                  onResume={handleResume}
                  onStop={handleStop}
                />
              ) : (
                <span className="text-xs text-gray-400 dark:text-gray-500 italic">
                  Waiting for socket…
                </span>
              )}

              {/* Add Action button */}
              <button
                type="button"
                onClick={() => setShowAddAction(true)}
                className="flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-md hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span>Add Action</span>
              </button>

              {/* Reconnect button when needed */}
              {statusCfg.showReconnect && (
                <button
                  onClick={() => onReconnect(account)}
                  className="flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Reconnect</span>
                </button>
              )}
            </div>

            {/* Delete */}
            <button
              onClick={() => onDelete(account)}
              className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors"
              title="Delete account"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>

          {/* Processes panel or simple log feed */}
          {showProcesses ? (
            <ProcessesPanel
              mediaAccountId={account.id}
              accountProvider={account.provider}
              workspaceId={workspace.id}
              logEntries={logEntries}
              workerEvent={event}
            />
          ) : (
            <div className="px-4 py-3">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Activity Log
              </p>
              {logEntries.length === 0 ? (
                <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                  No activity yet — events will appear here in real time.
                </p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  {logEntries.map((entry) => (
                    <div key={entry.id} className="flex items-start space-x-2 text-xs">
                      <span className="text-gray-400 dark:text-gray-500 tabular-nums shrink-0 mt-px">
                        {entry.timestamp.toLocaleTimeString()}
                      </span>
                      <span className={logTypeColors[entry.type] ?? 'text-gray-700 dark:text-gray-300'}>
                        {entry.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── AddActionForm modal — child of this card's expanded panel ── */}
          <AddActionForm
            isOpen={showAddAction}
            onClose={() => setShowAddAction(false)}
            onSubmit={(result: ActionSubmitResult) => {
              const logType = result.type === 'success' ? 'success' : 'error';
              setLogEntries((prev) => [
                {
                  id: `${Date.now()}_${Math.random()}`,
                  message: result.message,
                  type: logType,
                  timestamp: new Date(),
                },
                ...prev.slice(0, 99),
              ]);
            }}
            accountId={account.id}
            accountProvider={account.provider}
            workspaceId={workspace.id}
          />
        </div>
      )}

      {/* ── Voice Context Modal ──────────────────────────────────────────── */}
      {showVoiceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Calibrate Voice
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {account.provider} • {account.name ?? account.provider}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVoiceModal(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <VoiceContextForm
                socket={socket}
                mediaAccountId={account.id}
                workspaceId={workspace.id}
                onSaved={() => {
                  setHasVoiceProfile(true);
                  setShowVoiceModal(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
