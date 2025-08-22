-- DropForeignKey
ALTER TABLE "public"."user_game_ids" DROP CONSTRAINT "user_game_id_user_fkey";

-- DropForeignKey
ALTER TABLE "public"."user_vc_ids" DROP CONSTRAINT "user_vc_id_user_fkey";

-- CreateTable
CREATE TABLE "public"."app_configs" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_configs_category_key_key" ON "public"."app_configs"("category", "key");

-- RenameForeignKey
ALTER TABLE "public"."user_game_ids" RENAME CONSTRAINT "user_game_id_profile_fkey" TO "user_game_id_user_fkey";

-- RenameForeignKey
ALTER TABLE "public"."user_vc_ids" RENAME CONSTRAINT "user_vc_id_profile_fkey" TO "user_vc_id_user_fkey";
