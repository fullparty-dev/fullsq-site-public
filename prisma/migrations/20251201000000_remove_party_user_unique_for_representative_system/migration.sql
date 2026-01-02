-- Remove unique constraint on (partyId, userId) to allow representative system
-- In the representative system, a user can have multiple PartyMember records in the same party
-- (one as representative and multiple as companions)
DROP INDEX IF EXISTS "party_members_partyId_userId_key";

-- Create a conditional unique index that only applies to non-companion members
-- This ensures that a user can only be a representative once per party
CREATE UNIQUE INDEX "unique_party_user_non_companion" 
ON "party_members"("partyId", "userId") 
WHERE "isCompanion" = false;












