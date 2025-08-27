-- AlterTable
ALTER TABLE "public"."notifications" ADD COLUMN     "category" TEXT,
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "priority" INTEGER NOT NULL DEFAULT 2;
