'use server'

import { auth } from "@/lib/auth-server";

interface AuthWrapperOptions {
  requireAdmin?: boolean;
}

type AuthContext = {
  userId: string;
  isAdmin: boolean;
};

const authFuncWrapper = async <T, R>(
  callback: (data: T, authContext: AuthContext) => Promise<R>,
  data: T,
  options?: AuthWrapperOptions
): Promise<{ result: R | null; error: string | null }> => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  if (options?.requireAdmin && !session.user.is_admin) {
    return { result: null, error: "Forbidden: Admin access required." };
  }

  try {
    const result = await callback(data, {
      userId: session.user.id,
      isAdmin: session.user.is_admin ?? false,
    });
    return { result, error: null };
  } catch (error) {
    return { result: null, error: error instanceof Error ? error.message : "Unknown error occurred" };
  }
};

export default authFuncWrapper;