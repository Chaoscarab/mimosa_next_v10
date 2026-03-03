'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Socket } from 'socket.io-client';
import type { InviteTestResponse } from '../types';

// ── Socket event name (v10 contract) ────────────────────────────────────────
// Emit:  action:submit  { mediaAccountId, type: 'invite_test', data: { uuid, workspaceId, userId } }
// Recv:  worker:event   { id: mediaAccountId, type: 'invite_test_response', data: InviteTestResponse }

interface InviteTestFormProps {
  socket: Socket | null;
  mediaAccountId: string;
  workspaceId: string;
}

export default function InviteTestForm({
  socket,
  mediaAccountId,
  workspaceId,
}: InviteTestFormProps) {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responses, setResponses] = useState<InviteTestResponse[]>([]);

  // ── Listen for invite_test_response via the shared worker:event channel ──
  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { id: string; type: string; data: unknown }) => {
      if (payload.id !== mediaAccountId) return;
      if (payload.type !== 'invite_test_response') return;

      const response = payload.data as InviteTestResponse;
      setResponses((prev) => {
        const idx = prev.findIndex((r) => r.uuid === response.uuid);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = response;
          return next;
        }
        return [...prev, response];
      });
      setLoading(false);
    };

    socket.on('worker:event', handler);
    return () => { socket.off('worker:event', handler); };
  }, [socket, mediaAccountId]);

  const handleSend = useCallback(() => {
    setError(null);

    if (!userId.trim()) {
      setError('User ID is required.');
      return;
    }
    if (!socket?.connected) {
      setError('Socket not connected — please wait and retry.');
      return;
    }

    const uuid = `invitetest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // v10 socket contract: action:submit envelope
    socket.emit('action:submit', {
      mediaAccountId,
      type: 'invite_test',
      data: { uuid, workspaceId, userId: userId.trim() },
    });

    // Optimistic pending entry
    setResponses((prev) => [...prev, { uuid, status: 'pending', results: { message: 'Waiting for response…' } }]);
    setLoading(true);
  }, [socket, mediaAccountId, workspaceId, userId]);

  const socketStatus = socket?.connected ? 'Connected' : 'Disconnected';

  return (
    <div className="mb-6 p-4 border-2 border-blue-500 rounded-lg bg-blue-50 dark:bg-blue-900/10">
      <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide mb-3">
        Test LinkedIn Invite (Socket)
      </h3>

      {/* Socket status */}
      <div className="mb-4 p-3 bg-white dark:bg-gray-800 rounded border border-blue-200 dark:border-blue-700">
        <div className="flex items-center space-x-2 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-green-500' : 'bg-red-500'}`}
          />
          <span className="text-gray-600 dark:text-gray-400">Socket: {socketStatus}</span>
          <span className="text-gray-400">•</span>
          <span className="text-gray-500 dark:text-gray-400 font-mono truncate">{mediaAccountId}</span>
        </div>
      </div>

      {/* Workspace ID (read-only) */}
      <div className="mb-3 space-y-1">
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Workspace ID
        </label>
        <input
          type="text"
          value={workspaceId}
          readOnly
          className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded-md text-xs bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 cursor-not-allowed"
        />
      </div>

      {/* User ID */}
      <div className="mb-4 space-y-1">
        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Target User ID <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="Enter target user ID…"
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors"
        />
      </div>

      {/* Send button */}
      <button
        type="button"
        onClick={handleSend}
        disabled={loading || !socket?.connected}
        className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Waiting…' : 'Send Test Invite'}
      </button>

      {/* Error */}
      {error && (
        <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Responses */}
      {responses.length > 0 && (
        <div className="mt-4 border border-blue-200 dark:border-blue-700 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-blue-100 dark:bg-blue-900/30">
            <span className="text-xs font-medium text-blue-700 dark:text-blue-300">
              Responses ({responses.length})
            </span>
            <button
              type="button"
              onClick={() => setResponses([])}
              className="text-xs text-blue-500 hover:text-blue-700 dark:hover:text-blue-200 transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="space-y-2 p-3 max-h-64 overflow-y-auto">
            {responses.map((r) => (
              <div
                key={r.uuid}
                className={`p-2 rounded text-xs border ${
                  r.status === 'pending'
                    ? 'border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-700'
                    : r.status === 'success'
                    ? 'border-green-300 bg-green-50 dark:bg-green-900/20 dark:border-green-700'
                    : 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium font-mono text-gray-700 dark:text-gray-300 truncate">{r.uuid}</span>
                  <span className={`font-medium capitalize ml-2 ${
                    r.status === 'pending' ? 'text-yellow-600 dark:text-yellow-400'
                    : r.status === 'success' ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                  }`}>
                    {r.status}
                  </span>
                </div>
                <pre className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap break-all text-xs">
                  {JSON.stringify(r.results, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
