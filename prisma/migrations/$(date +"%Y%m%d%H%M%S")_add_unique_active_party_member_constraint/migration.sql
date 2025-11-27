-- CreateIndex: Partial unique constraint to prevent users from joining multiple active parties
-- This constraint ensures that a user can only have one active party membership (where leftAt IS NULL)
CREATE UNIQUE INDEX "unique_active_party_member" 
ON "public"."party_members"("userId") 
WHERE "leftAt" IS NULL;

