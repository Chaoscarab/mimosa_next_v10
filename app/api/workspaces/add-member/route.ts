import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { workspaceId, friendCode } = body;

  if (!workspaceId || !friendCode) {
    return NextResponse.json({ error: 'workspaceId and friendCode are required' }, { status: 400 });
  }

  if (typeof friendCode !== 'string' || friendCode.length > 20) {
    return NextResponse.json({ error: 'Invalid friend code format' }, { status: 400 });
  }

  // Verify the current user owns the workspace or is a member
  const workspace = await prisma.workspace.findFirst({
    where: {
      id: workspaceId,
      OR: [
        { ownerId: session.user.id },
        { users: { some: { id: session.user.id } } },
      ],
    },
    select: { id: true, ownerId: true },
  });

  if (!workspace) {
    return NextResponse.json({ error: 'Workspace not found or access denied' }, { status: 403 });
  }

  // Find user by friend code
  const targetUser = await prisma.user.findFirst({
    where: { friendCode },
    select: { id: true, first_name: true, last_name: true },
  });

  if (!targetUser) {
    return NextResponse.json({ error: 'No user found with that code' }, { status: 404 });
  }

  // Don't add the owner to their own workspace as a member
  if (targetUser.id === workspace.ownerId) {
    return NextResponse.json({ error: 'That user is already the workspace owner' }, { status: 400 });
  }

  // Check if already a member
  const existingMember = await prisma.workspace.findFirst({
    where: {
      id: workspaceId,
      users: { some: { id: targetUser.id } },
    },
  });

  if (existingMember) {
    return NextResponse.json({ error: 'User is already a member of this workspace' }, { status: 400 });
  }

  // Add user to workspace
  await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      users: { connect: { id: targetUser.id } },
    },
  });

  // Return updated members list
  const updated = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: {
      owner: { select: { id: true, first_name: true, last_name: true } },
      users: { select: { id: true, first_name: true, last_name: true } },
    },
  });

  return NextResponse.json({
    success: true,
    addedUser: { first_name: targetUser.first_name, last_name: targetUser.last_name },
    owner: updated?.owner,
    users: updated?.users ?? [],
  });
}
