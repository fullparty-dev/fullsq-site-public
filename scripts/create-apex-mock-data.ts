/**
 * Apex Legends専用モックデータ作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-apex-mock-data.ts
 */

import { PrismaClient } from '@prisma/client';
import { ALL_GAMES, ALL_GAME_MODES, GAME_MAX_MEMBERS, ALL_DEVICES, ALL_AGE_STANCES, GAME_PLAY_STYLES } from '../src/lib/constants/masterData';

const prisma = new PrismaClient();

// Apex Legends専用設定
const APEX_CONFIG = {
  gameId: 'apex',
  totalUsers: 30, // Apex専用ユーザー数
  partiesPerMode: 2, // モードあたりのパーティ数
  hostUsers: 10, // ホスト候補数
  memberUsers: 20, // メンバー候補数
  vcTools: ['DISCORD', 'IN_GAME'], // Apexでよく使われるVC
  requireFullForRank: true, // ランクモードはフルパーティ必須
  requireFullForCasual: false, // カジュアルは任意
};

// Apex Legends用の名前リスト
const APEX_NAMES = [
  'Wraith', 'Bangalore', 'Caustic', 'Mirage', 'Bloodhound', 'Gibraltar', 'Lifeline', 'Pathfinder',
  'Octane', 'Wattson', 'Crypto', 'Revenant', 'Loba', 'Rampart', 'Horizon', 'Fuse',
  'Valkyrie', 'Seer', 'Ash', 'Mad Maggie', 'Newcastle', 'Vantage', 'Catalyst', 'Conduit',
  'Alter', 'Apex', 'Legends', 'Champion', 'Predator', 'Master', 'Diamond', 'Platinum',
  'Gold', 'Silver', 'Bronze', 'Rookie', 'Kings', 'Canyon', 'Worlds', 'Edge'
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

// Apex Legends用モックユーザー作成
async function createApexMockUser(name: string, index: number, isHost: boolean = false) {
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
      devices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 2) + 1), // PC中心
    }
  });

  // UserAccount作成
  await prisma.userAccount.create({
    data: {
      userId: user.id,
      accountStatus: 'active',
      loginCount: Math.floor(Math.random() * 60) + 15, // Apexは中程度のプレイ頻度
      lastLoginAt: new Date(Date.now() - Math.random() * 4 * 24 * 60 * 60 * 1000), // 過去4日以内
      firstLoginAt: new Date(Date.now() - Math.random() * 120 * 24 * 60 * 60 * 1000), // 過去120日以内
      planType: Math.random() > 0.85 ? 'PRO' : 'FREE', // 15%がPRO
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
      isDiscordLinked: Math.random() > 0.5, // 50%がDiscord連携
      hostedPartyCount: isHost ? Math.floor(Math.random() * 6) + 2 : Math.floor(Math.random() * 3),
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
        '20': Math.floor(Math.random() * 12) + 3, // 夜にアクティブ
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
async function createApexParty(hostId: string, modeId: string) {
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

  const partyMembers = maxMembersForMode.maxMembers; // Apexは最大人数で作成
  const requireFull = modeId === 'rank' ? true : Math.random() > 0.5; // ランクは必須、カジュアルは50%
  
  // 開始時間: 15分後〜2時間後
  const startAt = new Date(Date.now() + Math.random() * 1.75 * 60 * 60 * 1000 + 15 * 60 * 1000);

  const party = await prisma.party.create({
    data: {
      hostId: hostId,
      gameTitle: game.name,
      type: modeId,
      startAt: startAt,
      requireFull: requireFull,
      maxMembers: partyMembers,
      acceptedDevices: ['PC'], // ApexはPC中心
      rankRange: [], // ランク範囲は空で作成
      vcTool: getRandomElement(APEX_CONFIG.vcTools),
      message: `🏆 ${mode.name}で一緒に戦いましょう！${requireFull ? 'フルパーティで開始します！' : '気軽に参加してください！'}`,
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

// Apex Legends用パーティメンバー追加（シンプル）
async function addApexPartyMembers(party: any, hostId: string, availableUsers: any[]) {
  const maxMembers = party.maxMembers;
  const memberCount = maxMembers - 1; // ホスト除く
  
  // Apexはロールがないのでシンプルに選択
  const selectedMembers = getRandomElements(availableUsers, memberCount);
  
  for (const member of selectedMembers) {
    await prisma.partyMember.create({
      data: {
        partyId: party.id,
        userId: member.id,
        roles: [], // Apexはロールなし
      }
    });
  }
  
  console.log(`✅ Apexパーティメンバー追加: ${party.gameTitle} - ${memberCount + 1}人 (シンプル構成)`);
}

// メイン実行関数
async function main() {
  try {
    console.log('🚀 Apex Legends専用モックデータ作成を開始します...');
    console.log(`📋 Apex設定:`);
    console.log(`   - 総ユーザー数: ${APEX_CONFIG.totalUsers}人`);
    console.log(`   - ホスト候補: ${APEX_CONFIG.hostUsers}人`);
    console.log(`   - メンバー候補: ${APEX_CONFIG.memberUsers}人`);
    console.log(`   - モードあたりのパーティ数: ${APEX_CONFIG.partiesPerMode}個`);
    
    const users: any[] = [];
    const parties: any[] = [];
    
    // 1. Apexユーザー作成
    console.log('👥 Apexユーザーを作成中...');
    for (let i = 0; i < APEX_CONFIG.totalUsers; i++) {
      const name = APEX_NAMES[i % APEX_NAMES.length];
      const isHost = i < APEX_CONFIG.hostUsers;
      const user = await createApexMockUser(name, i + 1, isHost);
      users.push(user);
      console.log(`✅ Apexユーザー作成: ${name} (${user.displayID}) ${isHost ? '🎮' : '👤'}`);
    }
    
    // 2. Apexパーティ作成
    console.log('🎮 Apexパーティを作成中...');
    const hostUsers = users.slice(0, APEX_CONFIG.hostUsers);
    const gameModes = ALL_GAME_MODES.find(gm => gm.gameId === APEX_CONFIG.gameId)?.modes || [];
    
    let hostIndex = 0;
    for (const mode of gameModes) {
      for (let i = 0; i < APEX_CONFIG.partiesPerMode; i++) {
        const host = hostUsers[hostIndex % hostUsers.length];
        const party = await createApexParty(host.id, mode.id);
        parties.push(party);
        console.log(`✅ Apexパーティ作成: ${mode.name} - ${host.name} (${party.maxMembers}人, フル必須: ${party.requireFull})`);
        hostIndex++;
      }
    }
    
    // 3. Apexパーティメンバー追加（シンプル）
    console.log('👥 Apexパーティメンバーを追加中...');
    const memberUsers = users.slice(APEX_CONFIG.hostUsers);
    
    for (const party of parties) {
      await addApexPartyMembers(party, party.hostId, memberUsers);
    }
    
    console.log('🎉 Apexモックデータ作成完了！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ユーザー: ${users.length}人`);
    console.log(`   - パーティ: ${parties.length}個`);
    console.log(`   - フルパーティ必須: ${parties.filter(p => p.requireFull).length}個`);
    console.log(`   - 総参加者数: ${parties.reduce((sum, party) => sum + party.maxMembers, 0)}人`);
    
    console.log('\n🎯 Apexベータテスター向け情報:');
    console.log('   - シンプルな3人構成（ロールなし）');
    console.log('   - ランクモードはフルパーティ必須');
    console.log('   - PC中心のプレイヤー構成');
    console.log('   - Discord連携率50%');
    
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
