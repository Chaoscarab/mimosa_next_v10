import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';
import crypto from 'crypto';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { friendCode: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({ friendCode: user.friendCode });
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check if user already has a code
  const existing = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { friendCode: true },
  });

  if (existing && existing.friendCode !== '0') {
    return NextResponse.json({ friendCode: existing.friendCode });
  }

  // Generate a unique 8-character alphanumeric code
  let code: string;
  let attempts = 0;
  do {
    code = crypto.randomBytes(4).toString('hex').toUpperCase();
    const conflict = await prisma.user.findFirst({ where: { friendCode: code } });
    if (!conflict) break;
    attempts++;
  } while (attempts < 10);

  if (attempts >= 10) {
    return NextResponse.json({ error: 'Failed to generate unique code' }, { status: 500 });
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: { friendCode: code },
    select: { friendCode: true },
  });

  return NextResponse.json({ friendCode: updated.friendCode });
}
