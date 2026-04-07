import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import type { Session } from 'next-auth';
import { authOptions } from '@/auth';
import { prisma } from '@/prisma';

// Environment variables for Unipile API
const UNIPILE_API_KEY = process.env.UNIPILE_API_KEY;
const UNIPILE_API_URL = process.env.UNIPILE_API_URL;

interface HostedAuthRequest {
  type: 'create' | 'reconnect';
  providers: string[];
  workspaceId: string;
  reconnectAccountId?: string; // Required for reconnect type
}

export async function POST(request: NextRequest) {
  try {
    const session = (await getServerSession(authOptions)) as Session | null;
    
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (!UNIPILE_API_KEY || !UNIPILE_API_URL) {
      console.error('Missing Unipile configuration');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const body: HostedAuthRequest = await request.json();
    const { type, providers, workspaceId, reconnectAccountId } = body;

    // Validate request
    if (!type || !providers || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required fields: type, providers, workspaceId' },
        { status: 400 }
      );
    }

    if (type === 'reconnect' && !reconnectAccountId) {
      return NextResponse.json(
        { error: 'reconnectAccountId is required for reconnect type' },
        { status: 400 }
      );
    }

    const workspaceAccess = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        OR: [
          { organization: { members: { some: { userId: session.user.id } } } },
          { users: { some: { id: session.user.id } } }
        ]
      },
      select: {
        id: true,
        organizationId: true,
        organization: {
          select: {
            seatCount: true,
            seatLimitBypass: true,
            workspaces: {
              select: {
                _count: { select: { mediaAccounts: true } },
              },
            },
          },
        },
      },
    });

    if (!workspaceAccess) {
      return NextResponse.json(
        { error: 'Forbidden: Access to workspace denied' },
        { status: 403 }
      );
    }

    // ── Seat-limit pre-check (create only, not reconnect) ─────────────────
    if (type === 'create' && !workspaceAccess.organization.seatLimitBypass) {
      const totalAccounts = workspaceAccess.organization.workspaces.reduce(
        (sum: number, ws: { _count: { mediaAccounts: number } }) => sum + ws._count.mediaAccounts,
        0,
      );
      if (totalAccounts >= workspaceAccess.organization.seatCount) {
        return NextResponse.json(
          { error: 'Seat limit reached. Upgrade your plan to connect more accounts.' },
          { status: 403 }
        );
      }
    }

    // Set expiration to 1 hour from now
    const expiresOn = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    // Prepare the request payload for Unipile
    const unipilePayload: any = {
      type,
      providers: providers.length === 1 && providers[0] === '*' ? '*' : providers,
      api_url: UNIPILE_API_URL,
      expiresOn,
      success_redirect_url: `${process.env.NEXTAUTH_URL}/organization/${workspaceAccess.organizationId}/workspace/${workspaceId}?connection=success`,
      failure_redirect_url: `${process.env.NEXTAUTH_URL}/organization/${workspaceAccess.organizationId}/workspace/${workspaceId}?connection=failed`,
      notify_url: `${process.env.NEXTAUTH_URL}/api/unipile/callback`,
      name: `${session.user.id}:${workspaceId}` // Format: userId:workspaceId for callback matching
    };

    // Add reconnect_account for reconnection flow
    if (type === 'reconnect' && reconnectAccountId) {
      unipilePayload.reconnect_account = reconnectAccountId;
    }

    // Make request to Unipile API
    const unipileResponse = await fetch(`${UNIPILE_API_URL}/api/v1/hosted/accounts/link`, {
      method: 'POST',
      headers: {
        'X-API-KEY': UNIPILE_API_KEY,
        'accept': 'application/json',
        'content-type': 'application/json'
      },
      body: JSON.stringify(unipilePayload)
    });

    if (!unipileResponse.ok) {
      const errorText = await unipileResponse.text();
      console.error('Unipile API error:', errorText);
      return NextResponse.json(
        { error: 'Failed to generate hosted auth link' },
        { status: 500 }
      );
    }

    const unipileData = await unipileResponse.json();

    return NextResponse.json({
      success: true,
      authUrl: unipileData.url,
      expiresOn
    });

  } catch (error) {
    console.error('Error generating hosted auth link:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}