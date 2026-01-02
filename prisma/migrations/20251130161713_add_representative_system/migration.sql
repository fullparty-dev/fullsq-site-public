-- AlterTable: 代表者制のフィールドを追加
ALTER TABLE "party_members" ADD COLUMN "representativeMemberId" TEXT;
ALTER TABLE "party_members" ADD COLUMN "companionIndex" INTEGER;
ALTER TABLE "party_members" ADD COLUMN "isCompanion" BOOLEAN NOT NULL DEFAULT false;

-- AddForeignKey: 自己参照リレーション（代表者と仲間の関係）
ALTER TABLE "party_members" ADD CONSTRAINT "party_members_representativeMemberId_fkey" FOREIGN KEY ("representativeMemberId") REFERENCES "party_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateIndex: 代表者で検索する際のパフォーマンス向上
CREATE INDEX "party_members_representativeMemberId_idx" ON "party_members"("representativeMemberId");












