import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

// GET /api/organization — get or create the user's organization
// Optional query param: ?id=orgId to fetch a specific org
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const orgId = searchParams.get('id');

  if (orgId) {
    // Fetch specific organization
    const membership = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: session.user.id },
      },
      include: { organization: true },
    });
    if (!membership) {
      return NextResponse.json({ error: 'Organization not found or access denied' }, { status: 404 });
    }
    return NextResponse.json({ organization: membership.organization, role: membership.role });
  }

  // Find org where user is a member (prefer owner role)
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: session.user.id },
    orderBy: { role: 'asc' },
    include: { organization: true },
  });

  if (membership) {
    return NextResponse.json({ organization: membership.organization, role: membership.role });
  }

  // No membership — auto-create an organization for this user
  const organization = await prisma.organization.create({
    data: {
      name: `${session.user.first_name ?? 'My'}'s Organization`,
      members: {
        create: {
          userId: session.user.id,
          role: 'owner',
        },
      },
    },
  });

  return NextResponse.json({ organization, role: 'owner' });
}

// PATCH /api/organization — update pending seat count for next billing cycle
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { seatsPendingNextCycle, organizationId } = body;

  if (typeof seatsPendingNextCycle !== 'number' || seatsPendingNextCycle < 1 || seatsPendingNextCycle > 500) {
    return NextResponse.json({ error: 'Seat count must be between 1 and 500' }, { status: 400 });
  }

  // Verify user is owner of the organization
  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: 'owner',
      ...(organizationId ? { organizationId } : {}),
    },
    include: { organization: true },
  });

  if (!membership) {
    return NextResponse.json({ error: 'Organization not found or insufficient permissions' }, { status: 404 });
  }

  const organization = membership.organization;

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

// POST /api/organization — create a new organization
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name } = body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'Organization name is required' }, { status: 400 });
  }

  if (name.trim().length > 100) {
    return NextResponse.json({ error: 'Organization name must be 100 characters or less' }, { status: 400 });
  }

  const organization = await prisma.organization.create({
    data: {
      name: name.trim(),
      members: {
        create: {
          userId: session.user.id,
          role: 'owner',
        },
      },
    },
  });

  return NextResponse.json({ organization, role: 'owner' }, { status: 201 });
}

// PUT /api/organization — rename an organization
export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name, organizationId } = body;

  if (!organizationId || typeof organizationId !== 'string') {
    return NextResponse.json({ error: 'Organization ID is required' }, { status: 400 });
  }

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'Organization name is required' }, { status: 400 });
  }

  if (name.trim().length > 100) {
    return NextResponse.json({ error: 'Organization name must be 100 characters or less' }, { status: 400 });
  }

  // Verify user is owner
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
  });

  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: 'Only the owner can rename the organization' }, { status: 403 });
  }

  const organization = await prisma.organization.update({
    where: { id: organizationId },
    data: { name: name.trim() },
  });

  return NextResponse.json({ organization });
}

// DELETE /api/organization — delete an organization and all related data
export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { organizationId } = body;

  if (!organizationId || typeof organizationId !== 'string') {
    return NextResponse.json({ error: 'Organization ID is required' }, { status: 400 });
  }

  // Verify user is owner
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
  });

  if (!membership || membership.role !== 'owner') {
    return NextResponse.json({ error: 'Only the owner can delete the organization' }, { status: 403 });
  }

  // Cascade delete is configured in schema (onDelete: Cascade on Workspace -> Organization)
  // This will delete the org, all memberships, all workspaces, and all workspace children
  await prisma.organization.delete({
    where: { id: organizationId },
  });

  return NextResponse.json({ success: true });
}
