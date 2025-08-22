const { PrismaClient } = require('@prisma/client');

// 環境変数の読み込み
require('dotenv').config();

const prisma = new PrismaClient();

async function checkMasterData() {
  try {
    console.log('🔍 マスターデータの確認中...\n');

    // ゲームデータ
    const gameCount = await prisma.game.count();
    console.log(`🎮 ゲーム数: ${gameCount}`);

    // デバイスデータ
    const deviceCount = await prisma.device.count();
    console.log(`💻 デバイス数: ${deviceCount}`);

    // VCツールデータ
    const vcToolCount = await prisma.vcTool.count();
    console.log(`🎧 VCツール数: ${vcToolCount}`);

    // 年齢グループデータ
    const ageGroupCount = await prisma.ageGroup.count();
    console.log(`👥 年齢グループ数: ${ageGroupCount}`);

    // ゲームランク情報
    const gameRankInfoCount = await prisma.gameRankInfo.count();
    console.log(`🏆 ゲームランク情報数: ${gameRankInfoCount}`);

    // ゲームモード
    const gameModeCount = await prisma.gameMode.count();
    console.log(`🎯 ゲームモード数: ${gameModeCount}`);

    // ゲームスタイルタグ
    const gameStyleTagsCount = await prisma.gameStyleTags.count();
    console.log(`🏷️ ゲームスタイルタグ数: ${gameStyleTagsCount}`);

    // ゲーム最大メンバー数
    const gameMaxMembersCount = await prisma.gameMaxMembers.count();
    console.log(`👥 ゲーム最大メンバー数設定: ${gameMaxMembersCount}`);

    // プラン
    const planCount = await prisma.plan.count();
    console.log(`💳 プラン数: ${planCount}`);

    // バッジ
    const badgeCount = await prisma.badge.count();
    console.log(`🏅 バッジ数: ${badgeCount}`);

    // ロール定義
    const roleDefinitionCount = await prisma.roleDefinition.count();
    console.log(`🎭 ロール定義数: ${roleDefinitionCount}`);

    // パーティステータス
    const partyStatusCount = await prisma.partyStatus.count();
    console.log(`📊 パーティステータス数: ${partyStatusCount}`);

    // パーティタイプ
    const partyTypeCount = await prisma.partyType.count();
    console.log(`🎮 パーティタイプ数: ${partyTypeCount}`);

    // ユーザーロール
    const userRoleCount = await prisma.userRole.count();
    console.log(`👤 ユーザーロール数: ${userRoleCount}`);

    // 関係タイプ
    const relationTypeCount = await prisma.relationType.count();
    console.log(`🤝 関係タイプ数: ${relationTypeCount}`);

    // ユーザーステータス
    const userStatusCount = await prisma.userStatus.count();
    console.log(`📈 ユーザーステータス数: ${userStatusCount}`);

    // アイテム
    const itemCount = await prisma.item.count();
    console.log(`🎁 アイテム数: ${itemCount}`);

    console.log('\n📊 詳細情報:');

    // ゲーム詳細
    if (gameCount > 0) {
      console.log('\n🎮 ゲーム一覧:');
      const games = await prisma.game.findMany();
      games.forEach(game => {
        console.log(`   - ${game.name} (${game.short})`);
      });
    }

    // デバイス詳細
    if (deviceCount > 0) {
      console.log('\n💻 デバイス一覧:');
      const devices = await prisma.device.findMany();
      devices.forEach(device => {
        console.log(`   - ${device.name}`);
      });
    }

    // VCツール詳細
    if (vcToolCount > 0) {
      console.log('\n🎧 VCツール一覧:');
      const vcTools = await prisma.vcTool.findMany();
      vcTools.forEach(tool => {
        console.log(`   - ${tool.name}`);
      });
    }

    // 年齢グループ詳細
    if (ageGroupCount > 0) {
      console.log('\n👥 年齢グループ一覧:');
      const ageGroups = await prisma.ageGroup.findMany();
      ageGroups.forEach(group => {
        console.log(`   - ${group.name}`);
      });
    }

    // プラン詳細
    if (planCount > 0) {
      console.log('\n💳 プラン一覧:');
      const plans = await prisma.plan.findMany();
      plans.forEach(plan => {
        console.log(`   - ${plan.name}: ${plan.price}円`);
      });
    }

    // アイテム詳細
    if (itemCount > 0) {
      console.log('\n🎁 アイテム一覧:');
      const items = await prisma.item.findMany();
      items.forEach(item => {
        console.log(`   - ${item.name}: ${item.price}円 (${item.category})`);
      });
    }

    console.log('\n✅ マスターデータ確認完了');

  } catch (error) {
    console.error('❌ マスターデータ確認エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
checkMasterData();
