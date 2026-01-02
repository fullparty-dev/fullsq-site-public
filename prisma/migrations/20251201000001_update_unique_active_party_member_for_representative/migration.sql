-- Update unique_active_party_member constraint to allow representative system
-- In the representative system, a user can have multiple active PartyMember records
-- (one as representative and multiple as companions) in the same party
-- So we need to allow multiple active memberships, but only one as a representative per party

-- Drop the existing unique_active_party_member index
DROP INDEX IF EXISTS "unique_active_party_member";

-- Create a new conditional unique index that only applies to non-companion members
-- This ensures that a user can only be a representative in one active party at a time
-- But allows multiple companion records in the same party
CREATE UNIQUE INDEX "unique_active_party_member" 
ON "party_members"("userId") 
WHERE "leftAt" IS NULL AND "isCompanion" = false;












