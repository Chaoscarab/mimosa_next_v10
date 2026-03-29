import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

// GET /api/organization/members — list org members
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const organizationId = req.nextUrl.searchParams.get('organizationId');

  // Find user's membership
  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      ...(organizationId ? { organizationId } : {}),
    },
  });

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of any organization' }, { status: 403 });
  }

  const members = await prisma.organizationMember.findMany({
    where: { organizationId: membership.organizationId },
    include: {
      user: {
        select: { id: true, first_name: true, last_name: true, email: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return NextResponse.json({ members, organizationId: membership.organizationId });
}

// POST /api/organization/members — invite a user to org by email
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { email, role, organizationId } = body;

  if (!email || typeof email !== 'string') {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 });
  }

  const validRoles = ['admin', 'member'];
  const memberRole = validRoles.includes(role) ? role : 'member';

  // Verify caller is owner or admin
  const callerMembership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['owner', 'admin'] },
      ...(organizationId ? { organizationId } : {}),
    },
    include: { organization: true },
  });

  if (!callerMembership) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  const org = callerMembership.organization;

  // Check seat limit
  const currentMemberCount = await prisma.organizationMember.count({
    where: { organizationId: org.id },
  });

  if (currentMemberCount >= org.seatCount) {
    return NextResponse.json({ error: 'Seat limit reached. Increase seats before adding members.' }, { status: 400 });
  }

  // Find the target user
  const targetUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
    select: { id: true, first_name: true, last_name: true, email: true },
  });

  if (!targetUser) {
    return NextResponse.json({ error: 'No user found with that email' }, { status: 404 });
  }

  // Check if already a member
  const existing = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: targetUser.id,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ error: 'User is already a member of this organization' }, { status: 400 });
  }

  const member = await prisma.organizationMember.create({
    data: {
      organizationId: org.id,
      userId: targetUser.id,
      role: memberRole,
    },
    include: {
      user: {
        select: { id: true, first_name: true, last_name: true, email: true },
      },
    },
  });

  return NextResponse.json({ member });
}

// DELETE /api/organization/members — remove a member
export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { memberId, organizationId } = body;

  if (!memberId) {
    return NextResponse.json({ error: 'memberId is required' }, { status: 400 });
  }

  // Verify caller is owner or admin
  const callerMembership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: { in: ['owner', 'admin'] },
      ...(organizationId ? { organizationId } : {}),
    },
  });

  if (!callerMembership) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
  }

  // Find the member to remove
  const targetMember = await prisma.organizationMember.findUnique({
    where: { id: memberId },
  });

  if (!targetMember || targetMember.organizationId !== callerMembership.organizationId) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  // Can't remove the owner
  if (targetMember.role === 'owner') {
    return NextResponse.json({ error: 'Cannot remove the organization owner' }, { status: 400 });
  }

  await prisma.organizationMember.delete({
    where: { id: memberId },
  });

  return NextResponse.json({ success: true });
}

// PATCH /api/organization/members — update member role
export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { memberId, role, organizationId } = body;

  if (!memberId || !role) {
    return NextResponse.json({ error: 'memberId and role are required' }, { status: 400 });
  }

  const validRoles = ['admin', 'member'];
  if (!validRoles.includes(role)) {
    return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  }

  // Only owner can change roles
  const callerMembership = await prisma.organizationMember.findFirst({
    where: {
      userId: session.user.id,
      role: 'owner',
      ...(organizationId ? { organizationId } : {}),
    },
  });

  if (!callerMembership) {
    return NextResponse.json({ error: 'Only the organization owner can change roles' }, { status: 403 });
  }

  const targetMember = await prisma.organizationMember.findUnique({
    where: { id: memberId },
  });

  if (!targetMember || targetMember.organizationId !== callerMembership.organizationId) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (targetMember.role === 'owner') {
    return NextResponse.json({ error: 'Cannot change the owner role' }, { status: 400 });
  }

  const updated = await prisma.organizationMember.update({
    where: { id: memberId },
    data: { role },
    include: {
      user: {
        select: { id: true, first_name: true, last_name: true, email: true },
      },
    },
  });

  return NextResponse.json({ member: updated });
}
