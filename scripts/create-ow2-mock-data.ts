/**
 * Overwatch 2専用モックデータ作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-ow2-mock-data.ts
 */

import { PrismaClient } from '@prisma/client';
import { ALL_GAMES, ALL_GAME_MODES, GAME_MAX_MEMBERS, ALL_DEVICES, ALL_AGE_STANCES, GAME_PLAY_STYLES, ALL_ROLE_DEFINITIONS } from '../src/lib/constants/masterData';

const prisma = new PrismaClient();

// Overwatch 2専用設定
const OW2_CONFIG = {
  gameId: 'ow2',
  totalUsers: 40, // OW2専用ユーザー数
  partiesPerMode: 3, // モードあたりのパーティ数
  hostUsers: 12, // ホスト候補数
  memberUsers: 28, // メンバー候補数
  vcTools: ['DISCORD', 'IN_GAME'], // OW2でよく使われるVC
  requireFullForRank: true, // ランクモードはフルパーティ必須
  requireFullForCasual: false, // カジュアルは任意
};

// Overwatch 2用の名前リスト
const OW2_NAMES = [
  'Tracer', 'Reaper', 'Widowmaker', 'Pharah', 'Reinhardt', 'Mercy', 'Torbjörn', 'Hanzo',
  'Winston', 'Zenyatta', 'Bastion', 'Symmetra', 'Zarya', 'McCree', 'Soldier76', 'Lúcio',
  'Roadhog', 'Junkrat', 'D.Va', 'Mei', 'Genji', 'Ana', 'Sombra', 'Orisa',
  'Doomfist', 'Moira', 'Brigitte', 'Wrecking Ball', 'Ashe', 'Baptiste', 'Sigma', 'Echo',
  'Sojourn', 'Junker Queen', 'Kiriko', 'Ramattra', 'Lifeweaver', 'Illari', 'Mauga', 'Venture'
];

// モックメールアドレス生成
function generateMockEmail(name: string, index: number): string {
  const domains = ['gmail.com', 'yahoo.co.jp', 'hotmail.com', 'outlook.com'];
  const domain = domains[index % domains.length];
  const namePart = name.replace(/\s+/g, '').toLowerCase();
  return `ow2_${namePart}_${index}@${domain}`;
}

// モックディスプレイID生成
function generateMockDisplayId(name: string, index: number): string {
  const namePart = name.replace(/\s+/g, '');
  return `OW2${namePart}${String(index).padStart(3, '0')}`;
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

// Overwatch 2用モックユーザー作成
async function createOW2MockUser(name: string, index: number, isHost: boolean = false) {
  const email = generateMockEmail(name, index);
  const displayId = generateMockDisplayId(name, index);
  
  const inviteCode = `OW2${String(index).padStart(6, '0')}`;
  
  const user = await prisma.user.create({
    data: {
      displayID: displayId,
      name: name,
      email: email,
      createdBy: 'system',
      termsAcceptedAt: new Date(),
      isFirstLoginComplete: true,
      inviteCode: inviteCode,
      devices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1), // 多デバイス対応
    }
  });

  // UserAccount作成
  await prisma.userAccount.create({
    data: {
      userId: user.id,
      accountStatus: 'active',
      loginCount: Math.floor(Math.random() * 80) + 20, // OW2は中程度のプレイ頻度
      lastLoginAt: new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000), // 過去5日以内
      firstLoginAt: new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000), // 過去90日以内
      planType: Math.random() > 0.8 ? 'PRO' : 'FREE', // 20%がPRO
      coinBalance: Math.floor(Math.random() * 1500) + 300,
      role: 'user',
    }
  });

  // UserGameProfile作成
  await prisma.userGameProfile.create({
    data: {
      userId: user.id,
      ownedGames: [OW2_CONFIG.gameId],
      ownedVcTools: OW2_CONFIG.vcTools,
      isDiscordLinked: Math.random() > 0.4, // 60%がDiscord連携
      hostedPartyCount: isHost ? Math.floor(Math.random() * 8) + 3 : Math.floor(Math.random() * 4),
      joinedPartyCount: Math.floor(Math.random() * 25) + 5,
      reputationScore: Math.floor(Math.random() * 100) + 15,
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
        '19': Math.floor(Math.random() * 15) + 5, // 夜にアクティブ
        '20': Math.floor(Math.random() * 20) + 10,
        '21': Math.floor(Math.random() * 25) + 15,
        '22': Math.floor(Math.random() * 20) + 10,
        '23': Math.floor(Math.random() * 15) + 5,
      },
      learnedFilterBias: [],
      playStyleTags: [],
      postStyleTags: [],
      joinStyleTags: [],
    }
  });

  return user;
}

// Overwatch 2用パーティ作成
async function createOW2Party(hostId: string, modeId: string) {
  const game = ALL_GAMES.find(g => g.id === OW2_CONFIG.gameId);
  const gameMode = ALL_GAME_MODES.find(gm => gm.gameId === OW2_CONFIG.gameId);
  const maxMembers = GAME_MAX_MEMBERS.find(gmm => gmm.gameId === OW2_CONFIG.gameId);
  const roleDefinitions = ALL_ROLE_DEFINITIONS.find(rd => rd.gameId === OW2_CONFIG.gameId);
  
  if (!game || !gameMode || !maxMembers || !roleDefinitions) {
    throw new Error(`Overwatch 2 data not found`);
  }

  const mode = gameMode.modes.find(m => m.id === modeId);
  const maxMembersForMode = maxMembers.modes.find(m => m.modeId === modeId);
  
  if (!mode || !maxMembersForMode) {
    throw new Error(`Mode data not found for ${modeId}`);
  }

  const partyMembers = maxMembersForMode.maxMembers; // OW2は最大人数で作成
  const requireFull = modeId === 'rank' ? true : Math.random() > 0.6; // ランクは必須、カジュアルは40%
  
  // 開始時間: 1時間後〜4時間後
  const startAt = new Date(Date.now() + Math.random() * 3 * 60 * 60 * 1000 + 60 * 60 * 1000);

  const party = await prisma.party.create({
    data: {
      hostId: hostId,
      gameTitle: game.name,
      type: modeId,
      startAt: startAt,
      requireFull: requireFull,
      maxMembers: partyMembers,
      acceptedDevices: getRandomElements(ALL_DEVICES.map(d => d.id), Math.floor(Math.random() * 3) + 1), // 多デバイス対応
      rankRange: [], // ランク範囲は空で作成
      vcTool: getRandomElement(OW2_CONFIG.vcTools),
      message: `🎮 ${mode.name}でチームプレイを楽しみましょう！${requireFull ? 'フルパーティで開始します！' : '気軽に参加してください！'}`,
      status: 'open',
      styleTags: getRandomElements(
        GAME_PLAY_STYLES.find(gst => gst.gameId === OW2_CONFIG.gameId)?.styleTags.map(st => st.id) || [],
        Math.floor(Math.random() * 3) + 1
      ),
      ageGroup: getRandomElement(ALL_AGE_STANCES.map(ag => ag.id)),
      roles: [], // パーティレベルでのロールは空
    }
  });

  return party;
}

// Overwatch 2用パーティメンバー追加（ロールバランス考慮）
async function addOW2PartyMembers(party: any, hostId: string, availableUsers: any[]) {
  const roleDefinitions = ALL_ROLE_DEFINITIONS.find(rd => rd.gameId === OW2_CONFIG.gameId);
  if (!roleDefinitions) return;

  const maxMembers = party.maxMembers;
  const memberCount = maxMembers - 1; // ホスト除く
  
  // OW2のロールバランス: タンク1、ダメージ2、サポート2
  const selectedMembers = getRandomElements(availableUsers, memberCount);
  
  for (let i = 0; i < selectedMembers.length; i++) {
    const member = selectedMembers[i];
    let role;
    
    // ロールバランスを考慮
    if (i === 0) role = 'tank'; // 1人目はタンク
    else if (i <= 2) role = 'damage'; // 2-3人目はダメージ
    else role = 'support'; // 4-5人目はサポート
    
    await prisma.partyMember.create({
      data: {
        partyId: party.id,
        userId: member.id,
        roles: [role],
      }
    });
  }
  
  console.log(`✅ OW2パーティメンバー追加: ${party.gameTitle} - ${memberCount + 1}人 (ロールバランス考慮)`);
}

// メイン実行関数
async function main() {
  try {
    console.log('🚀 Overwatch 2専用モックデータ作成を開始します...');
    console.log(`📋 OW2設定:`);
    console.log(`   - 総ユーザー数: ${OW2_CONFIG.totalUsers}人`);
    console.log(`   - ホスト候補: ${OW2_CONFIG.hostUsers}人`);
    console.log(`   - メンバー候補: ${OW2_CONFIG.memberUsers}人`);
    console.log(`   - モードあたりのパーティ数: ${OW2_CONFIG.partiesPerMode}個`);
    
    const users: any[] = [];
    const parties: any[] = [];
    
    // 1. OW2ユーザー作成
    console.log('👥 OW2ユーザーを作成中...');
    for (let i = 0; i < OW2_CONFIG.totalUsers; i++) {
      const name = OW2_NAMES[i % OW2_NAMES.length];
      const isHost = i < OW2_CONFIG.hostUsers;
      const user = await createOW2MockUser(name, i + 1, isHost);
      users.push(user);
      console.log(`✅ OW2ユーザー作成: ${name} (${user.displayID}) ${isHost ? '🎮' : '👤'}`);
    }
    
    // 2. OW2パーティ作成
    console.log('🎮 OW2パーティを作成中...');
    const hostUsers = users.slice(0, OW2_CONFIG.hostUsers);
    const gameModes = ALL_GAME_MODES.find(gm => gm.gameId === OW2_CONFIG.gameId)?.modes || [];
    
    let hostIndex = 0;
    for (const mode of gameModes) {
      for (let i = 0; i < OW2_CONFIG.partiesPerMode; i++) {
        const host = hostUsers[hostIndex % hostUsers.length];
        const party = await createOW2Party(host.id, mode.id);
        parties.push(party);
        console.log(`✅ OW2パーティ作成: ${mode.name} - ${host.name} (${party.maxMembers}人, フル必須: ${party.requireFull})`);
        hostIndex++;
      }
    }
    
    // 3. OW2パーティメンバー追加（ロールバランス考慮）
    console.log('👥 OW2パーティメンバーを追加中...');
    const memberUsers = users.slice(OW2_CONFIG.hostUsers);
    
    for (const party of parties) {
      await addOW2PartyMembers(party, party.hostId, memberUsers);
    }
    
    console.log('🎉 OW2モックデータ作成完了！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ユーザー: ${users.length}人`);
    console.log(`   - パーティ: ${parties.length}個`);
    console.log(`   - フルパーティ必須: ${parties.filter(p => p.requireFull).length}個`);
    console.log(`   - 総参加者数: ${parties.reduce((sum, party) => sum + party.maxMembers, 0)}人`);
    
    console.log('\n🎯 OW2ベータテスター向け情報:');
    console.log('   - ロールバランス: タンク1、ダメージ2、サポート2');
    console.log('   - ランクモードはフルパーティ必須');
    console.log('   - 多デバイス対応（PC、PS、Xbox、Switch）');
    console.log('   - Discord連携率60%');
    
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
