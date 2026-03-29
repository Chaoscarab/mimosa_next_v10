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

  const postEngagementSearch = await prisma.postEngagementSearch.findFirst({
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

  if (!postEngagementSearch) {
    return NextResponse.json({ error: 'Search not found or access denied' }, { status: 404 });
  }

  return NextResponse.json(postEngagementSearch);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const { name, ...searchParams } = body;

  const existing = await prisma.postEngagementSearch.findFirst({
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

  if (!existing) {
    return NextResponse.json({ error: 'Search not found or access denied' }, { status: 404 });
  }

  const updated = await prisma.postEngagementSearch.update({
    where: { id },
    data: {
      name: name?.trim() ?? existing.name,
      keywords: searchParams.keywords ?? existing.keywords,
      sort_by: searchParams.sort_by ?? existing.sort_by,
      date_posted: searchParams.date_posted ?? existing.date_posted,
      content_type: searchParams.content_type ?? existing.content_type,
      posted_by: searchParams.posted_by !== undefined ? searchParams.posted_by : undefined,
      mentioning: searchParams.mentioning !== undefined ? searchParams.mentioning : undefined,
      author: searchParams.author !== undefined ? searchParams.author : undefined,
      isActive: searchParams.isActive ?? existing.isActive,
    },
  });

  return NextResponse.json(updated);
}
