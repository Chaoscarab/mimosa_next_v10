import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

// GET /api/organization/status — lightweight billing status check
// Returns whether the user's organization has active billing access
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Find org via membership
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    select: {
      role: true,
      organization: {
        select: {
          id: true,
          billingStatus: true,
          gracePeriodEnd: true,
          seatCount: true,
          seatLimitBypass: true,
          currentPeriodEnd: true,
        },
      },
    },
  });

  if (!membership) {
    return NextResponse.json({ hasAccess: false, billingStatus: 'none' });
  }

  const organization = membership.organization;

  // Check if grace period has expired
  if (
    organization.billingStatus === 'grace_period' &&
    organization.gracePeriodEnd &&
    new Date() > new Date(organization.gracePeriodEnd)
  ) {
    // Grace period expired — revoke access
    await prisma.organization.update({
      where: { id: organization.id },
      data: { billingStatus: 'canceled', gracePeriodEnd: null },
    });
    return NextResponse.json({ hasAccess: false, billingStatus: 'canceled' });
  }

  // Count total media accounts across all workspaces
  const accountAgg = await prisma.mediaAccount.count({
    where: {
      workspace: { organizationId: organization.id },
    },
  });

  const hasAccess =
    organization.billingStatus === 'active' ||
    organization.billingStatus === 'grace_period' ||
    organization.billingStatus === 'past_due';

  return NextResponse.json({
    hasAccess,
    billingStatus: organization.billingStatus,
    seatCount: organization.seatCount,
    seatLimitBypass: organization.seatLimitBypass,
    totalMediaAccounts: accountAgg,
    gracePeriodEnd: organization.gracePeriodEnd,
    currentPeriodEnd: organization.currentPeriodEnd,
    role: membership.role,
  });
}
