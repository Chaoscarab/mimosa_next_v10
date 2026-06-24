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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const cPeopleSearch = await prisma.cPeopleSearch.findFirst({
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

  if (!cPeopleSearch) {
    return NextResponse.json({ error: 'Search not found or access denied' }, { status: 404 });
  }

  return NextResponse.json(serializeClassicPeopleSearchForClient(cPeopleSearch));
}