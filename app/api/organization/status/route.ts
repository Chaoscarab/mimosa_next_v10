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

  const organization = await prisma.organization.findUnique({
    where: { userId: session.user.id },
    select: {
      billingStatus: true,
      gracePeriodEnd: true,
      seatCount: true,
      currentPeriodEnd: true,
    },
  });

  if (!organization) {
    return NextResponse.json({ hasAccess: false, billingStatus: 'none' });
  }

  // Check if grace period has expired
  if (
    organization.billingStatus === 'grace_period' &&
    organization.gracePeriodEnd &&
    new Date() > new Date(organization.gracePeriodEnd)
  ) {
    // Grace period expired — revoke access
    await prisma.organization.update({
      where: { userId: session.user.id },
      data: { billingStatus: 'canceled', gracePeriodEnd: null },
    });
    return NextResponse.json({ hasAccess: false, billingStatus: 'canceled' });
  }

  const hasAccess =
    organization.billingStatus === 'active' ||
    organization.billingStatus === 'grace_period' ||
    organization.billingStatus === 'past_due';

  return NextResponse.json({
    hasAccess,
    billingStatus: organization.billingStatus,
    seatCount: organization.seatCount,
    gracePeriodEnd: organization.gracePeriodEnd,
    currentPeriodEnd: organization.currentPeriodEnd,
  });
}
