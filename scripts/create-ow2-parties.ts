import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { 
  ALL_GAMES, 
  GAME_MAX_MEMBERS, 
  ALL_DEVICES, 
  ALL_VC_TOOLS, 
  GAME_PLAY_STYLES, 
  ALL_AGE_STANCES,
  GAME_RANK_INFO,
  ALL_ROLE_DEFINITIONS
} from '../src/lib/constants/masterData';

config({ path: '.env.local' });

const prisma = new PrismaClient();

// Overwatch2のマスターデータを取得
const ow2Game = ALL_GAMES.find(game => game.id === 'ow2')!;
const ow2MaxMembers = GAME_MAX_MEMBERS.find(game => game.gameId === 'ow2')!;
const ow2StyleTags = GAME_PLAY_STYLES.find(game => game.gameId === 'ow2')!;
const ow2Ranks = GAME_RANK_INFO.find(game => game.gameId === 'ow2')!;
const ow2Roles = ALL_ROLE_DEFINITIONS.find(game => game.gameId === 'ow2')!;

// ランダム選択用のヘルパー関数
function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomElements<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// ロールをランダムに選択（1-3個）
function getRandomRoles(): string[] {
  const roleCount = Math.floor(Math.random() * 3) + 1; // 1-3個
  return getRandomElements(ow2Roles.roles, roleCount).map(role => role.id);
}

// パーティ設定
const partyConfigs = [
  { type: 'casual', count: 8 },  // 8個のカジュアルパーティ
  { type: 'rank', count: 6 },    // 6個のランクパーティ
  { type: 'other', count: 4 }    // 4個のその他パーティ
];

async function createOW2Parties() {
  console.log('🎮 Overwatch2パーティを作成中...');
  
  try {
    // 1. 既存のOW2パーティを削除
    console.log('🗑️ 既存のOW2パーティを削除中...');
    await prisma.party.deleteMany({
      where: { gameTitle: ow2Game.id }
    });
    console.log('✅ 既存パーティの削除完了');
    
    // 2. 利用可能なユーザーを取得
    const availableUsers = await prisma.user.findMany({
      where: {
        displayID: {
          startsWith: 'mock_'
        }
      },
      include: {
        gameProfile: true
      }
    });
    
    if (availableUsers.length === 0) {
      console.error('❌ モックユーザーが見つかりません。先にcreate-mock-users.tsを実行してください。');
      return;
    }
    
    console.log(`👥 利用可能なユーザー: ${availableUsers.length}人`);
    
    // 3. パーティを作成
    const createdParties = [];
    
    for (const config of partyConfigs) {
      console.log(`🎉 ${config.type.toUpperCase()}パーティを作成中...`);
      
      const mode = ow2MaxMembers.modes.find(m => m.modeId === config.type);
      if (!mode) {
        console.error(`❌ モード ${config.type} が見つかりません`);
        continue;
      }
      
      for (let i = 0; i < config.count; i++) {
        // 利用可能なユーザーからホストを選択
        const host = getRandomElement(availableUsers);
        
        // ランダムな設定を生成
        const randomDevices = getRandomElements(ALL_DEVICES, Math.floor(Math.random() * 3) + 1);
        const randomVcTool = getRandomElement(ALL_VC_TOOLS);
        const randomStyleTag = getRandomElement(ow2StyleTags.styleTags);
        const randomAgeStance = getRandomElement(ALL_AGE_STANCES);
        
        // ランクレンジ（ランクモードの場合のみ）
        let rankRange: string[] = [];
        if (config.type === 'rank') {
          // 連続したランクレンジを生成（低いランクから高いランクへ）
          const rankCount = Math.floor(Math.random() * 3) + 1; // 1-3個のランク
          const startIndex = Math.floor(Math.random() * (ow2Ranks.ranks.length - rankCount + 1));
          rankRange = ow2Ranks.ranks.slice(startIndex, startIndex + rankCount).map(rank => rank.id);
        }
        
        // 募集最大人数を決定（OW2: 5または6、ほとんど5）
        let maxMembers: number;
        let targetMemberCount: number;
        
        // 募集最大人数をランダム決定（ほとんど5人）
        maxMembers = Math.random() < 0.8 ? 5 : 6; // 80%の確率で5人制
        
        // 満員パーティは1つだけ作成（最初のカジュアルパーティのみ）
        const isFirstCasualParty = config.type === 'casual' && i === 0;
        
        if (isFirstCasualParty) {
          // 最初のカジュアルパーティのみ満員
          targetMemberCount = maxMembers;
        } else {
          // その他は1人〜(max-1)人（ランダム）
          targetMemberCount = Math.floor(Math.random() * (maxMembers - 1)) + 1;
        }
        
        // 開始時間を決定（半分は今すぐ開始、半分は24時間以内）
        const shouldStartNow = Math.random() < 0.5;
        const startAt = shouldStartNow 
          ? new Date() // 今すぐ開始
          : new Date(Date.now() + Math.random() * 24 * 60 * 60 * 1000); // 24時間以内
        
        // ホストのロールを生成
        const hostRoles = getRandomRoles();
        
        // パーティ作成
        const party = await prisma.party.create({
          data: {
            hostId: host.id,
            gameTitle: ow2Game.id,
            type: config.type,
            startAt,
            requireFull: Math.random() < 0.3, // 30%の確率で満員必須
            maxMembers: maxMembers,
            acceptedDevices: randomDevices.map(d => d.id),
            rankRange,
            vcTool: randomVcTool.id,
            message: `${host.name}の${config.type}パーティです！一緒にプレイしましょう！`,
            isRated: config.type === 'rank',
            styleTags: [randomStyleTag.id],
            ageGroup: randomAgeStance.id,
            roles: [], // パーティ自体のロールは空
            members: {
              create: {
                userId: host.id,
                roles: hostRoles // ホストの希望ロール
              }
            }
          }
        });
        
        // 追加メンバーを参加させる
        const additionalMembersNeeded = targetMemberCount - 1; // ホストを除く
        if (additionalMembersNeeded > 0) {
          // ホスト以外のユーザーから選択
          const availableMembers = availableUsers.filter(user => user.id !== host.id);
          
          const membersToAdd = getRandomElements(
            availableMembers, 
            Math.min(additionalMembersNeeded, availableMembers.length)
          );
          
          for (const member of membersToAdd) {
            // 各メンバーのロールを生成
            const memberRoles = getRandomRoles();
            
            await prisma.partyMember.create({
              data: {
                partyId: party.id,
                userId: member.id,
                roles: memberRoles // メンバーの希望ロール
              }
            });
          }
        }
        
        createdParties.push(party);
        
        const finalMemberCount = 1 + (additionalMembersNeeded > 0 ? Math.min(additionalMembersNeeded, availableUsers.filter(u => u.id !== host.id).length) : 0);
        const startTimeText = shouldStartNow ? "今すぐ開始" : "予約開始";
        console.log(`✅ ${config.type.toUpperCase()}パーティ作成: ${host.name} (${finalMemberCount}/${maxMembers}人) - ${startTimeText} - ロール: ${hostRoles.join(', ')}`);
      }
    }
    
    console.log('🎉 Overwatch2パーティ作成が完了しました！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - パーティ: ${createdParties.length}個`);
    console.log(`   - 各ユーザーに1-3個の希望ロールをランダム付与`);
    console.log(`   - 自然な参加人数分布`);
    console.log(`   - 同じパーティに同じ人は参加しない制約を遵守`);
    console.log(`   - モックユーザーは複数パーティ参加可能`);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
createOW2Parties().catch(console.error);
