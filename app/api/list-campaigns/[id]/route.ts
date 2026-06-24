import { NextRequest, NextResponse } from 'next/server';
import { deleteListCampaign, getListCampaignById, updateListCampaign } from '@/global_actions/database/listCampaignCRUD';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { result, error } = await getListCampaignById(id);

  if (error) {
    return NextResponse.json({ error }, { status: 404 });
  }

  return NextResponse.json({ listCampaign: result });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const { result, error } = await updateListCampaign(id, {
    name: body.name,
    scheduledDate: body.scheduledDate,
    active: body.active,
  });

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  return NextResponse.json({ success: true, listCampaign: result });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { result, error } = await deleteListCampaign(id);

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  return NextResponse.json({ success: true, listCampaign: result });
}