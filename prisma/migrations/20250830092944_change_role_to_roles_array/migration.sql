/*
  Warnings:

  - You are about to drop the column `role` on the `party_members` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."party_members" DROP COLUMN "role",
ADD COLUMN     "roles" TEXT[] DEFAULT ARRAY[]::TEXT[];
