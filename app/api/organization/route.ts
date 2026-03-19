import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

// GET /api/organization — get or create the user's organization
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let organization = await prisma.organization.findUnique({
    where: { userId: session.user.id },
  });

  if (!organization) {
    organization = await prisma.organization.create({
      data: { userId: session.user.id },
    });
  }

  return NextResponse.json({ organization });
}

// PATCH /api/organization — update pending seat count for next billing cycle
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { seatsPendingNextCycle } = body;

  if (typeof seatsPendingNextCycle !== 'number' || seatsPendingNextCycle < 1 || seatsPendingNextCycle > 500) {
    return NextResponse.json({ error: 'Seat count must be between 1 and 500' }, { status: 400 });
  }

  const organization = await prisma.organization.findUnique({
    where: { userId: session.user.id },
  });

  if (!organization) {
    return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
  }

  // If no active subscription yet, update seatCount directly (they haven't checked out)
  if (!organization.stripeSubscriptionId) {
    const updated = await prisma.organization.update({
      where: { id: organization.id },
      data: { seatCount: seatsPendingNextCycle, seatsPendingNextCycle: null },
    });
    return NextResponse.json({ organization: updated });
  }

  // Otherwise queue the change for next billing cycle
  const updated = await prisma.organization.update({
    where: { id: organization.id },
    data: { seatsPendingNextCycle },
  });

  return NextResponse.json({ organization: updated });
}
