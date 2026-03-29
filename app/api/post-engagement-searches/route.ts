import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const mediaAccountId = req.nextUrl.searchParams.get('mediaAccountId');
  if (!mediaAccountId) {
    return NextResponse.json({ error: 'mediaAccountId is required' }, { status: 400 });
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

  const postEngagementSearches = await prisma.postEngagementSearch.findMany({
    where: { mediaAccountId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      keywords: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ postEngagementSearches });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { mediaAccountId, name, ...searchParams } = body;

  if (!mediaAccountId || !name) {
    return NextResponse.json({ error: 'mediaAccountId and name are required' }, { status: 400 });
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

  const postEngagementSearch = await prisma.postEngagementSearch.create({
    data: {
      mediaAccountId,
      name: name.trim(),
      keywords: searchParams.keywords || null,
      sort_by: searchParams.sort_by || null,
      date_posted: searchParams.date_posted || null,
      content_type: searchParams.content_type || null,
      posted_by: searchParams.posted_by || undefined,
      mentioning: searchParams.mentioning || undefined,
      author: searchParams.author || undefined,
      isActive: searchParams.isActive ?? false,
    },
  });

  return NextResponse.json(postEngagementSearch, { status: 201 });
}
