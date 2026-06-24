'use server'

import { auth } from '@/lib/auth-server';
import { prisma } from '@/prisma';

export interface CreateListCampaignInput {
  workerId: string;
  name?: string;
  scheduledDate: string | Date;
  active?: boolean;
  linkedinUrls: string[];
}

export interface UpdateListCampaignInput {
  name?: string;
  scheduledDate?: string | Date;
  active?: boolean;
}

async function assertWorkerAccess(workerId: string, userId: string) {
  const mediaAccount = await prisma.mediaAccount.findFirst({
    where: {
      id: workerId,
      workspace: {
        OR: [
          { organization: { members: { some: { userId } } } },
          { users: { some: { id: userId } } },
        ],
      },
    },
    select: { id: true },
  });

  return Boolean(mediaAccount);
}

function normalizeDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date');
  }
  return date;
}

function uniqueLinkedInUrls(linkedinUrls: string[]) {
  return Array.from(
    new Set(
      linkedinUrls
        .map((url) => url.trim())
        .filter(Boolean),
    ),
  );
}

export async function createListCampaign(data: CreateListCampaignInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const hasAccess = await assertWorkerAccess(data.workerId, session.user.id);
    if (!hasAccess) {
      return { result: null, error: 'Unauthorized: Access to media account denied.' };
    }

    const linkedinUrls = uniqueLinkedInUrls(data.linkedinUrls);
    if (linkedinUrls.length === 0) {
      return { result: null, error: 'At least one LinkedIn profile URL is required.' };
    }

    const scheduledDate = normalizeDate(data.scheduledDate);
    const campaignName = (data.name?.trim() || '').trim() || 'LinkedIn List Campaign';

    const result = await prisma.listCampaign.create({
      data: {
        workerId: data.workerId,
        name: campaignName,
        scheduledDate,
        active: data.active ?? true,
        listAccounts: {
          create: linkedinUrls.map((linkedinUrl) => ({
            linkedinUrl,
            sent: false,
          })),
        },
      },
      include: {
        listAccounts: true,
      },
    });

    return { result, error: null };
  } catch (error) {
    return {
      result: null,
      error: error instanceof Error ? error.message : 'Error creating list campaign.',
    };
  }
}

export async function getListCampaignsByWorkerId(workerId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const hasAccess = await assertWorkerAccess(workerId, session.user.id);
    if (!hasAccess) {
      return { result: null, error: 'Unauthorized: Access to media account denied.' };
    }

    const result = await prisma.listCampaign.findMany({
      where: { workerId },
      include: {
        listAccounts: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error reading list campaigns.' };
  }
}

export async function getActiveListCampaignsByWorkerId(workerId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const hasAccess = await assertWorkerAccess(workerId, session.user.id);
    if (!hasAccess) {
      return { result: null, error: 'Unauthorized: Access to media account denied.' };
    }

    const result = await prisma.listCampaign.findMany({
      where: {
        workerId,
        active: true,
        scheduledDate: {
          lte: new Date(),
        },
      },
      include: {
        listAccounts: {
          where: {
            sent: false,
          },
        },
      },
      orderBy: {
        scheduledDate: 'asc',
      },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error reading active list campaigns.' };
  }
}

export async function getListCampaignById(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const result = await prisma.listCampaign.findFirst({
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
      include: {
        listAccounts: true,
      },
    });

    if (!result) {
      return { result: null, error: 'List campaign not found or access denied.' };
    }

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error reading list campaign.' };
  }
}

export async function updateListCampaign(id: string, data: UpdateListCampaignInput) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const existing = await prisma.listCampaign.findFirst({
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
      return { result: null, error: 'List campaign not found or access denied.' };
    }

    const result = await prisma.listCampaign.update({
      where: { id },
      data: {
        name: data.name?.trim() || existing.name,
        scheduledDate: data.scheduledDate ? normalizeDate(data.scheduledDate) : existing.scheduledDate,
        active: data.active ?? existing.active,
      },
      include: {
        listAccounts: true,
      },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error updating list campaign.' };
  }
}

export async function deleteListCampaign(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const existing = await prisma.listCampaign.findFirst({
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
      return { result: null, error: 'List campaign not found or access denied.' };
    }

    const result = await prisma.listCampaign.delete({
      where: { id },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error deleting list campaign.' };
  }
}

export async function updateListAccountSent(id: string, sent: boolean) {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: 'Unauthorized: No user session found.' };
  }

  try {
    const result = await prisma.listAccount.update({
      where: { id },
      data: { sent },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: 'Error updating list account.' };
  }
}