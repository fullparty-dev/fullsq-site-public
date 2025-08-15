-- CreateTable
CREATE TABLE "public"."users" (
    "id" TEXT NOT NULL,
    "displayID" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "bannerUrl" TEXT,
    "bio" TEXT,
    "clipUrl" TEXT,
    "devices" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,
    "termsAcceptedAt" TIMESTAMP(3) NOT NULL,
    "isFirstLoginComplete" BOOLEAN NOT NULL DEFAULT false,
    "inviteCode" TEXT NOT NULL,
    "usedInviteCode" TEXT,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_accounts" (
    "userId" TEXT NOT NULL,
    "accountStatus" TEXT NOT NULL,
    "loginCount" INTEGER NOT NULL DEFAULT 0,
    "lastLoginAt" TIMESTAMP(3),
    "firstLoginAt" TIMESTAMP(3),
    "planType" TEXT NOT NULL,
    "premiumStartAt" TIMESTAMP(3),
    "premiumEndAt" TIMESTAMP(3),
    "coinBalance" INTEGER NOT NULL DEFAULT 0,
    "role" TEXT NOT NULL DEFAULT 'user',
    "accountRestrictionLevel" TEXT NOT NULL DEFAULT 'none',
    "specialFlags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "promoCodeHistory" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_accounts_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."user_game_profiles" (
    "userId" TEXT NOT NULL,
    "ingameId" JSONB NOT NULL,
    "vcId" JSONB NOT NULL,
    "ownedGames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ownedVcTools" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isDiscordLinked" BOOLEAN NOT NULL DEFAULT false,
    "lastMatchedUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "hostedPartyCount" INTEGER NOT NULL DEFAULT 0,
    "joinedPartyCount" INTEGER NOT NULL DEFAULT 0,
    "reputationScore" INTEGER NOT NULL DEFAULT 0,
    "joinedPartyIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_game_profiles_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."user_settings" (
    "userId" TEXT NOT NULL,
    "notificationPrefs" JSONB NOT NULL,
    "dmPreference" TEXT NOT NULL DEFAULT 'anyone',
    "friendRequestPreference" TEXT NOT NULL DEFAULT 'anyone',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."user_relations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetUserId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "friendMemo" TEXT,
    "partyReview" JSONB,

    CONSTRAINT "user_relations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_profiles" (
    "userId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "learnedJoinProfile" JSONB NOT NULL,
    "activeHoursHistogram" JSONB NOT NULL,
    "learnedFilterBias" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "playStyleTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "postStyleTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "joinStyleTags" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."parties" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "gameTitle" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "requireFull" BOOLEAN NOT NULL DEFAULT false,
    "maxMembers" INTEGER NOT NULL,
    "acceptedDevices" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rankRange" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "vcTool" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "isFullConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'open',
    "endedAt" TIMESTAMP(3),
    "isRated" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "styleTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ageGroup" TEXT,
    "roles" JSONB,

    CONSTRAINT "parties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."party_members" (
    "id" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),

    CONSTRAINT "party_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."direct_messages" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "direct_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."party_chat_messages" (
    "id" TEXT NOT NULL,
    "partyId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "party_chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."dm_logs" (
    "id" TEXT NOT NULL,
    "userId1" TEXT NOT NULL,
    "userId2" TEXT NOT NULL,
    "lastSentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReadAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dm_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."report_logs" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "targetUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'pending',

    CONSTRAINT "report_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."items" (
    "itemId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "isLimited" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER,

    CONSTRAINT "items_pkey" PRIMARY KEY ("itemId")
);

-- CreateTable
CREATE TABLE "public"."shop_item_globals" (
    "itemId" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_item_globals_pkey" PRIMARY KEY ("itemId")
);

-- CreateTable
CREATE TABLE "public"."shop_item_users" (
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "offeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_item_users_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."user_items" (
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_items_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."user_item_equipped" (
    "userId" TEXT NOT NULL,
    "badgeId" TEXT,
    "frameId" TEXT,
    "titleId" TEXT,

    CONSTRAINT "user_item_equipped_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "public"."coin_transactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coin_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "linkUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."games" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "short" TEXT NOT NULL,
    "iconUrl" TEXT NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."game_rank_infos" (
    "gameId" TEXT NOT NULL,
    "ranks" JSONB NOT NULL,

    CONSTRAINT "game_rank_infos_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "features" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."badges" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."role_definitions" (
    "gameId" TEXT NOT NULL,
    "roles" JSONB NOT NULL,

    CONSTRAINT "role_definitions_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."vc_tools" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "iconUrl" TEXT NOT NULL,

    CONSTRAINT "vc_tools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."game_modes" (
    "gameId" TEXT NOT NULL,
    "modes" JSONB NOT NULL,

    CONSTRAINT "game_modes_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."game_max_members" (
    "gameId" TEXT NOT NULL,
    "modes" JSONB NOT NULL,

    CONSTRAINT "game_max_members_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."game_play_styles" (
    "gameId" TEXT NOT NULL,
    "playStyles" JSONB NOT NULL,

    CONSTRAINT "game_play_styles_pkey" PRIMARY KEY ("gameId")
);

-- CreateTable
CREATE TABLE "public"."devices" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "iconUrl" TEXT NOT NULL,

    CONSTRAINT "devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."age_stances" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "age_stances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_displayID_key" ON "public"."users"("displayID");

-- CreateIndex
CREATE UNIQUE INDEX "users_inviteCode_key" ON "public"."users"("inviteCode");

-- CreateIndex
CREATE UNIQUE INDEX "user_relations_userId_targetUserId_key" ON "public"."user_relations"("userId", "targetUserId");

-- CreateIndex
CREATE UNIQUE INDEX "party_members_partyId_userId_key" ON "public"."party_members"("partyId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "dm_logs_userId1_userId2_key" ON "public"."dm_logs"("userId1", "userId2");

-- CreateIndex
CREATE UNIQUE INDEX "shop_item_users_userId_itemId_key" ON "public"."shop_item_users"("userId", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "user_items_userId_itemId_key" ON "public"."user_items"("userId", "itemId");

-- AddForeignKey
ALTER TABLE "public"."user_accounts" ADD CONSTRAINT "user_accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_game_profiles" ADD CONSTRAINT "user_game_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_settings" ADD CONSTRAINT "user_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_relations" ADD CONSTRAINT "user_relations_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_relations" ADD CONSTRAINT "user_relations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."parties" ADD CONSTRAINT "parties_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."party_members" ADD CONSTRAINT "party_members_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "public"."parties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."party_members" ADD CONSTRAINT "party_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."direct_messages" ADD CONSTRAINT "direct_messages_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."direct_messages" ADD CONSTRAINT "direct_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."party_chat_messages" ADD CONSTRAINT "party_chat_messages_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "public"."parties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."party_chat_messages" ADD CONSTRAINT "party_chat_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."dm_logs" ADD CONSTRAINT "dm_logs_userId1_fkey" FOREIGN KEY ("userId1") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."dm_logs" ADD CONSTRAINT "dm_logs_userId2_fkey" FOREIGN KEY ("userId2") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."report_logs" ADD CONSTRAINT "report_logs_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."report_logs" ADD CONSTRAINT "report_logs_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."shop_item_globals" ADD CONSTRAINT "shop_item_globals_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "public"."items"("itemId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."shop_item_users" ADD CONSTRAINT "shop_item_users_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "public"."items"("itemId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."shop_item_users" ADD CONSTRAINT "shop_item_users_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_items" ADD CONSTRAINT "user_items_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "public"."items"("itemId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_items" ADD CONSTRAINT "user_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_item_equipped" ADD CONSTRAINT "user_item_equipped_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."coin_transactions" ADD CONSTRAINT "coin_transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
