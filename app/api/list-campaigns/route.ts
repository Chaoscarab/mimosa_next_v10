import { NextRequest, NextResponse } from 'next/server';
import { createListCampaign, getListCampaignsByWorkerId } from '@/global_actions/database/listCampaignCRUD';

export async function GET(req: NextRequest) {
  const workerId = req.nextUrl.searchParams.get('workerId');

  if (!workerId) {
    return NextResponse.json({ error: 'workerId is required' }, { status: 400 });
  }

  const { result, error } = await getListCampaignsByWorkerId(workerId);
  if (error) {
    return NextResponse.json({ error }, { status: 403 });
  }

  return NextResponse.json({ listCampaigns: result });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const workerId = body.workerId || body.mediaAccountId;

  if (!workerId) {
    return NextResponse.json({ error: 'workerId is required' }, { status: 400 });
  }

  const { result, error } = await createListCampaign({
    workerId,
    name: body.name,
    scheduledDate: body.scheduledDate ?? new Date(),
    active: body.active ?? true,
    linkedinUrls: Array.isArray(body.linkedinUrls) ? body.linkedinUrls : [],
  });

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  return NextResponse.json({ success: true, listCampaign: result }, { status: 201 });
}