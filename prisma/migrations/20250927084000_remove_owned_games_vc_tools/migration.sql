-- Remove unused ownedGames and ownedVcTools fields from user_game_profiles table
ALTER TABLE "user_game_profiles" DROP COLUMN IF EXISTS "ownedGames";
ALTER TABLE "user_game_profiles" DROP COLUMN IF EXISTS "ownedVcTools";
