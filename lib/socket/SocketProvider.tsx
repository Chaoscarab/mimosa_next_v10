'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppDispatch } from '@/lib/redux/hooks';
import {
  setConnected,
  setTokenExpiry,
  resetSocket,
} from '@/lib/redux/features/socketSlice';

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL ?? 'http://localhost:4000';

// ── Context ─────────────────────────────────────────────
const SocketContext = createContext<Socket | null>(null);

/** Access the shared Socket.IO instance from any child component. */
export function useSocket(): Socket | null {
  return useContext(SocketContext);
}

// ── Provider ────────────────────────────────────────────
/**
 * Mount once near the top of the *authenticated* layout tree.
 *
 * - Fetches a JWT from `/api/auth/socket-token`
 * - Opens a single Socket.IO connection to the worker server
 * - Provides the socket instance via React context
 * - Keeps `socket.connected` in sync with Redux (for status indicators)
 */
export function SocketProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const [socket, setSocket] = useState<Socket | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    let sock: Socket | null = null;

    (async () => {
      // 1. Fetch JWT
      try {
        const res = await fetch('/api/auth/socket-token', { method: 'POST' });
        if (!res.ok) {
          console.error('[socket] token fetch failed', res.status);
          return;
        }
        const { token, expiresAt } = await res.json();
        if (!mountedRef.current) return;
        dispatch(setTokenExpiry(expiresAt));

        // 2. Connect
        sock = io(WORKER_URL, {
          auth: { token },
          transports: ['websocket'],
          reconnectionAttempts: 10,
          reconnectionDelay: 2000,
        });

        sock.on('connect', () => {
          if (mountedRef.current) dispatch(setConnected(true));
        });

        sock.on('disconnect', () => {
          if (mountedRef.current) dispatch(setConnected(false));
        });

        sock.on('connect_error', (err) => {
          console.error('[socket] connection error', err.message);
        });

        // Expose socket to children via context state
        if (mountedRef.current) setSocket(sock);
      } catch (err) {
        console.error('[socket] setup error', err);
      }
    })();

    return () => {
      mountedRef.current = false;
      sock?.disconnect();
      setSocket(null);
      dispatch(resetSocket());
    };
  }, [dispatch]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}
