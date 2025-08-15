/*
  Warnings:

  - You are about to drop the `age_stances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `game_play_styles` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "public"."age_stances";

-- DropTable
DROP TABLE "public"."game_play_styles";

-- CreateTable
CREATE TABLE "public"."game_style_tags" (
    "gameId" TEXT NOT NULL,
    "styleTags" JSONB NOT NULL,

    CONSTRAINT "game_style_tags_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."age_groups" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "age_groups_pkey" PRIMARY KEY ("id")
);
