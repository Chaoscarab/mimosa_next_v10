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

  const connectionMessages = await prisma.connectionMessage.findMany({
    where: { mediaAccountId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      messageText: true,
      wordCount: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ connectionMessages });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { mediaAccountId, name, messageText, wordCount } = body;

  if (!mediaAccountId || !name || !messageText) {
    return NextResponse.json({ error: 'mediaAccountId, name, and messageText are required' }, { status: 400 });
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

  const connectionMessage = await prisma.connectionMessage.create({
    data: {
      mediaAccountId,
      name: name.trim(),
      messageText,
      wordCount: wordCount ?? messageText.trim().split(/\s+/).filter((w: string) => w.length > 0).length,
    },
  });

  return NextResponse.json(connectionMessage, { status: 201 });
}
