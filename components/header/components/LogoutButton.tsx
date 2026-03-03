'use client';

import { logout } from "@/global_actions/auth/auth";

export default function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white text-xs sm:text-sm px-2 py-1"
      >
        Sign Out
      </button>
    </form>
  );
}