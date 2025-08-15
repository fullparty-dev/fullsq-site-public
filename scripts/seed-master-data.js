const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// マスターデータをインポート
const masterDataValues = require('./master-data-values.js');

async function seedMasterData() {
  console.log('🌱 マスターデータの投入を開始します...');

  try {
    const {
      ALL_GAMES,
      ALL_PLANS,
      ALL_BADGES,
      ALL_ROLE_DEFINITIONS,
      ALL_VC_TOOLS,
      ALL_DEVICES,
      ALL_AGE_STANCES,
      ALL_PARTY_STATUSES,
      ALL_PARTY_TYPES,
      ALL_USER_ROLES,
      ALL_RELATION_TYPES,
      ALL_USER_STATUSES,
      ALL_GAME_MODES,
      GAME_MAX_MEMBERS,
      GAME_PLAY_STYLES,
      GAME_RANK_INFO
    } = masterDataValues;

    // 1. ゲーム情報
    console.log('📱 ゲーム情報を投入中...');
    for (const game of ALL_GAMES) {
      await prisma.game.upsert({
        where: { id: game.id },
        update: game,
        create: game,
      });
    }

    // 2. プラン情報
    console.log('💳 プラン情報を投入中...');
    for (const plan of ALL_PLANS) {
      await prisma.plan.upsert({
        where: { id: plan.id },
        update: plan,
        create: plan,
      });
    }

    // 3. バッジ情報
    console.log('🏆 バッジ情報を投入中...');
    for (const badge of ALL_BADGES) {
      await prisma.badge.upsert({
        where: { id: badge.id },
        update: badge,
        create: badge,
      });
    }

    // 4. VCツール情報
    console.log('🎤 VCツール情報を投入中...');
    for (const vcTool of ALL_VC_TOOLS) {
      await prisma.vcTool.upsert({
        where: { id: vcTool.id },
        update: vcTool,
        create: vcTool,
      });
    }

    // 5. デバイス情報
    console.log('🖥️ デバイス情報を投入中...');
    for (const device of ALL_DEVICES) {
      await prisma.device.upsert({
        where: { id: device.id },
        update: device,
        create: device,
      });
    }

    // 6. 年齢スタンス情報
    console.log('👥 年齢スタンス情報を投入中...');
    for (const ageStance of ALL_AGE_STANCES) {
      await prisma.ageStance.upsert({
        where: { id: ageStance.id },
        update: ageStance,
        create: ageStance,
      });
    }

    // 7. パーティ状態
    console.log('🎯 パーティ状態情報を投入中...');
    for (const partyStatus of ALL_PARTY_STATUSES) {
      await prisma.partyStatus.upsert({
        where: { id: partyStatus.id },
        update: partyStatus,
        create: partyStatus,
      });
    }

    // 8. パーティタイプ
    console.log('🎮 パーティタイプ情報を投入中...');
    for (const partyType of ALL_PARTY_TYPES) {
      await prisma.partyType.upsert({
        where: { id: partyType.id },
        update: partyType,
        create: partyType,
      });
    }

    // 9. ユーザーロール
    console.log('👤 ユーザーロール情報を投入中...');
    for (const userRole of ALL_USER_ROLES) {
      await prisma.userRole.upsert({
        where: { id: userRole.id },
        update: userRole,
        create: userRole,
      });
    }

    // 10. 関係タイプ
    console.log('🤝 関係タイプ情報を投入中...');
    for (const relationType of ALL_RELATION_TYPES) {
      await prisma.relationType.upsert({
        where: { id: relationType.id },
        update: relationType,
        create: relationType,
      });
    }

    // 11. ユーザー状態
    console.log('⚡ ユーザー状態情報を投入中...');
    for (const userStatus of ALL_USER_STATUSES) {
      await prisma.userStatus.upsert({
        where: { id: userStatus.id },
        update: userStatus,
        create: userStatus,
      });
    }

    // 12. ゲームモード情報
    console.log('🎮 ゲームモード情報を投入中...');
    for (const gameMode of ALL_GAME_MODES) {
      await prisma.gameMode.upsert({
        where: { gameId: gameMode.gameId },
        update: { modes: gameMode.modes },
        create: {
          gameId: gameMode.gameId,
          modes: gameMode.modes,
        },
      });
    }

    // 8. ゲーム最大人数情報
    console.log('👥 ゲーム最大人数情報を投入中...');
    for (const maxMember of GAME_MAX_MEMBERS) {
      await prisma.gameMaxMembers.upsert({
        where: { gameId: maxMember.gameId },
        update: { modes: maxMember.modes },
        create: {
          gameId: maxMember.gameId,
          modes: maxMember.modes,
        },
      });
    }

    // 9. ゲームプレイスタイル情報
    console.log('🎯 ゲームプレイスタイル情報を投入中...');
    for (const playStyle of GAME_PLAY_STYLES) {
      await prisma.gamePlayStyle.upsert({
        where: { gameId: playStyle.gameId },
        update: { playStyles: playStyle.playStyles },
        create: {
          gameId: playStyle.gameId,
          playStyles: playStyle.playStyles,
        },
      });
    }

    // 10. ゲームランク情報
    console.log('🏅 ゲームランク情報を投入中...');
    for (const rankInfo of GAME_RANK_INFO) {
      await prisma.gameRankInfo.upsert({
        where: { gameId: rankInfo.gameId },
        update: { ranks: rankInfo.ranks },
        create: {
          gameId: rankInfo.gameId,
          ranks: rankInfo.ranks,
        },
      });
    }

    // 11. ロール定義情報
    console.log('⚔️ ロール定義情報を投入中...');
    for (const roleDef of ALL_ROLE_DEFINITIONS) {
      await prisma.roleDefinition.upsert({
        where: { gameId: roleDef.gameId },
        update: { roles: roleDef.roles },
        create: {
          gameId: roleDef.gameId,
          roles: roleDef.roles,
        },
      });
    }

    console.log('✅ マスターデータの投入が完了しました！');

    // 投入されたデータの確認
    const counts = await Promise.all([
      prisma.game.count(),
      prisma.plan.count(),
      prisma.badge.count(),
      prisma.vcTool.count(),
      prisma.device.count(),
      prisma.ageStance.count(),
      prisma.gameMode.count(),
      prisma.gameMaxMembers.count(),
      prisma.gamePlayStyle.count(),
      prisma.gameRankInfo.count(),
      prisma.roleDefinition.count(),
    ]);

    console.log('\n📊 投入結果:');
    console.log(`  ゲーム: ${counts[0]}件`);
    console.log(`  プラン: ${counts[1]}件`);
    console.log(`  バッジ: ${counts[2]}件`);
    console.log(`  VCツール: ${counts[3]}件`);
    console.log(`  デバイス: ${counts[4]}件`);
    console.log(`  年齢スタンス: ${counts[5]}件`);
    console.log(`  ゲームモード: ${counts[6]}件`);
    console.log(`  ゲーム最大人数: ${counts[7]}件`);
    console.log(`  ゲームプレイスタイル: ${counts[8]}件`);
    console.log(`  ゲームランク: ${counts[9]}件`);
    console.log(`  ロール定義: ${counts[10]}件`);

  } catch (error) {
    console.error('❌ マスターデータ投入エラー:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  seedMasterData()
    .catch((error) => {
      console.error('シード実行エラー:', error);
      process.exit(1);
    });
}

module.exports = { seedMasterData };
