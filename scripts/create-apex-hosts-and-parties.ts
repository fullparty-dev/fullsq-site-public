/**
 * Apex Legends ホストアカウントとパーティ作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-apex-hosts-and-parties.ts
 */

import { PrismaClient } from '@prisma/client';
import { ALL_GAMES, ALL_GAME_MODES, GAME_MAX_MEMBERS, ALL_DEVICES, ALL_AGE_STANCES, GAME_PLAY_STYLES, GAME_RANK_INFO } from '../src/lib/constants/masterData';

const prisma = new PrismaClient();

// Apex Legends設定
const APEX_CONFIG = {
  gameId: 'apex',
  totalHosts: 12, // 3モード × 4パーティ = 12ホスト
  partiesPerMode: 4, // モードあたりのパーティ数
  vcTools: ['DISCORD', 'IN_GAME'], // Apexでよく使われるVC
  message: 'tasu9exのサブ垢です', // 固定メッセージ
};

// Apex Legends用の名前リスト（ホスト用）
const APEX_HOST_NAMES = [
  'Wraith', 'Bangalore', 'Caustic', 'Mirage', 'Bloodhound', 'Gibraltar', 
  'Lifeline', 'Pathfinder', 'Octane', 'Wattson', 'Crypto', 'Revenant'
];

// モックメールアドレス生成
function generateMockEmail(name: string, index: number): string {
  const domains = ['gmail.com', 'yahoo.co.jp', 'hotmail.com', 'outlook.com'];
  const domain = domains[index % domains.length];
  const namePart = name.replace(/\s+/g, '').toLowerCase();
  return `apex_${namePart}_${index}@${domain}`;
}

// モックディスプレイID生成
function generateMockDisplayId(name: string, index: number): string {
  const namePart = name.replace(/\s+/g, '');
  return `APX${namePart}${String(index).padStart(3, '0')}`;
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

// ランダムなランクレンジ生成
function generateRandomRankRange(): string[] {
  const rankInfo = GAME_RANK_INFO.find(ri => ri.gameId === APEX_CONFIG.gameId);
  if (!rankInfo) return [];
  
  const ranks = rankInfo.ranks;
  const startIndex = Math.floor(Math.random() * (ranks.length - 1));
  const endIndex = startIndex + Math.floor(Math.random() * (ranks.length - startIndex)) + 1;
  
  return ranks.slice(startIndex, endIndex).map(rank => rank.id);
}

// Apex Legends用ホストユーザー作成
async function createApexHostUser(name: string, index: number) {
  const email = generateMockEmail(name, index);
  const displayId = generateMockDisplayId(name, index);
  
  const inviteCode = `APX${String(index).padStart(6, '0')}`;
  
  const user = await prisma.user.create({
    data: {
      displayID: displayId,
      name: name,
      email: email,
      createdBy: 'system',
      termsAcceptedAt: new Date(),
      isFirstLoginComplete: true,
      inviteCode: inviteCode,
      devices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1), // 1-3デバイス
    }
  });

  // UserAccount作成
  await prisma.userAccount.create({
    data: {
      userId: user.id,
      accountStatus: 'active',
      loginCount: Math.floor(Math.random() * 60) + 15,
      lastLoginAt: new Date(Date.now() - Math.random() * 4 * 24 * 60 * 60 * 1000),
      firstLoginAt: new Date(Date.now() - Math.random() * 120 * 24 * 60 * 60 * 1000),
      planType: Math.random() > 0.85 ? 'PRO' : 'FREE',
      coinBalance: Math.floor(Math.random() * 1200) + 200,
      role: 'user',
    }
  });

  // UserGameProfile作成
  await prisma.userGameProfile.create({
    data: {
      userId: user.id,
      ownedGames: [APEX_CONFIG.gameId],
      ownedVcTools: APEX_CONFIG.vcTools,
      isDiscordLinked: Math.random() > 0.5,
      hostedPartyCount: Math.floor(Math.random() * 6) + 2,
      joinedPartyCount: Math.floor(Math.random() * 20) + 5,
      reputationScore: Math.floor(Math.random() * 100) + 10,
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
        '20': Math.floor(Math.random() * 12) + 3,
        '21': Math.floor(Math.random() * 18) + 8,
        '22': Math.floor(Math.random() * 20) + 10,
        '23': Math.floor(Math.random() * 15) + 5,
        '0': Math.floor(Math.random() * 10) + 2,
      },
      learnedFilterBias: [],
      playStyleTags: [],
      postStyleTags: [],
      joinStyleTags: [],
    }
  });

  return user;
}

// Apex Legends用パーティ作成
async function createApexParty(hostId: string, modeId: string, hostIndex: number) {
  const game = ALL_GAMES.find(g => g.id === APEX_CONFIG.gameId);
  const gameMode = ALL_GAME_MODES.find(gm => gm.gameId === APEX_CONFIG.gameId);
  const maxMembers = GAME_MAX_MEMBERS.find(gmm => gmm.gameId === APEX_CONFIG.gameId);
  
  if (!game || !gameMode || !maxMembers) {
    throw new Error(`Apex Legends data not found`);
  }

  const mode = gameMode.modes.find(m => m.id === modeId);
  const maxMembersForMode = maxMembers.modes.find(m => m.modeId === modeId);
  
  if (!mode || !maxMembersForMode) {
    throw new Error(`Mode data not found for ${modeId}`);
  }

  // 最大人数設定: カジュアルの1つだけ2人、他は3人
  let partyMembers: number;
  if (modeId === 'casual' && hostIndex === 0) {
    partyMembers = 2; // カジュアルの最初のパーティだけ2人
  } else {
    partyMembers = 3; // 他は全部3人
  }

  // フルパーティ成立はランダム（半々）
  const requireFull = Math.random() > 0.5;
  
  // 開始時間は今すぐ
  const startAt = new Date();

  // ランクレンジ（ランクモードの場合のみ）
  const rankRange = modeId === 'rank' ? generateRandomRankRange() : [];

  const party = await prisma.party.create({
    data: {
      hostId: hostId,
      gameTitle: game.name,
      type: modeId,
      startAt: startAt,
      requireFull: requireFull,
      maxMembers: partyMembers,
      acceptedDevices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1), // 1-3デバイス
      rankRange: rankRange,
      vcTool: getRandomElement(APEX_CONFIG.vcTools),
      message: APEX_CONFIG.message, // 固定メッセージ
      status: 'open',
      styleTags: getRandomElements(
        GAME_PLAY_STYLES.find(gst => gst.gameId === APEX_CONFIG.gameId)?.styleTags.map(st => st.id) || [],
        Math.floor(Math.random() * 2) + 1
      ),
      ageGroup: getRandomElement(ALL_AGE_STANCES.map(ag => ag.id)),
      roles: [], // Apexはロールなし
    }
  });

  return party;
}

// メイン実行関数
async function main() {
  try {
    console.log('🚀 Apex Legends ホストアカウントとパーティ作成を開始します...');
    console.log(`📋 設定:`);
    console.log(`   - ホスト数: ${APEX_CONFIG.totalHosts}人`);
    console.log(`   - モードあたりのパーティ数: ${APEX_CONFIG.partiesPerMode}個`);
    console.log(`   - 開始時間: 今すぐ`);
    console.log(`   - フルパーティ成立: ランダム（半々）`);
    console.log(`   - 最大人数: カジュアル1つだけ2人、他は3人`);
    console.log(`   - 募集メッセージ: ${APEX_CONFIG.message}`);
    
    const hosts: any[] = [];
    const parties: any[] = [];
    
    // 1. ホストユーザー作成
    console.log('👥 ホストユーザーを作成中...');
    for (let i = 0; i < APEX_CONFIG.totalHosts; i++) {
      const name = APEX_HOST_NAMES[i % APEX_HOST_NAMES.length];
      const user = await createApexHostUser(name, i + 1);
      hosts.push(user);
      console.log(`✅ ホスト作成: ${name} (${user.displayID})`);
    }
    
    // 2. パーティ作成
    console.log('🎮 パーティを作成中...');
    const gameModes = ALL_GAME_MODES.find(gm => gm.gameId === APEX_CONFIG.gameId)?.modes || [];
    
    let hostIndex = 0;
    for (const mode of gameModes) {
      for (let i = 0; i < APEX_CONFIG.partiesPerMode; i++) {
        const host = hosts[hostIndex % hosts.length];
        const party = await createApexParty(host.id, mode.id, i);
        parties.push(party);
        console.log(`✅ パーティ作成: ${mode.name} - ${host.name} (${party.maxMembers}人, フル必須: ${party.requireFull}, ランクレンジ: ${party.rankRange.length > 0 ? party.rankRange.join(',') : 'なし'})`);
        hostIndex++;
      }
    }
    
    console.log('🎉 Apex Legends ホストアカウントとパーティ作成完了！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ホスト: ${hosts.length}人`);
    console.log(`   - パーティ: ${parties.length}個`);
    console.log(`   - フルパーティ必須: ${parties.filter(p => p.requireFull).length}個`);
    console.log(`   - ランクレンジ設定: ${parties.filter(p => p.rankRange.length > 0).length}個`);
    console.log(`   - 2人パーティ: ${parties.filter(p => p.maxMembers === 2).length}個`);
    console.log(`   - 3人パーティ: ${parties.filter(p => p.maxMembers === 3).length}個`);
    
    console.log('\n🎯 次のステップ:');
    console.log('   - 各パーティに適切な参加ユーザーを追加');
    console.log('   - ゲームIDとVC IDは自動生成済み');
    console.log('   - 各ユーザーはApex Legendsを所有済み');
    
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
