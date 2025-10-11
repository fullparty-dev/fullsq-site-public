-- AlterTable
ALTER TABLE "public"."parties" ADD COLUMN "creatorId" TEXT;

-- 既存のパーティーの作成者IDを設定
UPDATE "public"."parties" 
SET "creatorId" = (
  SELECT pm."userId" 
  FROM "public"."party_members" pm 
  WHERE pm."partyId" = "public"."parties"."id" 
  ORDER BY pm."joinedAt" ASC 
  LIMIT 1
)
WHERE "creatorId" IS NULL;

-- 作成者IDをNOT NULLに変更
ALTER TABLE "public"."parties" ALTER COLUMN "creatorId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "public"."parties" ADD CONSTRAINT "parties_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
