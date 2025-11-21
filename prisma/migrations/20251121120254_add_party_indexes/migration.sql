-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_party_status_idx" ON "public"."parties"("party_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_gameTitle_idx" ON "public"."parties"("gameTitle");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_party_status_gameTitle_idx" ON "public"."parties"("party_status", "gameTitle");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_party_status_gameTitle_type_idx" ON "public"."parties"("party_status", "gameTitle", "type");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_deletedAt_idx" ON "public"."parties"("deletedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "parties_createdAt_idx" ON "public"."parties"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_accounts_accountStatus_idx" ON "public"."user_accounts"("accountStatus");


