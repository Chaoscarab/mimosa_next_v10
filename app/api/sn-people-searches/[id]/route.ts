import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  // Fetch the search and verify ownership via media account → workspace
  const snPeopleSearch = await prisma.sNPeopleSearch.findFirst({
    where: {
      id,
      mediaAccount: {
        workspace: {
          OR: [
            { organization: { members: { some: { userId: session.user.id } } } },
            { users: { some: { id: session.user.id } } },
          ],
        },
      },
    },
  });

  if (!snPeopleSearch) {
    return NextResponse.json({ error: 'Search not found or access denied' }, { status: 404 });
  }

  return NextResponse.json(snPeopleSearch);
}
