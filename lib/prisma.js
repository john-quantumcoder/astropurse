import { PrismaClient } from "@prisma/client";

/**
 * AstroPurse Prisma Client Configuration
 * Prevents multiple instances of Prisma Client in development (HMR).
 */
const globalForPrisma = globalThis;

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    // Optional: Add connection pool tuning here if using a serverless DB like Neon or Supabase
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}

/**
 * Pro-Tip: 
 * If using Neon/Supabase with connection pooling, ensure your 
 * DATABASE_URL in .env ends with ?pgbouncer=true or uses the 
 * specific pooling port (usually 6543 or 5432).
 */