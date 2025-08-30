/*
  Warnings:

  - The `roles` column on the `parties` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "public"."parties" DROP COLUMN "roles",
ADD COLUMN     "roles" TEXT[] DEFAULT ARRAY[]::TEXT[];
