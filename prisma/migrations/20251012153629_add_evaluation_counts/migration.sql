-- AlterTable
ALTER TABLE "user_game_profiles" ADD COLUMN "goodEvaluations" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "user_game_profiles" ADD COLUMN "badEvaluations" INTEGER NOT NULL DEFAULT 0;

