'use server'
import {prisma} from "@/prisma";
import { auth } from "@/lib/auth-server";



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

export const createWorkspace = async (workspaceName: string) => {
  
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
  
  let existingWorkspace = await prisma.workspace.findFirst({
    where: {
      name: workspaceName,
      ownerId: session.user.id // Ensure the workspace is unique for the user
    }})
    
  if(existingWorkspace) {
    return {result: null, error: "Workspace with this name already exists."};
  }

  // Remove ownerId from data to avoid Prisma type error
  let result = await prisma.workspace.create({
    data: {
      name: workspaceName, // Ensure 'name' is present
      owner: {
        connect: { id: session.user.id }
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
  owner: User;
}

export const readWorkspaceForUser = async () => {

  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }
  try{
        let result = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        workspacesOwned: {
          select: {
            id: true,
            name: true,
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
                first_name: true, // If you use first_name/last_name, select those instead
                last_name: true,
                id: true,
              }
            },
            owner: {
              select: {
                id: true,
                first_name: true, // If you use first_name/last_name, select those instead
                last_name: true,
              }
            }
          }
        },
        workspaces: {
          select: {
            id: true,
            name: true,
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
            owner: {
              select: {
                id: true,
                first_name: true, // If you use first_name/last_name, select those instead
                last_name: true,
              }
            }
          }
        }
      }
    });
    // Merge and deduplicate by workspace id
    const allWorkspaces = [
      ...(result?.workspacesOwned || []),
      ...(result?.workspaces || [])
    ];

    // Remove duplicates by id
    const uniqueWorkspaces = allWorkspaces.filter(
      (ws, idx, arr) => arr.findIndex(w => w.id === ws.id) === idx
    );
    return { result: uniqueWorkspaces, error: null };
  } catch (e) {
    return { result: null, error: 'error reading accounts' };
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

