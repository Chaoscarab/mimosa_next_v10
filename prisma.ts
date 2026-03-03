import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

const connectionString = process.env.DATABASE_URL

const pool = new Pool({ 
  connectionString,
  ssl: process.env.NODE_ENV === 'production' 
    ? { 
        rejectUnauthorized: false,
        // Accept self-signed certificates from RDS/managed databases
      } 
    : false,
  // Increase connection limits for production
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
})
const adapter = new PrismaPg(pool)

export const prisma = globalForPrisma.prisma || new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  errorFormat: 'pretty',
})

// Only set global reference in development
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}