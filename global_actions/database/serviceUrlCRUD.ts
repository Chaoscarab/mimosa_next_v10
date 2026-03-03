import {prisma} from "@/prisma";

// Types for input validation
export interface CreateServiceURLInput {
  publicIP: string;
  token: string;
}

export interface UpdateServiceURLInput {
  publicIP?: string;
  token?: string;
}

export interface ServiceURLFilters {
  publicIP?: string;
  token?: string;
  createdAt?: {
    gte?: Date;
    lte?: Date;
  };
}

// CREATE - Create a new ServiceURL
export async function createServiceURL(data: CreateServiceURLInput) {
  try {
    const serviceURL = await prisma.serviceURL.create({
      data: {
        publicIP: data.publicIP,
        token: data.token,
      },
    });
    return serviceURL;
  } catch (error) {
    // Use proper logging instead of console.error in production
    throw new Error('Failed to create ServiceURL');
  }
}

// READ - Get all ServiceURLs with optional filtering
export async function getAllServiceURLs(
  filters?: ServiceURLFilters,
  limit?: number,
  offset?: number
) {
  try {
    const where: any = {};
    
    if (filters) {
      if (filters.publicIP) {
        where.publicIP = filters.publicIP;
      }
      if (filters.token) {
        where.token = filters.token;
      }
      if (filters.createdAt) {
        where.createdAt = filters.createdAt;
      }
    }

    const serviceURLs = await prisma.serviceURL.findMany({
      where,
      take: limit,
      skip: offset,
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    return serviceURLs;
  } catch (error) {
    console.error('Error fetching ServiceURLs:', error);
    throw new Error('Failed to fetch ServiceURLs');
  }
}

// READ - Get a single ServiceURL by ID
export async function getServiceURLById(id: string) {
  try {
    const serviceURL = await prisma.serviceURL.findUnique({
      where: {
        id,
      },
    });
    return serviceURL;
  } catch (error) {
    console.error('Error fetching ServiceURL by ID:', error);
    throw new Error('Failed to fetch ServiceURL');
  }
}

// READ - Get ServiceURL by public IP
export async function getServiceURLByPublicIP(publicIP: string) {
  try {
    const serviceURL = await prisma.serviceURL.findFirst({
      where: {
        publicIP,
      },
    });
    return serviceURL;
  } catch (error) {
    console.error('Error fetching ServiceURL by public IP:', error);
    throw new Error('Failed to fetch ServiceURL by public IP');
  }
}

// READ - Get ServiceURL by token
export async function getServiceURLByToken(token: string) {
  try {
    const serviceURL = await prisma.serviceURL.findFirst({
      where: {
        token,
      },
    });
    return serviceURL;
  } catch (error) {
    console.error('Error fetching ServiceURL by token:', error);
    throw new Error('Failed to fetch ServiceURL by token');
  }
}

// UPDATE - Update a ServiceURL by ID
export async function updateServiceURL(
  id: string,
  data: UpdateServiceURLInput
) {
  try {
    const serviceURL = await prisma.serviceURL.update({
      where: {
        id,
      },
      data: {
        ...data,
      },
    });
    return serviceURL;
  } catch (error) {
    console.error('Error updating ServiceURL:', error);
    throw new Error('Failed to update ServiceURL');
  }
}

// DELETE - Delete a ServiceURL by ID
export async function deleteServiceURL(id: string) {
  try {
    const serviceURL = await prisma.serviceURL.delete({
      where: {
        id,
      },
    });
    return serviceURL;
  } catch (error) {
    console.error('Error deleting ServiceURL:', error);
    throw new Error('Failed to delete ServiceURL');
  }
}

// DELETE - Delete multiple ServiceURLs by filter
export async function deleteServiceURLs(filters: ServiceURLFilters) {
  try {
    const where: any = {};
    
    if (filters.publicIP) {
      where.publicIP = filters.publicIP;
    }
    if (filters.token) {
      where.token = filters.token;
    }
    if (filters.createdAt) {
      where.createdAt = filters.createdAt;
    }

    const result = await prisma.serviceURL.deleteMany({
      where,
    });
    
    return result.count;
  } catch (error) {
    console.error('Error deleting ServiceURLs:', error);
    throw new Error('Failed to delete ServiceURLs');
  }
}

// UTILITY - Count ServiceURLs with optional filtering
export async function countServiceURLs(filters?: ServiceURLFilters){
  try {
    const where: any = {};
    
    if (filters) {
      if (filters.publicIP) {
        where.publicIP = filters.publicIP;
      }
      if (filters.token) {
        where.token = filters.token;
      }
      if (filters.createdAt) {
        where.createdAt = filters.createdAt;
      }
    }

    const count = await prisma.serviceURL.count({
      where,
    });
    
    return count;
  } catch (error) {
    console.error('Error counting ServiceURLs:', error);
    throw new Error('Failed to count ServiceURLs');
  }
}

// UTILITY - Check if ServiceURL exists
export async function serviceURLExists(id: string) {
  try {
    const serviceURL = await prisma.serviceURL.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });
    return !!serviceURL;
  } catch (error) {
    console.error('Error checking ServiceURL existence:', error);
    return false;
  }
}

// Clean up Prisma connection
export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}