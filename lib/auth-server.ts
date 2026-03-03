import { getServerSession, authOptions } from "../auth";
import { redirect } from "next/navigation";
import type { Session } from "next-auth";

export async function getServerSessionHelper() {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;
    return { session, error: null };
  } catch (error) {
    console.error('Auth error:', error);
    return { session: null, error: 'Authentication failed' };
  }
}

// For use in server actions and API routes
export async function auth() {
  const session = (await getServerSession(authOptions)) as Session | null;
  return session;
}

export async function requireAuth() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }
  return session;
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }
  if (!session.user.is_admin) {
    throw new Error('Forbidden: Admin access required.');
  }
  return session;
}