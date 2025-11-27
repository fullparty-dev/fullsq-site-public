-- CreateIndex: Partial unique constraint to prevent users from joining multiple active parties
-- This constraint ensures that a user can only have one active party membership (where leftAt IS NULL)
-- Note: IF NOT EXISTS is not supported for CREATE INDEX, so we use DROP IF EXISTS first
DROP INDEX IF EXISTS "public"."unique_active_party_member";

CREATE UNIQUE INDEX "unique_active_party_member" 
ON "public"."party_members"("userId") 
WHERE "leftAt" IS NULL;

