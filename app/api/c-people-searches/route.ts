import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/prisma';
import { auth } from '@/lib/auth-server';

function serializeClassicPeopleSearchForClient(search: {
  id: string;
  mediaAccountId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  keywords: string | null;
  industry: unknown[];
  location: unknown[];
  profile_language: unknown[];
  network_distance: number | null;
  company: unknown[];
  past_company: unknown[];
  school: unknown[];
  service: unknown[];
  connection_of: unknown[];
  followers_of: unknown[];
  open_to: string | null;
  advanced_first_name: string | null;
  advanced_last_name: string | null;
  advanced_title: string | null;
  advanced_company: string | null;
  advanced_school: string | null;
  cursor: string | null;
  formState: string | null;
}) {
  const {
    network_distance,
    open_to,
    advanced_first_name,
    advanced_last_name,
    advanced_title,
    advanced_company,
    advanced_school,
    ...rest
  } = search;

  return {
    ...rest,
    classic_network_distance: network_distance !== null ? [network_distance] : [],
    open_to: open_to ? [open_to] : [],
    advanced_keywords: {
      first_name: advanced_first_name ?? '',
      last_name: advanced_last_name ?? '',
      title: advanced_title ?? '',
      company: advanced_company ?? '',
      school: advanced_school ?? '',
    },
  };
}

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

  const cPeopleSearches = await prisma.cPeopleSearch.findMany({
    where: { mediaAccountId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      keywords: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ cPeopleSearches });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { mediaAccountId, name, classic_network_distance, advanced_keywords, open_to, ...searchParams } = body;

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

  const advanced = (advanced_keywords ?? {}) as {
    first_name?: string;
    last_name?: string;
    title?: string;
    company?: string;
    school?: string;
  };

  const cPeopleSearch = await prisma.cPeopleSearch.create({
    data: {
      mediaAccountId,
      name: name.trim(),
      keywords: searchParams.keywords || null,
      industry: searchParams.industry || [],
      location: searchParams.location || [],
      profile_language: searchParams.profile_language || [],
      network_distance: Array.isArray(classic_network_distance) && classic_network_distance.length > 0
        ? Number(classic_network_distance[0])
        : null,
      company: searchParams.company || [],
      past_company: searchParams.past_company || [],
      school: searchParams.school || [],
      service: searchParams.service || [],
      connection_of: searchParams.connection_of || [],
      followers_of: searchParams.followers_of || [],
      open_to: Array.isArray(open_to) && open_to.length > 0 ? String(open_to[0]) : null,
      advanced_first_name: advanced.first_name || null,
      advanced_last_name: advanced.last_name || null,
      advanced_title: advanced.title || null,
      advanced_company: advanced.company || null,
      advanced_school: advanced.school || null,
    },
  });

  return NextResponse.json(serializeClassicPeopleSearchForClient(cPeopleSearch), { status: 201 });
}