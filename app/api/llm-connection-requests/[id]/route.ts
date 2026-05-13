import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

async function getAuthorizedCampaign(id: string, userId: string) {
  const snCampaign = await prisma.sNPeopleSearchLLMOutreach.findFirst({
    where: {
      id,
      mediaAccount: {
        workspace: {
          OR: [
            { organization: { members: { some: { userId } } } },
            { users: { some: { id: userId } } },
          ],
        },
      },
    },
    select: { id: true, mediaAccountId: true },
  });

  if (snCampaign) {
    return { kind: 'sn' as const, mediaAccountId: snCampaign.mediaAccountId };
  }

  const classicCampaign = await prisma.cPeopleSearchLLMOutreach.findFirst({
    where: {
      id,
      mediaAccount: {
        workspace: {
          OR: [
            { organization: { members: { some: { userId } } } },
            { users: { some: { id: userId } } },
          ],
        },
      },
    },
    select: { id: true, mediaAccountId: true },
  });

  if (classicCampaign) {
    return { kind: 'classic' as const, mediaAccountId: classicCampaign.mediaAccountId };
  }

  return null;
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const { scheduledDate, isActive, isCompleted } = body;

  const campaign = await getAuthorizedCampaign(id, session.user.id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found or access denied' }, { status: 404 });
  }

  if (campaign.kind === 'sn') {
    const updated = await prisma.sNPeopleSearchLLMOutreach.update({
      where: { id },
      data: {
        scheduledDate: scheduledDate !== undefined ? (scheduledDate ? new Date(scheduledDate) : null) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
        isCompleted: isCompleted !== undefined ? Boolean(isCompleted) : undefined,
      },
    });
    return NextResponse.json({ success: true, data: updated });
  }

  const updated = await prisma.cPeopleSearchLLMOutreach.update({
    where: { id },
    data: {
      scheduledDate: scheduledDate !== undefined ? (scheduledDate ? new Date(scheduledDate) : null) : undefined,
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      isCompleted: isCompleted !== undefined ? Boolean(isCompleted) : undefined,
    },
  });
  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const campaign = await getAuthorizedCampaign(id, session.user.id);
  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found or access denied' }, { status: 404 });
  }

  if (campaign.kind === 'sn') {
    await prisma.sNPeopleSearchLLMOutreach.delete({ where: { id } });
  } else {
    await prisma.cPeopleSearchLLMOutreach.delete({ where: { id } });
  }

  return NextResponse.json({ success: true });
}
