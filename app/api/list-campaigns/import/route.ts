import mammoth from 'mammoth';
import { NextRequest, NextResponse } from 'next/server';
import { createListCampaign } from '@/global_actions/database/listCampaignCRUD';

function normalizeLinkedInUrl(rawUrl: string) {
  const trimmed = rawUrl.trim().replace(/[\u0000-\u001F]+/g, '');
  if (!trimmed) return null;

  const cleaned = trimmed.replace(/[),.;\]"'>]+$/g, '');
  const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned.replace(/^\/+/, '')}`;

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (!host.endsWith('linkedin.com')) return null;
    parsed.hash = '';
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

function extractLinkedInUrls(html: string, rawText: string) {
  const candidates = new Set<string>();
  const htmlHrefMatches = [...html.matchAll(/href=["']([^"']+)["']/gi)];
  for (const match of htmlHrefMatches) {
    const normalized = normalizeLinkedInUrl(match[1]);
    if (normalized) candidates.add(normalized);
  }

  const urlMatches = [
    ...rawText.matchAll(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[\w\-./?=&%#]+/gi),
  ];
  for (const match of urlMatches) {
    const normalized = normalizeLinkedInUrl(match[0]);
    if (normalized) candidates.add(normalized);
  }

  return Array.from(candidates);
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const workerId = String(formData.get('workerId') ?? formData.get('mediaAccountId') ?? '').trim();
  const campaignName = String(formData.get('campaignName') ?? '').trim();
  const scheduledDateRaw = String(formData.get('scheduledDate') ?? '').trim();
  const activeRaw = String(formData.get('active') ?? 'true').trim();
  const file = formData.get('file');

  if (!workerId) {
    return NextResponse.json({ error: 'workerId is required' }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'A Word document file is required' }, { status: 400 });
  }

  const isDocx = file.name.toLowerCase().endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (!isDocx) {
    return NextResponse.json({ error: 'Only .docx Word documents are supported' }, { status: 400 });
  }

  const scheduledDate = scheduledDateRaw ? new Date(scheduledDateRaw) : new Date();
  if (Number.isNaN(scheduledDate.getTime())) {
    return NextResponse.json({ error: 'scheduledDate is invalid' }, { status: 400 });
  }

  const active = activeRaw !== 'false';
  const buffer = Buffer.from(await file.arrayBuffer());

  const htmlResult = await mammoth.convertToHtml({ buffer });
  const rawTextResult = await mammoth.extractRawText({ buffer });
  const linkedinUrls = extractLinkedInUrls(htmlResult.value, rawTextResult.value);

  if (linkedinUrls.length === 0) {
    return NextResponse.json({ error: 'No LinkedIn profile URLs were found in the document' }, { status: 400 });
  }

  const { result, error } = await createListCampaign({
    workerId,
    name: campaignName || file.name.replace(/\.docx$/i, ''),
    scheduledDate,
    active,
    linkedinUrls,
  });

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    campaign: result,
    importedCount: linkedinUrls.length,
    linkedInUrls: linkedinUrls,
  }, { status: 201 });
}