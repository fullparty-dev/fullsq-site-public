-- CreateTable
CREATE TABLE "public"."user_game_ids" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_game_ids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_vc_ids" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "vcToolId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_vc_ids_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_game_ids_userId_gameId_key" ON "public"."user_game_ids"("userId", "gameId");

-- CreateIndex
CREATE UNIQUE INDEX "user_vc_ids_userId_vcToolId_key" ON "public"."user_vc_ids"("userId", "vcToolId");

-- AddForeignKey
ALTER TABLE "public"."user_game_ids" ADD CONSTRAINT "user_game_id_user_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_game_ids" ADD CONSTRAINT "user_game_id_profile_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user_game_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_vc_ids" ADD CONSTRAINT "user_vc_id_user_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_vc_ids" ADD CONSTRAINT "user_vc_id_profile_fkey" FOREIGN KEY ("userId") REFERENCES "public"."user_game_profiles"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
