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

  const snPeopleSearches = await prisma.sNPeopleSearch.findMany({
    where: { mediaAccountId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      keywords: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ snPeopleSearches });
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

  const snPeopleSearch = await prisma.sNPeopleSearch.create({
    data: {
      mediaAccountId,
      name: name.trim(),
      keywords: searchParams.keywords || null,
      saved_search_id: searchParams.saved_search_id || null,
      location: searchParams.location || undefined,
      industry: searchParams.industry || undefined,
      first_name: searchParams.first_name || null,
      last_name: searchParams.last_name || null,
      tenure: searchParams.tenure || [],
      groups: searchParams.groups || [],
      school: searchParams.school || undefined,
      profile_language: searchParams.profile_language || [],
      company: searchParams.company || undefined,
      company_headcount: searchParams.company_headcount || [],
      company_type: searchParams.company_type || [],
      company_location: searchParams.company_location || undefined,
      tenure_at_company: searchParams.tenure_at_company || [],
      past_company: searchParams.past_company || undefined,
      function: searchParams.function || undefined,
      role: searchParams.role || undefined,
      tenure_at_role: searchParams.tenure_at_role || [],
      seniority: searchParams.seniority || undefined,
      past_role: searchParams.past_role || undefined,
      following_your_company: searchParams.following_your_company ?? null,
      viewed_your_profile_recently: searchParams.viewed_your_profile_recently ?? null,
      network_distance: searchParams.network_distance || [],
      connection_of: searchParams.connection_of || [],
      past_colleague: searchParams.past_colleague ?? null,
      shared_experiences: searchParams.shared_experiences ?? null,
      changed_jobs: searchParams.changed_jobs ?? null,
      posted_on_linkedin: searchParams.posted_on_linkedin ?? null,
      mentioned_in_news: searchParams.mentioned_in_news ?? null,
      persona: searchParams.persona || [],
      account_lists: searchParams.account_lists || undefined,
      lead_lists: searchParams.lead_lists || undefined,
      messaged_recently: searchParams.messaged_recently ?? null,
      include_saved_leads: searchParams.include_saved_leads ?? null,
      include_saved_accounts: searchParams.include_saved_accounts ?? null,
    },
  });

  return NextResponse.json(snPeopleSearch, { status: 201 });
}
