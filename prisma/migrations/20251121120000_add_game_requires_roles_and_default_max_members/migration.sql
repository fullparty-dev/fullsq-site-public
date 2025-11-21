-- AlterTable
ALTER TABLE "public"."games" ADD COLUMN "requiresRoles" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "roleIconType" TEXT;

-- AlterTable
ALTER TABLE "public"."max_members_rules" ADD COLUMN "defaultMaxMembers" INTEGER;

-- AlterTable
ALTER TABLE "public"."game_modes_info" ADD COLUMN "requiresRankRange" BOOLEAN NOT NULL DEFAULT false;

