import { PrismaClient } from '@prisma/client'

// グローバル型の定義
interface GlobalWithPrisma {
  prisma: PrismaClient | undefined
}

const globalForPrisma = globalThis as unknown as GlobalWithPrisma

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: ['error'], // クエリログを無効化
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma 