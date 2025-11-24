-- AlterTable
ALTER TABLE "public"."parties" ADD COLUMN     "establishedAt" TIMESTAMP(3);

-- 既存データの移行: hasBeenEstablishedがtrueのパーティに対して、updatedAtをestablishedAtにコピー
-- 注意: これは近似値であり、正確な成立時刻ではない可能性があります
UPDATE "public"."parties"
SET "establishedAt" = "updatedAt"
WHERE "hasBeenEstablished" = true AND "establishedAt" IS NULL;

