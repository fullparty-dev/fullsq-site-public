/*
  Warnings:

  - You are about to drop the column `ingameId` on the `user_game_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `vcId` on the `user_game_profiles` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."user_game_profiles" DROP COLUMN "ingameId",
DROP COLUMN "vcId";
