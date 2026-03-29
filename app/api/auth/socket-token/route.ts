import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { getServerSession } from 'next-auth/next';
import type { Session } from 'next-auth';
import { authOptions } from '@/auth';

const TOKEN_EXPIRY_SECONDS = 24 * 60 * 60; // 24 hours

export async function POST() {
  try {
    // Verify the user has an active NextAuth session
    const session = (await getServerSession(authOptions)) as Session | null;

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error('JWT_SECRET not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const now = Math.floor(Date.now() / 1000);

    // Token includes userId and permissions for socket access
    // The services server resolves workspace access from DB + X-Workspace-Id header
    const token = jwt.sign(
      {
        userId: session.user.id,
        permissions: ['process_status', 'worker_control'],
        iat: now,
        exp: now + TOKEN_EXPIRY_SECONDS,
      },
      jwtSecret
    );

    return NextResponse.json({
      token,
      expiresAt: (now + TOKEN_EXPIRY_SECONDS) * 1000, // ms for client-side comparison
    });

  } catch (error) {
    console.error('Error generating socket token:', error);
    return NextResponse.json(
      { error: 'Failed to generate token' },
      { status: 500 }
    );
  }
}
