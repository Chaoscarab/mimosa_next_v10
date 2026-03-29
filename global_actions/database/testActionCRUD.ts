'use server'

import { prisma } from "@/prisma";
import { auth } from "@/lib/auth-server";

export interface CreateTestActionInterface {
  mediaAccountId: string;
}

export interface TestActionWithDetails {
  id: number;
  mediaAccountId: string;
  createdAt: Date;
  updatedAt: Date;
  mediaAccount: {
    id: string;
    provider: string;
    name: string | null;
    status: string;
    workspace: {
      id: string;
      name: string;
    };
  };
}

// CREATE a test action
export const createTestAction = async (data: CreateTestActionInterface) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    // Verify the user has access to the media account
    const mediaAccount = await prisma.mediaAccount.findFirst({
      where: {
        id: data.mediaAccountId,
        workspace: {
          OR: [
            { organization: { members: { some: { userId: session.user.id } } } },
            { users: { some: { id: session.user.id } } }
          ]
        }
      },
      include: {
        workspace: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!mediaAccount) {
      throw new Error('Media account not found or access denied');
    }

    const testAction = await prisma.testAction.create({
      data: {
        mediaAccountId: data.mediaAccountId
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            provider: true,
            name: true,
            status: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    return {
      success: true,
      data: testAction
    };
  } catch (error) {
    console.error('Error creating test action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create test action'
    };
  }
};

// READ all test actions for a media account
export const getTestActionsByMediaAccount = async (mediaAccountId: string) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    // Verify the user has access to the media account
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
      throw new Error('Media account not found or access denied');
    }

    const testActions = await prisma.testAction.findMany({
      where: {
        mediaAccountId: mediaAccountId
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            provider: true,
            name: true,
            status: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return {
      success: true,
      data: testActions
    };
  } catch (error) {
    console.error('Error fetching test actions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch test actions'
    };
  }
};

// READ all test actions for a workspace
export const getTestActionsByWorkspace = async (workspaceId: string) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    // Verify the user has access to the workspace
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
      throw new Error('Workspace not found or access denied');
    }

    const testActions = await prisma.testAction.findMany({
      where: {
        mediaAccount: {
          workspaceId: workspaceId
        }
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            provider: true,
            name: true,
            status: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return {
      success: true,
      data: testActions
    };
  } catch (error) {
    console.error('Error fetching workspace test actions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch workspace test actions'
    };
  }
};

// READ a single test action
export const getTestActionById = async (id: number) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    const testAction = await prisma.testAction.findFirst({
      where: {
        id: id,
        mediaAccount: {
          workspace: {
            OR: [
              { organization: { members: { some: { userId: session.user.id } } } },
              { users: { some: { id: session.user.id } } }
            ]
          }
        }
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            provider: true,
            name: true,
            status: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!testAction) {
      throw new Error('Test action not found or access denied');
    }

    return {
      success: true,
      data: testAction
    };
  } catch (error) {
    console.error('Error fetching test action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch test action'
    };
  }
};

// DELETE a test action
export const deleteTestAction = async (id: number) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    // First verify the user has access to delete this test action
    const testAction = await prisma.testAction.findFirst({
      where: {
        id: id,
        mediaAccount: {
          workspace: {
            OR: [
              { organization: { members: { some: { userId: session.user.id } } } },
              { users: { some: { id: session.user.id } } }
            ]
          }
        }
      },
      include: {
        mediaAccount: {
          select: {
            id: true,
            provider: true,
            name: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (!testAction) {
      throw new Error('Test action not found or access denied');
    }

    // Delete the test action
    await prisma.testAction.delete({
      where: {
        id: id
      }
    });

    return {
      success: true,
      data: testAction
    };
  } catch (error) {
    console.error('Error deleting test action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete test action'
    };
  }
};

// DELETE all test actions for a media account
export const deleteTestActionsByMediaAccount = async (mediaAccountId: string) => {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      throw new Error('Unauthorized: User not authenticated');
    }

    // Verify the user has access to the media account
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
      throw new Error('Media account not found or access denied');
    }

    const deletedCount = await prisma.testAction.deleteMany({
      where: {
        mediaAccountId: mediaAccountId
      }
    });

    return {
      success: true,
      data: { deletedCount: deletedCount.count }
    };
  } catch (error) {
    console.error('Error deleting test actions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete test actions'
    };
  }
};