import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Set it in .env.local or the environment.`);
  }
  return value;
}

const adapter = new PrismaMariaDb({
  host: requiredEnv("DB_HOST"),
  port: Number(process.env.DB_PORT || "3306"),
  user: requiredEnv("DB_USER"),
  password: process.env.DB_PASSWORD || "",
  database: requiredEnv("DB_NAME"),
  connectionLimit: 10,
});

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
