'use server'
import { prisma } from "@/prisma";
import { auth } from "@/lib/auth-server";
import { Provider } from "react-redux";


interface MediaAccountInterface {
    workspaceId: string;
    provider: string;
    providerId: string;
    processUrl?: string;
    name?: string;
    status?: string;
}


// CREATE
export const createMediaAccount = async (data: MediaAccountInterface) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }
  try {
    const result = await prisma.mediaAccount.create({ data });
    return { result, error: null };
  } catch (error) {
    return { result: null, error };
  }
};

// READ (by id)
export const readworkspaceMediaAccounts = async (workspace: string) => {
    const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }
  let id = session?.user?.id

  try {
    const result = await prisma.mediaAccount.findMany({ 
        where: { workspaceId: workspace },
        select: {
            id: true,
            name: true,
            status: true,
            provider: true,
            processUrl: true
        }

     });

    return { result, error: null };
  } catch (error) {
    return { result: null, error: "error reading Media Account"};
  }
};

export const readworkspaceURL = async (workspace: string) => {
    const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const result = await prisma.mediaAccount.findMany({ 
        where: { 
          workspaceId: workspace,
          provider: "LINKEDIN"
         },
        select: {
            id: true,
            name: true,
            status: true,
            provider: true,
            processUrl: true
        }

     });
     
    return { result, error: null };
  } catch (error) {
    return { result: null, error: "error reading Media Account"};
  }
};

export const getMediaAccount = async (id: string) => {

  try {
    const result = await prisma.mediaAccount.findUnique({ where: { id } });
    return { result, error: null };
  } catch (error) {
    return { result: null, error: "error reading Media Account"};
  }
};


export const getWorkspaceMediaAccounts = async (id: string) => {
  const session = await auth();
  if (!session?.user?.id) {
    return { result: null, error: "Unauthorized: No user session found." };
  }

  try {
    const result = await prisma.mediaAccount.findMany({
       where: { 
        workspaceId: id
     },
     select: {
      id: true,
      workspaceId: true,
      provider: true,
      name: true
     }
    
    });
    return { result, error: null };
  } catch (error) {
    return { result: null, error: "error reading Media Account"};
  }


  
}

// UPDATE
export const updateMediaAccount = async (
  id: string,
  data: Partial<{
    provider: string;
    providerId: string;
    processUrl?: string;
    name?: string;
    status?: string;
  }>
) => {
  try {
    const result = await prisma.mediaAccount.update({
      where: { id },
      data,
    });
    return { result, error: null };
  } catch (error) {
    return { result: null, error };
  }
};

// DELETE
export const deleteMediaAccount = async (id: string) => {
  try {
    const result = await prisma.mediaAccount.delete({ where: { id } });
    return { result, error: null };
  } catch (error) {
    return { result: null, error };
  }
};