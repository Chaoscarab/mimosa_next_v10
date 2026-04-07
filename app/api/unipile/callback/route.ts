import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';

const UNIPILE_API_KEY = process.env.UNIPILE_API_KEY;
const UNIPILE_API_URL = process.env.UNIPILE_API_URL;

/**
 * Unipile hosted-auth notify_url callback.
 *
 * Unipile POSTs here after a user successfully (or unsuccessfully) connects
 * an account via hosted authentication. The `name` field we set during the
 * hosted-auth request is echoed back so we can map the Unipile account to
 * the correct workspace.
 *
 * Expected payload (based on Unipile docs):
 * {
 *   "status": "CONNECTED" | "CREATION_SUCCESS" | string,
 *   "account_id": "<unipile-account-id>",
 *   "name": "<userId>:<workspaceId>",
 *   "provider": "LINKEDIN" | "TWITTER" | ...,
 *   ...
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('[Unipile Callback] Received:', JSON.stringify(body));

    const { account_id, name, status, provider } = body;

    // Only process successful connections
    const isSuccess =
      status === 'CONNECTED' ||
      status === 'CREATION_SUCCESS' ||
      status === 'connected' ||
      status === 'creation_success';

    if (!isSuccess) {
      console.log('[Unipile Callback] Non-success status, skipping:', status);
      return NextResponse.json({ received: true });
    }

    if (!account_id || !name) {
      console.error('[Unipile Callback] Missing account_id or name', { account_id, name });
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Parse name field: "userId:workspaceId"
    const parts = name.split(':');
    if (parts.length < 2) {
      console.error('[Unipile Callback] Invalid name format, expected userId:workspaceId:', name);
      return NextResponse.json({ error: 'Invalid name format' }, { status: 400 });
    }

    const userId = parts[0];
    const workspaceId = parts[1];

    // Verify workspace exists and user has access
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        OR: [
          { organization: { members: { some: { userId } } } },
          { users: { some: { id: userId } } },
        ],
      },
      select: { id: true },
    });

    if (!workspace) {
      console.error('[Unipile Callback] Workspace not found or access denied', {
        userId,
        workspaceId,
      });
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Determine provider name from body (normalize to uppercase)
    const providerName = (
      provider ||
      body.account_type ||
      body.provider_type ||
      'UNKNOWN'
    ).toUpperCase();

    // ── Seat-limit enforcement ─────────────────────────────────────────────
    // Count total connected media accounts across all workspaces in the org
    const orgData = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        organization: {
          select: {
            id: true,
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

    if (orgData?.organization && !orgData.organization.seatLimitBypass) {
      const totalAccounts = orgData.organization.workspaces.reduce(
        (sum, ws) => sum + ws._count.mediaAccounts,
        0,
      );
      if (totalAccounts >= orgData.organization.seatCount) {
        console.warn('[Unipile Callback] Seat limit reached, rejecting new account', {
          orgId: orgData.organization.id,
          totalAccounts,
          seatCount: orgData.organization.seatCount,
        });
        return NextResponse.json(
          { error: 'Seat limit reached. Upgrade your plan to connect more accounts.' },
          { status: 403 },
        );
      }
    }

    // Check if this account already exists (avoid duplicates)
    const existing = await prisma.mediaAccount.findFirst({
      where: {
        providerId: account_id,
        workspaceId,
      },
    });

    if (existing) {
      console.log('[Unipile Callback] Account already exists, updating status', {
        id: existing.id,
        providerId: account_id,
        workspaceId,
      });
      await prisma.mediaAccount.update({
        where: { id: existing.id },
        data: { status: 'connected' },
      });
      return NextResponse.json({ received: true, action: 'updated', id: existing.id });
    }

    // Fetch account details from Unipile to get display name
    let accountName: string | undefined;
    if (UNIPILE_API_KEY && UNIPILE_API_URL) {
      try {
        const res = await fetch(`${UNIPILE_API_URL}/api/v1/accounts/${account_id}`, {
          headers: {
            'X-API-KEY': UNIPILE_API_KEY,
            accept: 'application/json',
          },
        });
        if (res.ok) {
          const accountData = await res.json();
          accountName =
            accountData.name ||
            accountData.connection_params?.im?.identifier ||
            undefined;
        }
      } catch (err) {
        console.warn('[Unipile Callback] Could not fetch account details:', err);
      }
    }

    // Create the MediaAccount record scoped to the correct workspace
    const mediaAccount = await prisma.mediaAccount.create({
      data: {
        workspaceId,
        provider: providerName,
        providerId: account_id,
        name: accountName,
        status: 'connected',
      },
    });

    console.log('[Unipile Callback] Created MediaAccount', {
      id: mediaAccount.id,
      workspaceId,
      provider: providerName,
      providerId: account_id,
    });

    return NextResponse.json({
      received: true,
      action: 'created',
      id: mediaAccount.id,
    });
  } catch (error) {
    console.error('[Unipile Callback] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Unipile may send a GET to verify the endpoint
export async function GET() {
  return NextResponse.json({ status: 'ok', endpoint: 'unipile-callback' });
}
