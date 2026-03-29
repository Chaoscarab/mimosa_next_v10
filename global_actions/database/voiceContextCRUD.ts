'use server'

import { prisma } from "@/prisma";
import { auth } from "@/lib/auth-server";

export interface CreateVoiceContextInput {
  mediaAccountId: string;
  textSample1: string;
  textSample2: string;
  textSample3: string;
  styleSummary?: string;
  backgroundSummary?: string;
  role?: string;
  targetAudience?: string;
  goals?: string;
  achievements?: string;
  articleSample?: string;
  conversationSample?: string;
}

export interface UpdateVoiceContextInput {
  textSample1?: string;
  textSample2?: string;
  textSample3?: string;
  styleSummary?: string;
  backgroundSummary?: string;
  role?: string;
  targetAudience?: string;
  goals?: string;
  achievements?: string;
  articleSample?: string;
  conversationSample?: string;
  formState?: string;
}

// CREATE or UPDATE (upsert) voice context for a media account
export const upsertVoiceContext = async (data: CreateVoiceContextInput) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify user has access to the media account through workspace membership
    const mediaAccount = await prisma.mediaAccount.findFirst({
      where: {
        id: data.mediaAccountId,
        workspace: {
          OR: [
            { organization: { members: { some: { userId: session.user.id } } } },
            { users: { some: { id: session.user.id } } }
          ]
        }
      }
    });

    if (!mediaAccount) {
      return { result: null, error: "Unauthorized: Access to media account denied." };
    }

    const result = await prisma.voiceContext.upsert({
      where: { mediaAccountId: data.mediaAccountId },
      update: {
        textSample1: data.textSample1,
        textSample2: data.textSample2,
        textSample3: data.textSample3,
        styleSummary: data.styleSummary ?? undefined,
        backgroundSummary: data.backgroundSummary ?? undefined,
        role: data.role ?? undefined,
        targetAudience: data.targetAudience ?? undefined,
        goals: data.goals ?? undefined,
        achievements: data.achievements ?? undefined,
        articleSample: data.articleSample ?? undefined,
        conversationSample: data.conversationSample ?? undefined,
      },
      create: {
        mediaAccountId: data.mediaAccountId,
        textSample1: data.textSample1,
        textSample2: data.textSample2,
        textSample3: data.textSample3,
        styleSummary: data.styleSummary ?? null,
        backgroundSummary: data.backgroundSummary ?? null,
        role: data.role ?? null,
        targetAudience: data.targetAudience ?? null,
        goals: data.goals ?? null,
        achievements: data.achievements ?? null,
        articleSample: data.articleSample ?? null,
        conversationSample: data.conversationSample ?? null,
      },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: "Error saving voice context." };
  }
};

// READ voice context for a media account
export const getVoiceContext = async (mediaAccountId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const mediaAccount = await prisma.mediaAccount.findFirst({
      where: {
        id: mediaAccountId,
        workspace: {
          OR: [
            { organization: { members: { some: { userId: session.user.id } } } },
            { users: { some: { id: session.user.id } } }
          ]
        }
      }
    });

    if (!mediaAccount) {
      return { result: null, error: "Unauthorized: Access to media account denied." };
    }

    const result = await prisma.voiceContext.findUnique({
      where: { mediaAccountId },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: "Error reading voice context." };
  }
};

// DELETE voice context for a media account
export const deleteVoiceContext = async (mediaAccountId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const mediaAccount = await prisma.mediaAccount.findFirst({
      where: {
        id: mediaAccountId,
        workspace: {
          OR: [
            { organization: { members: { some: { userId: session.user.id } } } },
            { users: { some: { id: session.user.id } } }
          ]
        }
      }
    });

    if (!mediaAccount) {
      return { result: null, error: "Unauthorized: Access to media account denied." };
    }

    const result = await prisma.voiceContext.delete({
      where: { mediaAccountId },
    });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: "Error deleting voice context." };
  }
};
