'use server'
import {prisma} from "@/prisma";
import { auth } from "@/lib/auth-server";

// ── Organization-level queries ─────────────────────────────────────────────

export interface OrganizationSummary {
  id: string;
  name: string;
  role: string;
  billingStatus: string;
  workspaceCount: number;
  totalAccounts: number;
  accountsNeedingAttention: number;
}

export const readOrganizationsForUser = async (): Promise<{ result: OrganizationSummary[] | null; error: string | null }> => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: session.user.id },
      include: {
        organization: {
          include: {
            workspaces: {
              select: {
                id: true,
                mediaAccounts: {
                  select: { status: true },
                },
              },
            },
          },
        },
      },
    });

    const orgs: OrganizationSummary[] = memberships.map((m) => {
      const allAccounts = m.organization.workspaces.flatMap((w) => w.mediaAccounts);
      return {
        id: m.organization.id,
        name: m.organization.name,
        role: m.role,
        billingStatus: m.organization.billingStatus,
        workspaceCount: m.organization.workspaces.length,
        totalAccounts: allAccounts.length,
        accountsNeedingAttention: allAccounts.filter((a) => a.status !== 'connected').length,
      };
    });

    return { result: orgs, error: null };
  } catch (e) {
    console.error('Error reading organizations via OrganizationMember:', e);

    // Fallback 1: new-schema raw SQL (works even if Prisma relation query fails).
    try {
      const rows = await prisma.$queryRaw<Array<{
        id: string;
        name: string | null;
        role: string | null;
        billingStatus: string | null;
        workspaceCount: bigint | number;
        totalAccounts: bigint | number;
        accountsNeedingAttention: bigint | number;
      }>>`
        SELECT
          om."organizationId" AS "id",
          COALESCE(o."name", 'My Organization') AS "name",
          COALESCE(om."role", 'member') AS "role",
          COALESCE(o."billingStatus", 'none') AS "billingStatus",
          COUNT(DISTINCT w."id")::bigint AS "workspaceCount",
          COUNT(ma."id")::bigint AS "totalAccounts",
          COUNT(*) FILTER (WHERE ma."status" IS NOT NULL AND ma."status" <> 'connected')::bigint AS "accountsNeedingAttention"
        FROM "OrganizationMember" om
        JOIN "Organization" o ON o."id" = om."organizationId"
        LEFT JOIN "Workspace" w ON w."organizationId" = o."id"
        LEFT JOIN "MediaAccount" ma ON ma."workspaceId" = w."id"
        WHERE om."userId" = ${session.user.id}
        GROUP BY om."organizationId", o."name", om."role", o."billingStatus"
      `;

      const orgs: OrganizationSummary[] = rows.map((row) => ({
        id: row.id,
        name: row.name ?? 'My Organization',
        role: row.role ?? 'member',
        billingStatus: row.billingStatus ?? 'none',
        workspaceCount: Number(row.workspaceCount),
        totalAccounts: Number(row.totalAccounts),
        accountsNeedingAttention: Number(row.accountsNeedingAttention),
      }));

      return { result: orgs, error: null };
    } catch (newSchemaFallbackError) {
      console.error('Error reading organizations via new-schema fallback:', newSchemaFallbackError);
    }

    // Fallback 2: legacy DB state during org-restructure rollout.
    // This supports environments where OrganizationMember/organizationId migration has not fully completed.
    try {
      const legacyRows = await prisma.$queryRaw<Array<{
        id: string;
        name: string | null;
        billingStatus: string | null;
        workspaceCount: bigint | number;
        totalAccounts: bigint | number;
        accountsNeedingAttention: bigint | number;
      }>>`
        SELECT
          o."id" AS "id",
          COALESCE(o."name", 'My Organization') AS "name",
          COALESCE(o."billingStatus", 'none') AS "billingStatus",
          COUNT(DISTINCT w."id")::bigint AS "workspaceCount",
          COUNT(ma."id")::bigint AS "totalAccounts",
          COUNT(*) FILTER (WHERE ma."status" IS NOT NULL AND ma."status" <> 'connected')::bigint AS "accountsNeedingAttention"
        FROM "Organization" o
        LEFT JOIN "Workspace" w ON w."ownerId" = o."userId"
        LEFT JOIN "MediaAccount" ma ON ma."workspaceId" = w."id"
        WHERE o."userId" = ${session.user.id}
        GROUP BY o."id", o."name", o."billingStatus"
      `;

      const orgs: OrganizationSummary[] = legacyRows.map((row) => ({
        id: row.id,
        name: row.name ?? 'My Organization',
        role: 'owner',
        billingStatus: row.billingStatus ?? 'none',
        workspaceCount: Number(row.workspaceCount),
        totalAccounts: Number(row.totalAccounts),
        accountsNeedingAttention: Number(row.accountsNeedingAttention),
      }));

      return { result: orgs, error: null };
    } catch (legacyError) {
      console.error('Error reading organizations via legacy fallback:', legacyError);
      return { result: null, error: 'Error reading organizations' };
    }
  }
};



// Example usage of createAccount with one user
/*
await createAccount({
  type: "business",
  provider: "google",
  providerAccountId: "google-acc-001",
  // ...other required Account fields...
  userIds: ["user123"], // <-- link to one user
  // mediaAccountIds: [...] // optional, if you want to link media accounts
});

*/

export const createWorkspace = async (workspaceName: string, organizationId: string) => {
  
  const session = await auth()
  if(!session?.user?.id){
    return {result: null, error: "Unauthorized: No user session found."};
  }
  //check if workspaceName is provided
  if(!workspaceName || workspaceName.trim() === '') {
    return {result: null, error: "Workspace name is required."};
  }
  
  if(workspaceName.length < 1 || workspaceName.length > 50) {
    return {result: null, error: "Workspace name must be between 1 and 50 characters."}
  }

  if(!organizationId) {
    return {result: null, error: "Organization ID is required."};
  }

  // Verify user is an owner or admin of the organization
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId,
        userId: session.user.id
      }
    }
  });

  if(!membership || (membership.role !== 'owner' && membership.role !== 'admin')) {
    return {result: null, error: "You don't have permission to create workspaces in this organization."};
  }

  let existingWorkspace = await prisma.workspace.findFirst({
    where: {
      name: workspaceName,
      organizationId: organizationId
    }})
    
  if(existingWorkspace) {
    return {result: null, error: "Workspace with this name already exists in this organization."};
  }

  let result = await prisma.workspace.create({
    data: {
      name: workspaceName,
      organization: {
        connect: { id: organizationId }
      },
    },
  });

  if(!result) {
    return {result: null, error: "Failed to create workspace."};
  }

  return {result: result, error: null}


};

export interface User {
  id: string;
  first_name: string;
  last_name: string;
}

export interface WorkspaceMediaAccount {
  id: string;
  provider: string;
  providerId: string;
  status: string;
  name?: string | null;
  processUrl?: string | null;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  mediaAccounts: WorkspaceMediaAccount[];
  users?: User[],
  organizationId: string;
}

export const readWorkspaceForUser = async () => {

  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }
  try{
    // Get all organizations the user is a member of
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: session.user.id },
      select: { organizationId: true }
    });
    const orgIds = memberships.map(m => m.organizationId);

    // Get workspaces that belong to user's orgs OR where user is directly assigned
    const workspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { organizationId: { in: orgIds } },
          { users: { some: { id: session.user.id } } }
        ]
      },
      select: {
        id: true,
        name: true,
        organizationId: true,
        mediaAccounts: {
          select: {
            id: true,
            provider: true,
            providerId: true,
            status: true,
            name: true,
            processUrl: true
          }
        },
        users: {
          select: {
            first_name: true,
            last_name: true,
            id: true,
          }
        }
      }
    });

    return { result: workspaces, error: null };
  } catch (e) {
    return { result: null, error: 'error reading accounts' };
  }
};

export const readWorkspacesForOrganization = async (organizationId: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  // Verify the user belongs to this organization
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
  });
  if (!membership) {
    return { result: null, error: "You are not a member of this organization." };
  }

  try {
    const workspaces = await prisma.workspace.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        organizationId: true,
        mediaAccounts: {
          select: {
            id: true,
            provider: true,
            providerId: true,
            status: true,
            name: true,
            processUrl: true,
          },
        },
        users: {
          select: { first_name: true, last_name: true, id: true },
        },
      },
    });
    return { result: workspaces, error: null };
  } catch (e) {
    return { result: null, error: 'Error reading workspaces for organization' };
  }
};


export const readUsersForWorkspace = async (id: string) => {
    const session = await auth()
  if(!session?.user?.id){
    return {result: null, error: "Unauthorized: No user session found."};
  }

  return await prisma.workspace.findUnique({
    where: { id: id },
    include: { users: true},
  });
};


export const deleteWorkspace = async (id: string) => {
    const session = await auth()
  if(!session?.user?.id){
    return {result: null, error: "Unauthorized: No user session found."};
  }

  // Verify user is owner/admin of the workspace's organization
  const workspace = await prisma.workspace.findUnique({
    where: { id },
    select: { organizationId: true }
  });

  if(!workspace) {
    return {result: null, error: "Workspace not found."};
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId: workspace.organizationId,
        userId: session.user.id
      }
    }
  });

  if(!membership || (membership.role !== 'owner' && membership.role !== 'admin')) {
    return {result: null, error: "You don't have permission to delete this workspace."};
  }

    return await prisma.workspace.delete({
        where: {
            id: id
        }
    });
};

// Add a user to an account
export const addUserToWorkspace = async (workspaceId: string, userId: string) => {
    const session = await auth()
  if(!session?.user?.id){
    return {result: null, error: "Unauthorized: No user session found."};
  }

  return await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      users: {
        connect: { id: userId }
      }
    }
  });
};

// Remove a user from an account
export const removeUserFromWorkspace = async (workspaceId: string, userId: string) => {

  return await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      users: {
        disconnect: { id: userId }
      }
    }
  });
};

// Add a media account to an account
export const addMediaAccountToWorkspace = async (workspaceId: string, mediaAccountId: string) => {

  return await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      mediaAccounts: {
        connect: { id: mediaAccountId }
      }
    }
  });
};

// Remove a media account from an account
export const removeMediaAccountFromWorkspace = async (workspaceId: string, mediaAccountId: string) => {

  return await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      mediaAccounts: {
        disconnect: { id: mediaAccountId }
      }
    }
  });
};

