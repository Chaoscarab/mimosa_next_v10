import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { mediaAccountId, peopleSearchId, connectionMessageId, connectionMessageBId, useMessageB, scheduledDate, isActive, searchType } = body;

  if (!mediaAccountId || !peopleSearchId || !connectionMessageId) {
    return NextResponse.json(
      { error: 'mediaAccountId, peopleSearchId, and connectionMessageId are required' },
      { status: 400 },
    );
  }

  // Verify the user owns the media account via workspace
  const mediaAccount = await prisma.mediaAccount.findFirst({
    where: {
      id: mediaAccountId,
      workspace: {
        OR: [
          { organization: { members: { some: { userId: session.user.id } } } },
          { users: { some: { id: session.user.id } } },
        ],
      },
    },
    select: { id: true },
  });

  if (!mediaAccount) {
    return NextResponse.json({ error: 'Media account not found or access denied' }, { status: 403 });
  }

  if (searchType === 'sn') {
    const record = await prisma.sNPeopleSearchConnectionMessage.create({
      data: {
        mediaAccountId,
        peopleSearchId,
        connectionMessageId,
        connectionMessageBId: connectionMessageBId || null,
        useMessageB: useMessageB ?? false,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        isActive: isActive ?? false,
      },
    });
    return NextResponse.json({ success: true, data: record }, { status: 201 });
  }

  // Classic people search type
  const record = await prisma.cPeopleSearchConnectionMessage.create({
    data: {
      mediaAccountId,
      peopleSearchId,
      connectionMessageId,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
      isActive: isActive ?? false,
    },
  });
  return NextResponse.json({ success: true, data: record }, { status: 201 });
}
