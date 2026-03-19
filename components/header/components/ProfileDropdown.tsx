'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { logout } from '@/global_actions/auth/auth';

interface ProfileDropdownProps {
  user: {
    id?: string;
    first_name?: string | null;
    last_name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export default function ProfileDropdown({ user }: ProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const [friendCode, setFriendCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch friend code when dropdown opens
  useEffect(() => {
    if (!open || friendCode !== null) return;

    (async () => {
      try {
        const res = await fetch('/api/user/friend-code');
        if (res.ok) {
          const data = await res.json();
          setFriendCode(data.friendCode);
        }
      } catch {
        // silently fail — user can retry
      }
    })();
  }, [open, friendCode]);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/user/friend-code', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setFriendCode(data.friendCode);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCopy = useCallback(() => {
    if (friendCode && friendCode !== '0') {
      navigator.clipboard.writeText(friendCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [friendCode]);

  return (
    <div ref={dropdownRef} className="relative">
      {/* Profile icon trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-full"
      >
        {user.image ? (
          <Image
            src={user.image}
            alt="Profile"
            width={28}
            height={28}
            className="rounded-full sm:w-8 sm:h-8"
          />
        ) : (
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-medium">
            {user.first_name?.[0] || user.email?.[0] || 'U'}
          </div>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50 py-2">
          {/* User info */}
          <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
            <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {user.first_name} {user.last_name}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {user.email}
            </p>
          </div>

          {/* Friend code section */}
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
              User Code
            </p>
            {friendCode === null ? (
              <div className="h-8 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />
            ) : friendCode === '0' ? (
              <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Generating…' : 'Generate User Code'}
              </button>
            ) : (
              <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 rounded-md px-3 py-1.5">
                <span className="text-sm font-mono font-medium text-gray-900 dark:text-white tracking-wider">
                  {friendCode}
                </span>
                <button
                  onClick={handleCopy}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors ml-2"
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            )}
          </div>

          {/* Organization link */}
          <div className="px-2 py-1 border-b border-gray-200 dark:border-gray-700">
            <Link
              href="/organization"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              Organization
            </Link>
          </div>

          {/* Sign out */}
          <div className="px-2 py-1">
            <form action={logout}>
              <button
                type="submit"
                className="w-full text-left px-2 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md transition-colors"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
