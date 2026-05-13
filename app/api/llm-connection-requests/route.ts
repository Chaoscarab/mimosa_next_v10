import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { mediaAccountId, peopleSearchId, scheduledDate, isActive, searchType } = body;

  if (!mediaAccountId || !peopleSearchId || !searchType) {
    return NextResponse.json(
      { error: 'mediaAccountId, peopleSearchId, and searchType are required' },
      { status: 400 },
    );
  }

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
    const peopleSearch = await prisma.sNPeopleSearch.findFirst({
      where: { id: peopleSearchId, mediaAccountId },
      select: { id: true },
    });

    if (!peopleSearch) {
      return NextResponse.json({ error: 'SN people search not found for this account' }, { status: 400 });
    }

    const record = await prisma.sNPeopleSearchLLMOutreach.create({
      data: {
        mediaAccountId,
        peopleSearchId,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        isActive: isActive ?? false,
      },
    });

    return NextResponse.json({ success: true, data: record }, { status: 201 });
  }

  if (searchType === 'classic') {
    const peopleSearch = await prisma.cPeopleSearch.findFirst({
      where: { id: peopleSearchId, mediaAccountId },
      select: { id: true },
    });

    if (!peopleSearch) {
      return NextResponse.json({ error: 'Classic people search not found for this account' }, { status: 400 });
    }

    const record = await prisma.cPeopleSearchLLMOutreach.create({
      data: {
        mediaAccountId,
        peopleSearchId,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
        isActive: isActive ?? false,
      },
    });

    return NextResponse.json({ success: true, data: record }, { status: 201 });
  }

  return NextResponse.json({ error: 'searchType must be sn or classic' }, { status: 400 });
}
