-- AlterTable: Add isSoloSq flag to parties table
ALTER TABLE "public"."parties" ADD COLUMN "isSoloSq" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable: Create SoloSqMatchQueue table
CREATE TABLE "public"."solo_sq_match_queue" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "modeId" TEXT NOT NULL,
    "maxMembers" INTEGER NOT NULL,
    "rankRange" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "acceptedDevices" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "vcTool" TEXT NOT NULL,
    "styleTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ageGroup" TEXT,
    "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startTime" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "matchedPartyId" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solo_sq_match_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: Unique constraint for user waiting status
CREATE UNIQUE INDEX "unique_user_waiting_status" ON "public"."solo_sq_match_queue"("userId", "status") WHERE "status" = 'waiting';

-- CreateIndex: Index for matching queries
CREATE INDEX "solo_sq_match_queue_status_gameId_modeId_startTime_idx" ON "public"."solo_sq_match_queue"("status", "gameId", "modeId", "startTime");

-- CreateIndex: Index for expiration checks
CREATE INDEX "solo_sq_match_queue_expiresAt_idx" ON "public"."solo_sq_match_queue"("expiresAt");

-- CreateIndex: Index for user queries
CREATE INDEX "solo_sq_match_queue_userId_status_idx" ON "public"."solo_sq_match_queue"("userId", "status");

-- AddForeignKey: Link to users table
ALTER TABLE "public"."solo_sq_match_queue" ADD CONSTRAINT "solo_sq_match_queue_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;















