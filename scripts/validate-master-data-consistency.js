const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function validateMasterDataConsistency() {
  console.log('🔍 マスターデータ整合性検証を開始します...\n');

  try {
    // 1. マスターデータを取得
    console.log('📊 マスターデータを取得中...');
    const partyStatuses = await prisma.partyStatus.findMany();
    const partyTypes = await prisma.partyType.findMany();
    const games = await prisma.game.findMany();
    const vcTools = await prisma.vcTool.findMany();
    const devices = await prisma.device.findMany();

    const validStatusIds = new Set(partyStatuses.map(s => s.id));
    const validTypeIds = new Set(partyTypes.map(t => t.id));
    const validGameIds = new Set(games.map(g => g.id));
    const validVcToolIds = new Set(vcTools.map(v => v.id));
    const validDeviceIds = new Set(devices.map(d => d.id));

    console.log('✅ マスターデータ取得完了');
    console.log(`   - PartyStatus: ${validStatusIds.size}件`);
    console.log(`   - PartyType: ${validTypeIds.size}件`);
    console.log(`   - Game: ${validGameIds.size}件`);
    console.log(`   - VcTool: ${validVcToolIds.size}件`);
    console.log(`   - Device: ${validDeviceIds.size}件\n`);

    // 2. パーティデータの検証
    console.log('🎯 パーティデータの整合性チェック...');
    const parties = await prisma.party.findMany({
      select: {
        id: true,
        status: true,
        type: true,
        gameTitle: true,
        vcTool: true
      }
    });

    console.log(`📊 検証対象パーティ数: ${parties.length}件`);

    if (parties.length === 0) {
      console.log('ℹ️  パーティデータが存在しないため、テストデータを作成します...\n');
      await createTestPartyData();
      return await validateMasterDataConsistency(); // 再実行
    }

    let statusErrors = 0;
    let typeErrors = 0;
    let gameErrors = 0;
    let vcToolErrors = 0;

    for (const party of parties) {
      // Status チェック
      if (!validStatusIds.has(party.status)) {
        console.log(`❌ 無効なstatus: ${party.status} (Party ID: ${party.id})`);
        statusErrors++;
      }

      // Type チェック
      if (!validTypeIds.has(party.type)) {
        console.log(`❌ 無効なtype: ${party.type} (Party ID: ${party.id})`);
        typeErrors++;
      }

      // Game チェック (gameTitle を gameId として扱う)
      if (!validGameIds.has(party.gameTitle)) {
        console.log(`❌ 無効なgameTitle: ${party.gameTitle} (Party ID: ${party.id})`);
        gameErrors++;
      }

      // VcTool チェック
      if (party.vcTool && !validVcToolIds.has(party.vcTool)) {
        console.log(`❌ 無効なvcTool: ${party.vcTool} (Party ID: ${party.id})`);
        vcToolErrors++;
      }
    }

    // 3. ユーザーデータの検証
    console.log('\n👤 ユーザーデータの整合性チェック...');
    const users = await prisma.user.findMany({
      select: {
        id: true,
        devices: true
      }
    });

    console.log(`📊 検証対象ユーザー数: ${users.length}件`);

    let userDeviceErrors = 0;
    for (const user of users) {
      for (const deviceId of user.devices) {
        if (!validDeviceIds.has(deviceId)) {
          console.log(`❌ 無効なdevice: ${deviceId} (User ID: ${user.id})`);
          userDeviceErrors++;
        }
      }
    }

    // 4. 結果レポート
    console.log('\n📋 検証結果レポート:');
    console.log('='.repeat(50));
    console.log(`🎯 パーティ関連:`);
    console.log(`   Status エラー: ${statusErrors}件`);
    console.log(`   Type エラー: ${typeErrors}件`);
    console.log(`   Game エラー: ${gameErrors}件`);
    console.log(`   VcTool エラー: ${vcToolErrors}件`);
    console.log(`👤 ユーザー関連:`);
    console.log(`   Device エラー: ${userDeviceErrors}件`);

    const totalErrors = statusErrors + typeErrors + gameErrors + vcToolErrors + userDeviceErrors;
    if (totalErrors === 0) {
      console.log('\n🎉 全てのデータがマスターデータと整合性が取れています！');
    } else {
      console.log(`\n⚠️  合計 ${totalErrors}件の整合性エラーが見つかりました`);
    }

  } catch (error) {
    console.error('❌ 検証エラー:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function createTestPartyData() {
  console.log('🧪 テストパーティデータを作成中...');
  
  try {
    // 有効なユーザーIDを取得
    const users = await prisma.user.findMany({ select: { id: true }, take: 3 });
    if (users.length === 0) {
      console.log('⚠️  ユーザーが存在しないため、テストパーティを作成できません');
      return;
    }

    const testParties = [
      {
        id: 'test-party-1',
        hostId: users[0].id,
        gameTitle: 'apex',
        status: 'open',
        type: 'casual',
        startAt: new Date(),
        maxMembers: 3,
        vcTool: 'DISCORD',
        message: 'テストパーティ1 - 整合性検証用',
        acceptedDevices: ['PC', 'PS'],
        rankRange: [],
        styleTags: [],
      },
      {
        id: 'test-party-2',
        hostId: users[0].id,
        gameTitle: 'valorant',
        status: 'closed',
        type: 'rank',
        startAt: new Date(),
        maxMembers: 5,
        vcTool: 'IN_GAME',
        message: 'テストパーティ2 - 整合性検証用',
        acceptedDevices: ['PC'],
        rankRange: ['Gold', 'Platinum'],
        styleTags: ['tactical'],
      },
      {
        id: 'test-party-3',
        hostId: users[0].id,
        gameTitle: 'invalid_game', // 意図的に無効なゲームID
        status: 'open',
        type: 'other',
        startAt: new Date(),
        maxMembers: 4,
        vcTool: 'INVALID_VC', // 意図的に無効なVCツール
        message: 'テストパーティ3 - エラー検証用',
        acceptedDevices: ['INVALID_DEVICE'], // 意図的に無効なデバイス
        rankRange: [],
        styleTags: [],
      }
    ];

    for (const party of testParties) {
      await prisma.party.upsert({
        where: { id: party.id },
        update: party,
        create: party,
      });
    }

    console.log(`✅ ${testParties.length}件のテストパーティを作成しました`);
  } catch (error) {
    console.error('❌ テストデータ作成エラー:', error);
  }
}

// スクリプト実行
validateMasterDataConsistency()
  .catch(console.error);
