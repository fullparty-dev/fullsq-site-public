-- CreateTable: 構造化されたマスターデータテーブル
CREATE TABLE "public"."ranks" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "rankId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "ranks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roles" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "iconType" TEXT,
    "iconUrl" TEXT,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."game_modes_info" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "modeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "game_modes_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."max_members_rules" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "modeId" TEXT NOT NULL,
    "maxMembers" INTEGER NOT NULL,

    CONSTRAINT "max_members_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."style_tags" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "style_tags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ranks_gameId_idx" ON "public"."ranks"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "ranks_gameId_rankId_key" ON "public"."ranks"("gameId", "rankId");

-- CreateIndex
CREATE INDEX "roles_gameId_idx" ON "public"."roles"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "roles_gameId_roleId_key" ON "public"."roles"("gameId", "roleId");

-- CreateIndex
CREATE INDEX "game_modes_info_gameId_idx" ON "public"."game_modes_info"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "game_modes_info_gameId_modeId_key" ON "public"."game_modes_info"("gameId", "modeId");

-- CreateIndex
CREATE INDEX "max_members_rules_gameId_idx" ON "public"."max_members_rules"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "max_members_rules_gameId_modeId_key" ON "public"."max_members_rules"("gameId", "modeId");

-- CreateIndex
CREATE INDEX "style_tags_gameId_idx" ON "public"."style_tags"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "style_tags_gameId_tagId_key" ON "public"."style_tags"("gameId", "tagId");

-- AddForeignKey
ALTER TABLE "public"."ranks" ADD CONSTRAINT "ranks_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."roles" ADD CONSTRAINT "roles_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."game_modes_info" ADD CONSTRAINT "game_modes_info_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."max_members_rules" ADD CONSTRAINT "max_members_rules_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."max_members_rules" ADD CONSTRAINT "max_members_rules_gameId_modeId_fkey" FOREIGN KEY ("gameId", "modeId") REFERENCES "public"."game_modes_info"("gameId", "modeId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."style_tags" ADD CONSTRAINT "style_tags_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "public"."games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

