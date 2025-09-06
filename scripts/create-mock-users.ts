/**
 * クローズドベータ用モックユーザー作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-mock-users.ts
 */

import { PrismaClient } from '@prisma/client';
import { ALL_GAMES, ALL_GAME_MODES, GAME_MAX_MEMBERS, ALL_DEVICES, ALL_AGE_STANCES, GAME_PLAY_STYLES } from '../src/lib/constants/masterData';

const prisma = new PrismaClient();

// モックユーザー設定
const MOCK_USER_CONFIG = {
  totalUsers: 100, // 総ユーザー数
  targetGames: ['apex', 'valorant', 'ow2'], // 対象ゲーム（3ゲーム）
  vcTools: ['DISCORD', 'IN_GAME', 'PS_PARTY'], // VCツール
  partiesPerGameMode: 3, // ゲーム・モードあたりのパーティ数
  minMembersPerParty: 2, // パーティあたりの最小参加者数
  maxMembersPerParty: 6, // パーティあたりの最大参加者数
};

// 日本の名前リスト（100人分）
const JAPANESE_NAMES = [
  '田中太郎', '佐藤花子', '鈴木一郎', '高橋美咲', '渡辺健太',
  '伊藤さくら', '山田大輔', '中村あい', '小林慎一', '加藤みゆき',
  '吉田拓也', '山本優香', '松本直樹', '井上麻衣', '木村雄太',
  '林恵子', '森田和也', '清水由美', '斎藤健司', '阿部真理',
  '石川大樹', '岡田智子', '中島正義', '藤田恵美', '村上隆志',
  '近藤美穂', '坂本勇気', '福田さとみ', '西村拓海', '原田愛',
  '前田慎一', '長谷川美香', '藤原大輔', '岡本優子', '松井健太',
  '田村あい', '上田正義', '石田恵美', '小川隆志', '武田美穂',
  '青木健一', '新井さくら', '池田大輔', '石井美咲', '今井拓也',
  '上野優香', '内田直樹', '江藤麻衣', '大野雄太', '岡崎恵子',
  '小田和也', '河野由美', '菊地健司', '工藤真理', '後藤大樹',
  '佐々木智子', '佐野正義', '柴田恵美', '島田隆志', '白井美穂',
  '杉山勇気', '鈴木さとみ', '高木拓海', '竹内愛', '田辺慎一',
  '千葉美香', '中川大輔', '中野優子', '西田健太', '野口あい',
  '橋本正義', '林恵美', '原田隆志', '平野美穂', '深田勇気',
  '福島さとみ', '古川拓海', '星野愛', '松尾慎一', '三浦美香',
  '宮崎大輔', '村田優子', '森川健太', '安田あい', '山崎正義',
  '横山恵美', '吉川隆志', '渡部美穂', '和田勇気', '川上さとみ',
  '川下拓海', '川中愛', '川東慎一', '川西美香', '川北大輔',
  '川南優子', '川左健太', '川右あい', '川前正義', '川後恵美',
  '川上隆志', '川下美穂', '川中勇気', '川東さとみ', '川西拓海'
];

// モックメールアドレス生成
function generateMockEmail(name: string, index: number): string {
  const domains = ['gmail.com', 'yahoo.co.jp', 'hotmail.com', 'outlook.com'];
  const domain = domains[index % domains.length];
  const namePart = name.replace(/\s+/g, '').toLowerCase();
  return `mock_${namePart}_${index}@${domain}`;
}

// モックディスプレイID生成
function generateMockDisplayId(name: string, index: number): string {
  const namePart = name.replace(/\s+/g, '');
  return `${namePart}${String(index).padStart(3, '0')}`;
}

// ランダムな要素を選択
function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

// 複数のランダムな要素を選択
function getRandomElements<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// モックユーザー作成
async function createMockUser(name: string, index: number, isHost: boolean = false) {
  const email = generateMockEmail(name, index);
  const displayId = generateMockDisplayId(name, index);
  
  // ユニークなinviteCodeを生成
  const inviteCode = `MOCK${String(index).padStart(6, '0')}`;
  
  const user = await prisma.user.create({
    data: {
      displayID: displayId,
      name: name,
      email: email,
      createdBy: 'system',
      termsAcceptedAt: new Date(),
      isFirstLoginComplete: true,
      inviteCode: inviteCode,
      devices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1),
    }
  });

  // UserAccount作成
  await prisma.userAccount.create({
    data: {
      userId: user.id,
      accountStatus: 'active',
      loginCount: Math.floor(Math.random() * 50) + 1,
      lastLoginAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // 過去7日以内
      firstLoginAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // 過去30日以内
      planType: Math.random() > 0.8 ? 'PRO' : 'FREE', // 20%がPRO
      coinBalance: Math.floor(Math.random() * 1000),
      role: 'user',
    }
  });

  // UserGameProfile作成（ホストの場合は3ゲームを所有）
  const ownedGames = isHost 
    ? MOCK_USER_CONFIG.targetGames 
    : getRandomElements(MOCK_USER_CONFIG.targetGames, Math.floor(Math.random() * 3) + 1);
  
  const ownedVcTools = isHost 
    ? MOCK_USER_CONFIG.vcTools 
    : getRandomElements(MOCK_USER_CONFIG.vcTools, Math.floor(Math.random() * 2) + 1);

  await prisma.userGameProfile.create({
    data: {
      userId: user.id,
      ownedGames: ownedGames,
      ownedVcTools: ownedVcTools,
      isDiscordLinked: Math.random() > 0.5,
      hostedPartyCount: isHost ? Math.floor(Math.random() * 5) + 1 : Math.floor(Math.random() * 3),
      joinedPartyCount: Math.floor(Math.random() * 15) + 1,
      reputationScore: Math.floor(Math.random() * 100),
    }
  });

  // UserSettings作成
  await prisma.userSettings.create({
    data: {
      userId: user.id,
      notificationPrefs: {
        partyInvites: true,
        messages: true,
        systemUpdates: true,
      },
      dmPreference: getRandomElement(['anyone', 'friends', 'none']),
      friendRequestPreference: getRandomElement(['anyone', 'friends']),
    }
  });

  // UserProfile作成
  await prisma.userProfile.create({
    data: {
      userId: user.id,
      learnedJoinProfile: {},
      activeHoursHistogram: {
        '0': Math.floor(Math.random() * 10),
        '6': Math.floor(Math.random() * 10),
        '12': Math.floor(Math.random() * 10),
        '18': Math.floor(Math.random() * 10),
        '21': Math.floor(Math.random() * 10),
      },
      learnedFilterBias: [],
      playStyleTags: [],
      postStyleTags: [],
      joinStyleTags: [],
    }
  });

  return user;
}

// モックパーティ作成
async function createMockParty(hostId: string, gameId: string, modeId: string) {
  const game = ALL_GAMES.find(g => g.id === gameId);
  const gameMode = ALL_GAME_MODES.find(gm => gm.gameId === gameId);
  const maxMembers = GAME_MAX_MEMBERS.find(gmm => gmm.gameId === gameId);
  
  if (!game || !gameMode || !maxMembers) {
    throw new Error(`Game data not found for ${gameId}`);
  }

  const mode = gameMode.modes.find(m => m.id === modeId);
  const maxMembersForMode = maxMembers.modes.find(m => m.modeId === modeId);
  
  if (!mode || !maxMembersForMode) {
    throw new Error(`Mode data not found for ${gameId}/${modeId}`);
  }

  const partyMembers = Math.min(
    maxMembersForMode.maxMembers, 
    Math.floor(Math.random() * (MOCK_USER_CONFIG.maxMembersPerParty - MOCK_USER_CONFIG.minMembersPerParty + 1)) + MOCK_USER_CONFIG.minMembersPerParty
  );
  
  // 過去1時間〜24時間後の開始時間
  const startAt = new Date(Date.now() + Math.random() * 23 * 60 * 60 * 1000 + 60 * 60 * 1000);

  const party = await prisma.party.create({
    data: {
      hostId: hostId,
      gameTitle: game.name,
      type: modeId,
      startAt: startAt,
      requireFull: Math.random() > 0.8, // 20%が満員必須
      maxMembers: partyMembers,
      acceptedDevices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1),
      rankRange: [], // ランク範囲は空で作成
      vcTool: getRandomElement(MOCK_USER_CONFIG.vcTools),
      message: `🎮 ${mode.name}で楽しくプレイしましょう！初心者も歓迎です！`,
      status: 'open',
      styleTags: getRandomElements(
        GAME_PLAY_STYLES.find(gst => gst.gameId === gameId)?.styleTags.map(st => st.id) || [],
        Math.floor(Math.random() * 2) + 1
      ),
      ageGroup: getRandomElement(ALL_AGE_STANCES.map(ag => ag.id)),
      roles: [],
    }
  });

  return party;
}

// メイン実行関数
async function main() {
  try {
    console.log('🚀 クローズドベータ用モックユーザー作成を開始します...');
    console.log(`📋 設定:`);
    console.log(`   - 総ユーザー数: ${MOCK_USER_CONFIG.totalUsers}人`);
    console.log(`   - 対象ゲーム: ${MOCK_USER_CONFIG.targetGames.join(', ')}`);
    console.log(`   - VCツール: ${MOCK_USER_CONFIG.vcTools.join(', ')}`);
    console.log(`   - ゲーム・モードあたりのパーティ数: ${MOCK_USER_CONFIG.partiesPerGameMode}個`);
    
    const users: any[] = [];
    const parties: any[] = [];
    
    // 1. モックユーザー作成（100人）
    console.log('👥 モックユーザーを作成中...');
    for (let i = 0; i < MOCK_USER_CONFIG.totalUsers; i++) {
      const name = JAPANESE_NAMES[i % JAPANESE_NAMES.length];
      const isHost = i < 30; // 最初の30人をホスト候補に
      const user = await createMockUser(name, i + 1, isHost);
      users.push(user);
      console.log(`✅ ユーザー作成: ${name} (${user.displayID}) ${isHost ? '🎮' : '👤'}`);
    }
    
    // 2. ホストユーザーを選定（3ゲーム×3モード×3パーティ = 27パーティ）
    console.log('🎮 ホストユーザーを選定中...');
    const hostUsers = users.slice(0, 30); // 最初の30人をホスト候補に
    const gameModes = ALL_GAME_MODES.filter(gm => MOCK_USER_CONFIG.targetGames.includes(gm.gameId));
    
    // 3. モックパーティ作成
    console.log('🎮 モックパーティを作成中...');
    let hostIndex = 0;
    
    for (const gameMode of gameModes) {
      for (const mode of gameMode.modes) {
        for (let i = 0; i < MOCK_USER_CONFIG.partiesPerGameMode; i++) {
          const host = hostUsers[hostIndex % hostUsers.length];
          const party = await createMockParty(host.id, gameMode.gameId, mode.id);
          parties.push(party);
          console.log(`✅ パーティ作成: ${gameMode.gameId}/${mode.name} - ${host.name} (${party.maxMembers}人)`);
          hostIndex++;
        }
      }
    }
    
    // 4. パーティメンバー追加（賑わいを作る）
    console.log('👥 パーティメンバーを追加中...');
    const memberUsers = users.slice(30); // 残りの70人をメンバー候補に
    
    for (const party of parties) {
      const maxMembers = party.maxMembers;
      // 2-5人のメンバーを追加（ホスト除く）
      const memberCount = Math.floor(Math.random() * 4) + 2;
      const actualMemberCount = Math.min(memberCount, maxMembers - 1);
      
      // ランダムにメンバーを選択
      const selectedMembers = getRandomElements(memberUsers, actualMemberCount);
      
      for (const member of selectedMembers) {
        await prisma.partyMember.create({
          data: {
            partyId: party.id,
            userId: member.id,
            roles: [],
          }
        });
      }
      
      console.log(`✅ パーティメンバー追加: ${party.gameTitle} - ${actualMemberCount + 1}人 (ホスト+${actualMemberCount}人)`);
    }
    
    console.log('🎉 モックデータ作成完了！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ユーザー: ${users.length}人`);
    console.log(`   - ホスト候補: 30人`);
    console.log(`   - メンバー候補: 70人`);
    console.log(`   - パーティ: ${parties.length}個`);
    console.log(`   - ゲーム: ${MOCK_USER_CONFIG.targetGames.length}個`);
    console.log(`   - 総参加者数: ${parties.reduce((sum, party) => sum + party.maxMembers, 0)}人`);
    
    console.log('\n🎯 ベータテスター向け情報:');
    console.log('   - モックユーザーが作成したパーティに参加できます');
    console.log('   - 自分でパーティを作成してモックユーザーに参加してもらえます');
    console.log('   - 3ゲーム（Apex, VALORANT, OW2）でテスト可能です');
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  main();
}
