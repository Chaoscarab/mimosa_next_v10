'use client';

import { useEffect, useState, useRef } from 'react';
import { useSocket } from '@/lib/socket/SocketProvider';

/** Shape of every inbound event from the worker server. */
export interface WorkerEvent {
  id: string;          // element/resource ID this event targets
  type: string;        // e.g. "status", "progress", "error", "result"
  data: unknown;       // arbitrary payload
  workspaceId: string;
}

// ── Per-element hook ────────────────────────────────────

/**
 * Subscribe a single element to its worker events.
 *
 * On mount:
 *   1. Emits `worker:request` with `{ id }` so the server sends back
 *      the current state for this element.
 *   2. Listens for `worker:event` and updates local state whenever
 *      `payload.id` matches.
 *
 * Returns the latest event payload, or `undefined` until the first
 * response arrives.
 *
 * Usage:
 *   const event = useWorkerEvent('worker_abc123');
 *   if (event?.type === 'status') { ... }
 */
export function useWorkerEvent(elementId: string): WorkerEvent | undefined {
  const socket = useSocket();
  const [event, setEvent] = useState<WorkerEvent | undefined>();

  useEffect(() => {
    if (!socket) return;

    // Request initial state for this element
    socket.emit('worker:request', { id: elementId });

    const handler = (payload: WorkerEvent) => {
      if (payload.id === elementId) setEvent(payload);
    };

    socket.on('worker:event', handler);
    return () => { socket.off('worker:event', handler); };
  }, [socket, elementId]);

  return event;
}

// ── Page-level batch request ────────────────────────────

/**
 * Emit a single `worker:requestAll` with every element ID on the page.
 * Call once at the page/layout level so the server can send back all
 * initial states in one batch. Individual elements still use
 * `useWorkerEvent` to receive their own updates.
 *
 * Usage:
 *   useRequestAllWorkerStates(['worker_1', 'worker_2', 'worker_3']);
 */
export function useRequestAllWorkerStates(elementIds: string[]) {
  const socket = useSocket();
  const sentRef = useRef(false);

  useEffect(() => {
    if (!socket || !elementIds.length || sentRef.current) return;
    socket.emit('worker:requestAll', { ids: elementIds });
    sentRef.current = true;
  }, [socket, elementIds]);
}
