/**
 * VALORANT専用モックデータ作成スクリプト
 * 
 * 使用方法:
 * npx tsx scripts/create-valorant-mock-data.ts
 */

import { PrismaClient } from '@prisma/client';
import { ALL_GAMES, ALL_GAME_MODES, GAME_MAX_MEMBERS, ALL_DEVICES, ALL_AGE_STANCES, GAME_PLAY_STYLES, ALL_ROLE_DEFINITIONS } from '../src/lib/constants/masterData';

const prisma = new PrismaClient();

// VALORANT専用設定
const VALORANT_CONFIG = {
  gameId: 'valorant',
  totalUsers: 50, // VALORANT専用ユーザー数
  partiesPerMode: 4, // モードあたりのパーティ数
  hostUsers: 15, // ホスト候補数
  memberUsers: 35, // メンバー候補数
  vcTools: ['DISCORD', 'IN_GAME'], // VALORANTでよく使われるVC
  requireFullForRank: true, // ランクモードはフルパーティ必須
  requireFullForCasual: false, // カジュアルは任意
};

// VALORANT用の名前リスト
const VALORANT_NAMES = [
  'Jett', 'Reyna', 'Phoenix', 'Raze', 'Yoru', 'Neon', 'Iso', 'Gekko',
  'Sage', 'Cypher', 'Killjoy', 'Chamber', 'Deadlock', 'Viper', 'Omen', 'Brimstone',
  'Sova', 'Breach', 'Skye', 'KAY/O', 'Fade', 'Harbor', 'Clove', 'Astra',
  'Valorant', 'Radiant', 'Immortal', 'Diamond', 'Platinum', 'Gold', 'Silver', 'Bronze',
  'Iron', 'Ascendant', 'Reyna', 'Jett', 'Sage', 'Phoenix', 'Sova', 'Viper',
  'Cypher', 'Raze', 'Omen', 'Brimstone', 'Breach', 'Skye', 'KAY/O', 'Fade',
  'Harbor', 'Clove', 'Astra', 'Deadlock', 'Chamber', 'Killjoy', 'Neon', 'Yoru'
];

// モックメールアドレス生成
function generateMockEmail(name: string, index: number): string {
  const domains = ['gmail.com', 'yahoo.co.jp', 'hotmail.com', 'outlook.com'];
  const domain = domains[index % domains.length];
  const namePart = name.replace(/\s+/g, '').toLowerCase();
  return `valorant_${namePart}_${index}@${domain}`;
}

// モックディスプレイID生成
function generateMockDisplayId(name: string, index: number): string {
  const namePart = name.replace(/\s+/g, '');
  return `VAL${namePart}${String(index).padStart(3, '0')}`;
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

// VALORANT用モックユーザー作成
async function createValorantMockUser(name: string, index: number, isHost: boolean = false) {
  const email = generateMockEmail(name, index);
  const displayId = generateMockDisplayId(name, index);
  
  const inviteCode = `VAL${String(index).padStart(6, '0')}`;
  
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
      loginCount: Math.floor(Math.random() * 100) + 10, // VALORANTはよくプレイされる
      lastLoginAt: new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000), // 過去3日以内
      firstLoginAt: new Date(Date.now() - Math.random() * 60 * 24 * 60 * 60 * 1000), // 過去60日以内
      planType: Math.random() > 0.7 ? 'PRO' : 'FREE', // 30%がPRO
      coinBalance: Math.floor(Math.random() * 2000) + 500, // VALORANTは課金が多い
      role: 'user',
    }
  });

  // UserGameProfile作成
  await prisma.userGameProfile.create({
    data: {
      userId: user.id,
      ownedGames: [VALORANT_CONFIG.gameId],
      ownedVcTools: VALORANT_CONFIG.vcTools,
      isDiscordLinked: Math.random() > 0.3, // 70%がDiscord連携
      hostedPartyCount: isHost ? Math.floor(Math.random() * 10) + 5 : Math.floor(Math.random() * 5),
      joinedPartyCount: Math.floor(Math.random() * 30) + 10,
      reputationScore: Math.floor(Math.random() * 100) + 20, // 高い評価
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
      dmPreference: getRandomElement(['anyone', 'friends']), // ブロックは少ない
      friendRequestPreference: 'anyone',
    }
  });

  // UserProfile作成
  await prisma.userProfile.create({
    data: {
      userId: user.id,
      learnedJoinProfile: {},
      activeHoursHistogram: {
        '18': Math.floor(Math.random() * 20) + 10, // 夜にアクティブ
        '19': Math.floor(Math.random() * 25) + 15,
        '20': Math.floor(Math.random() * 30) + 20,
        '21': Math.floor(Math.random() * 25) + 15,
        '22': Math.floor(Math.random() * 20) + 10,
      },
      learnedFilterBias: [],
      playStyleTags: [],
      postStyleTags: [],
      joinStyleTags: [],
    }
  });

  return user;
}

// VALORANT用パーティ作成
async function createValorantParty(hostId: string, modeId: string) {
  const game = ALL_GAMES.find(g => g.id === VALORANT_CONFIG.gameId);
  const gameMode = ALL_GAME_MODES.find(gm => gm.gameId === VALORANT_CONFIG.gameId);
  const maxMembers = GAME_MAX_MEMBERS.find(gmm => gmm.gameId === VALORANT_CONFIG.gameId);
  const roleDefinitions = ALL_ROLE_DEFINITIONS.find(rd => rd.gameId === VALORANT_CONFIG.gameId);
  
  if (!game || !gameMode || !maxMembers || !roleDefinitions) {
    throw new Error(`VALORANT data not found`);
  }

  const mode = gameMode.modes.find(m => m.id === modeId);
  const maxMembersForMode = maxMembers.modes.find(m => m.modeId === modeId);
  
  if (!mode || !maxMembersForMode) {
    throw new Error(`Mode data not found for ${modeId}`);
  }

  const partyMembers = maxMembersForMode.maxMembers; // VALORANTは最大人数で作成
  const requireFull = modeId === 'rank' ? true : Math.random() > 0.7; // ランクは必須、カジュアルは70%
  
  // 開始時間: 30分後〜3時間後
  const startAt = new Date(Date.now() + Math.random() * 2.5 * 60 * 60 * 1000 + 30 * 60 * 1000);

  const party = await prisma.party.create({
    data: {
      hostId: hostId,
      gameTitle: game.name,
      type: modeId,
      startAt: startAt,
      requireFull: requireFull,
      maxMembers: partyMembers,
      acceptedDevices: ['PC'], // VALORANTはPC中心
      rankRange: [], // ランク範囲は空で作成
      vcTool: getRandomElement(VALORANT_CONFIG.vcTools),
      message: `🎯 ${mode.name}で一緒にプレイしましょう！${requireFull ? 'フルパーティで開始します！' : '気軽に参加してください！'}`,
      status: 'open',
      styleTags: getRandomElements(
        GAME_PLAY_STYLES.find(gst => gst.gameId === VALORANT_CONFIG.gameId)?.styleTags.map(st => st.id) || [],
        Math.floor(Math.random() * 2) + 1
      ),
      ageGroup: getRandomElement(ALL_AGE_STANCES.map(ag => ag.id)),
      roles: [], // パーティレベルでのロールは空
    }
  });

  return party;
}

// VALORANT用パーティメンバー追加（ロール考慮）
async function addValorantPartyMembers(party: any, hostId: string, availableUsers: any[]) {
  const roleDefinitions = ALL_ROLE_DEFINITIONS.find(rd => rd.gameId === VALORANT_CONFIG.gameId);
  if (!roleDefinitions) return;

  const maxMembers = party.maxMembers;
  const memberCount = maxMembers - 1; // ホスト除く
  
  // ロールバランスを考慮してメンバーを選択
  const selectedMembers = getRandomElements(availableUsers, memberCount);
  
  for (let i = 0; i < selectedMembers.length; i++) {
    const member = selectedMembers[i];
    const role = roleDefinitions.roles[i % roleDefinitions.roles.length];
    
    await prisma.partyMember.create({
      data: {
        partyId: party.id,
        userId: member.id,
        roles: [role.id], // VALORANTのロールを設定
      }
    });
  }
  
  console.log(`✅ VALORANTパーティメンバー追加: ${party.gameTitle} - ${memberCount + 1}人 (ロール考慮)`);
}

// メイン実行関数
async function main() {
  try {
    console.log('🚀 VALORANT専用モックデータ作成を開始します...');
    console.log(`📋 VALORANT設定:`);
    console.log(`   - 総ユーザー数: ${VALORANT_CONFIG.totalUsers}人`);
    console.log(`   - ホスト候補: ${VALORANT_CONFIG.hostUsers}人`);
    console.log(`   - メンバー候補: ${VALORANT_CONFIG.memberUsers}人`);
    console.log(`   - モードあたりのパーティ数: ${VALORANT_CONFIG.partiesPerMode}個`);
    
    const users: any[] = [];
    const parties: any[] = [];
    
    // 1. VALORANTユーザー作成
    console.log('👥 VALORANTユーザーを作成中...');
    for (let i = 0; i < VALORANT_CONFIG.totalUsers; i++) {
      const name = VALORANT_NAMES[i % VALORANT_NAMES.length];
      const isHost = i < VALORANT_CONFIG.hostUsers;
      const user = await createValorantMockUser(name, i + 1, isHost);
      users.push(user);
      console.log(`✅ VALORANTユーザー作成: ${name} (${user.displayID}) ${isHost ? '🎮' : '👤'}`);
    }
    
    // 2. VALORANTパーティ作成
    console.log('🎮 VALORANTパーティを作成中...');
    const hostUsers = users.slice(0, VALORANT_CONFIG.hostUsers);
    const gameModes = ALL_GAME_MODES.find(gm => gm.gameId === VALORANT_CONFIG.gameId)?.modes || [];
    
    let hostIndex = 0;
    for (const mode of gameModes) {
      for (let i = 0; i < VALORANT_CONFIG.partiesPerMode; i++) {
        const host = hostUsers[hostIndex % hostUsers.length];
        const party = await createValorantParty(host.id, mode.id);
        parties.push(party);
        console.log(`✅ VALORANTパーティ作成: ${mode.name} - ${host.name} (${party.maxMembers}人, フル必須: ${party.requireFull})`);
        hostIndex++;
      }
    }
    
    // 3. VALORANTパーティメンバー追加（ロール考慮）
    console.log('👥 VALORANTパーティメンバーを追加中...');
    const memberUsers = users.slice(VALORANT_CONFIG.hostUsers);
    
    for (const party of parties) {
      await addValorantPartyMembers(party, party.hostId, memberUsers);
    }
    
    console.log('🎉 VALORANTモックデータ作成完了！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ユーザー: ${users.length}人`);
    console.log(`   - パーティ: ${parties.length}個`);
    console.log(`   - フルパーティ必須: ${parties.filter(p => p.requireFull).length}個`);
    console.log(`   - 総参加者数: ${parties.reduce((sum, party) => sum + party.maxMembers, 0)}人`);
    
    console.log('\n🎯 VALORANTベータテスター向け情報:');
    console.log('   - ロールバランスを考慮したパーティ構成');
    console.log('   - ランクモードはフルパーティ必須');
    console.log('   - PC中心のプレイヤー構成');
    console.log('   - Discord連携率70%');
    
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
