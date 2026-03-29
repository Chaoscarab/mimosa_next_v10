'use server'

import { prisma } from "@/prisma";
import { auth } from "@/lib/auth-server";

export interface CreatePostInterface {
  mediaAccountId: string;
  text: string;
  externalLink?: string;
  asOrganization?: string;
  provider?: string;
  postDate?: Date;
  timezone?: string;
}

export interface PostWithFiles {
  id: string;
  mediaAccountId: string;
  text: string | null;
  externalLink: string | null;
  asOrganization: string | null;
  provider: string;
  postDate: Date | null;
  posted: Date | null;
  createdAt: Date;
  updatedAt: Date;
  mediaAccount: {
    id: string;
    name: string | null;
    provider: string;
    status: string;
  };
  postAttached: {
    file: {
      id: string;
      filename: string;
      fileSize: number | null;
      mimeType: string;
      s3Location: string;
    };
  }[];
  mentions: {
    id: string;
    name: string;
    profileId: string;
    isCompany: boolean | null;
  }[];
}

// CREATE a scheduled post
export const createScheduledPost = async (data: CreatePostInterface) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify that the user has access to the media account through workspace membership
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

    const result = await prisma.post.create({
      data: {
        ...data,
        provider: data.provider || mediaAccount.provider
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            name: true,
            provider: true,
            status: true
          }
        },
        postAttached: {
          include: {
            file: true
          }
        },
        mentions: true
      }
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error creating scheduled post:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

// READ scheduled posts for a workspace
export const getWorkspaceScheduledPosts = async (workspaceId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify user has access to the workspace
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        OR: [
          { organization: { members: { some: { userId: session.user.id } } } },
          { users: { some: { id: session.user.id } } }
        ]
      }
    });

    if (!workspace) {
      return { result: null, error: "Unauthorized: Access to workspace denied." };
    }

    const result = await prisma.post.findMany({
      where: {
        mediaAccount: {
          workspaceId: workspaceId
        },
        posted: null // Only get scheduled posts that haven't been posted yet
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            name: true,
            provider: true,
            status: true
          }
        },
        postAttached: {
          include: {
            file: {
              select: {
                id: true,
                filename: true,
                fileSize: true,
                mimeType: true,
                s3Location: true
              }
            }
          }
        },
        mentions: {
          select: {
            id: true,
            name: true,
            profileId: true,
            isCompany: true
          }
        }
      },
      orderBy: [
        { postDate: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error getting scheduled posts:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

// READ scheduled posts for a specific media account
export const getMediaAccountPosts = async (mediaAccountId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify user has access to the media account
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

    const result = await prisma.post.findMany({
      where: {
        mediaAccountId: mediaAccountId
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            name: true,
            provider: true,
            status: true
          }
        },
        postAttached: {
          include: {
            file: {
              select: {
                id: true,
                filename: true,
                fileSize: true,
                mimeType: true,
                s3Location: true
              }
            }
          }
        },
        mentions: {
          select: {
            id: true,
            name: true,
            profileId: true,
            isCompany: true
          }
        }
      },
      orderBy: [
        { postDate: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error getting media account posts:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

// UPDATE a scheduled post
export const updateScheduledPost = async (postId: string, data: Partial<CreatePostInterface>) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify user has access to the post
    const post = await prisma.post.findFirst({
      where: {
        id: postId,
        mediaAccount: {
          workspace: {
            OR: [
              { organization: { members: { some: { userId: session.user.id } } } },
              { users: { some: { id: session.user.id } } }
            ]
          }
        }
      }
    });

    if (!post) {
      return { result: null, error: "Unauthorized: Access to post denied." };
    }

    // Don't allow updating posts that have already been posted
    if (post.posted) {
      return { result: null, error: "Cannot update a post that has already been published." };
    }

    const result = await prisma.post.update({
      where: { id: postId },
      data,
      include: {
        mediaAccount: {
          select: {
            id: true,
            name: true,
            provider: true,
            status: true
          }
        },
        postAttached: {
          include: {
            file: true
          }
        },
        mentions: true
      }
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error updating scheduled post:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

// DELETE a scheduled post
export const deleteScheduledPost = async (postId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    // Verify user has access to the post
    const post = await prisma.post.findFirst({
      where: {
        id: postId,
        mediaAccount: {
          workspace: {
            OR: [
              { organization: { members: { some: { userId: session.user.id } } } },
              { users: { some: { id: session.user.id } } }
            ]
          }
        }
      }
    });

    if (!post) {
      return { result: null, error: "Unauthorized: Access to post denied." };
    }

    // Don't allow deleting posts that have already been posted
    if (post.posted) {
      return { result: null, error: "Cannot delete a post that has already been published." };
    }

    const result = await prisma.post.delete({
      where: { id: postId }
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error deleting scheduled post:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};

// Mark a post as published
export const markPostAsPublished = async (postId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const result = await prisma.post.update({
      where: { id: postId },
      data: {
        posted: new Date()
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            name: true,
            provider: true,
            status: true
          }
        }
      }
    });

    return { result, error: null };
  } catch (error) {
    console.error("Error marking post as published:", error);
    return { result: null, error: error instanceof Error ? error.message : "Unknown error" };
  }
};