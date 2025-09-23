#!/usr/bin/env ts-node

/**
 * データベース内の大文字小文字を正規化するスクリプト
 * 全てのEnum値を小文字に統一
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function normalizeCase() {
  console.log('🔄 データベースの大文字小文字正規化開始...');

  try {
    // 1. パーティの type を小文字に変換
    console.log('📝 パーティのtype正規化中...');
    await prisma.$executeRaw`
      UPDATE parties 
      SET type = LOWER(type)
      WHERE type != LOWER(type)
    `;

    // 2. パーティの vcTool を小文字に変換
    console.log('📝 パーティのvcTool正規化中...');
    await prisma.$executeRaw`
      UPDATE parties 
      SET "vcTool" = LOWER("vcTool")
      WHERE "vcTool" != LOWER("vcTool")
    `;

    // 3. パーティの acceptedDevices を小文字に変換
    console.log('📝 パーティのacceptedDevices正規化中...');
    const parties = await prisma.party.findMany({
      select: { id: true, acceptedDevices: true }
    });

    for (const party of parties) {
      if (party.acceptedDevices && party.acceptedDevices.length > 0) {
        const normalizedDevices = party.acceptedDevices.map(device => 
          typeof device === 'string' ? device.toLowerCase() : device
        );
        
        await prisma.party.update({
          where: { id: party.id },
          data: { acceptedDevices: normalizedDevices }
        });
      }
    }

    // 4. UserVcId の vcToolId を小文字に変換
    console.log('📝 ユーザーVCツールID正規化中...');
    await prisma.$executeRaw`
      UPDATE user_vc_ids 
      SET "vcToolId" = LOWER("vcToolId")
      WHERE "vcToolId" != LOWER("vcToolId")
    `;

    // 5. 統計情報の出力
    const stats = {
      totalParties: await prisma.party.count(),
      totalVcIds: await prisma.userVcId.count()
    };

    console.log('✅ 正規化完了！');
    console.log('📊 統計:');
    console.log(`   - パーティ総数: ${stats.totalParties}`);
    console.log(`   - ユーザーVCID総数: ${stats.totalVcIds}`);

    // 6. 確認のため最新データを表示
    console.log('\n🔍 正規化後のサンプルデータ:');
    const sampleParty = await prisma.party.findFirst({
      select: { id: true, type: true, vcTool: true, acceptedDevices: true },
      orderBy: { createdAt: 'desc' }
    });
    console.log(JSON.stringify(sampleParty, null, 2));

  } catch (error) {
    console.error('❌ 正規化エラー:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
normalizeCase().then(() => {
  console.log('🎉 データベース正規化完了！');
  process.exit(0);
});
