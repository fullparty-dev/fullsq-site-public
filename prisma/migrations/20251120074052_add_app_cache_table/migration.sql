-- CreateTable
CREATE TABLE "app_cache" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_cache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "app_cache_expiresAt_idx" ON "app_cache"("expiresAt");

