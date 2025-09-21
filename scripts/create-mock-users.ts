import { PrismaClient } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { 
  ALL_GAMES, 
  ALL_DEVICES, 
  PROFILE_VC_TOOLS, 
  GAME_PLAY_STYLES, 
  ALL_AGE_STANCES
} from '../src/lib/constants/masterData';

config({ path: '.env.local' });

const prisma = new PrismaClient();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// ランダム選択用のヘルパー関数
function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomElements<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

// ユーザー名のリスト（多様性を持たせる）
const userNames = [
  // ゲーマータイプ
  'ProGamer', 'ElitePlayer', 'SkillMaster', 'GameChamp', 'VictoryKing',
  'AceShooter', 'TacticalMind', 'SpeedRunner', 'TeamLeader', 'SoloQueen',
  
  // キャラクター系
  'ShadowHunter', 'FireMage', 'IceWarrior', 'LightNinja', 'DarkKnight',
  'StormRider', 'ThunderBolt', 'FrostBite', 'BlazeStorm', 'NightCrawler',
  
  // 動物系
  'WolfPack', 'EagleEye', 'TigerClaw', 'BearHug', 'FoxTrot',
  'LionHeart', 'SharkBite', 'FalconPunch', 'PantherStrike', 'DragonFire',
  
  // 色系
  'RedStorm', 'BlueWave', 'GreenLeaf', 'PurpleRain', 'GoldRush',
  'SilverBullet', 'BlackHole', 'WhiteKnight', 'OrangeCrush', 'PinkFloyd',
  
  // 数字系
  'PlayerOne', 'GameMaster99', 'ProGamer2024', 'Elite2024', 'Champ2024',
  'Ace2024', 'King2024', 'Queen2024', 'Lord2024', 'Duke2024',
  
  // 日本語系
  'Samurai', 'Ninja', 'Ronin', 'Shogun', 'Bushido',
  'Sakura', 'Tsuki', 'Hoshi', 'Kaze', 'Mizu',
  
  // その他
  'CyberPunk', 'NeoMatrix', 'DataMiner', 'CodeBreaker', 'SystemHack',
  'PixelArt', 'RetroGamer', 'FutureTech', 'QuantumLeap', 'SpaceOdyssey',
  'TimeTravel', 'DimensionX', 'RealityCheck', 'VirtualWorld', 'DigitalAge',
  'CloudNine', 'SkyHigh', 'DeepBlue', 'OceanWave', 'MountainPeak',
  'ForestWalk', 'DesertStorm', 'ArcticWind', 'TropicalBreeze', 'CosmicRay'
];

async function createMockUsers() {
  console.log('👥 40人のモックユーザーを作成中...');
  
  try {
    // 1. 既存のモックユーザーを削除
    console.log('🗑️ 既存のモックユーザーを削除中...');
    
    // Prismaから削除（モックユーザーはdisplayIDで識別）
    await prisma.userGameProfile.deleteMany({
      where: {
        user: {
          displayID: {
            startsWith: 'mock_'
          }
        }
      }
    });
    
    await prisma.user.deleteMany({
      where: {
        displayID: {
          startsWith: 'mock_'
        }
      }
    });
    
    // Supabase Authから削除
    const { data: authUsers } = await supabase.auth.admin.listUsers();
    if (authUsers?.users) {
      for (const user of authUsers.users) {
        if (user.email?.endsWith('@mock.com')) {
          await supabase.auth.admin.deleteUser(user.id);
        }
      }
    }
    
    console.log('✅ 既存データの削除完了');
    
    // 2. 40人のユーザーを作成
    const createdUsers = [];
    
    for (let i = 1; i <= 40; i++) {
      const userName = userNames[i - 1] || `Player${i}`;
      const email = `${userName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${i}@mock.com`;
      const displayID = `mock_${userName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${i}`;
      
      // Supabase Authユーザー作成
      const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
        email,
        password: 'mockpassword123',
        email_confirm: true
      });
      
      if (authError) {
        console.error(`❌ Supabase Authユーザー作成エラー (${userName}):`, authError);
        continue;
      }
      
      // ランダムなプロフィール情報を生成
      const randomDevices = getRandomElements(ALL_DEVICES, Math.floor(Math.random() * 3) + 1);
      const randomAgeStance = getRandomElement(ALL_AGE_STANCES).id;
      
      // 全ゲームと全VCツールを所有していると仮定
      const allGameIds = ALL_GAMES.map(game => game.id);
      const allVcToolIds = PROFILE_VC_TOOLS.map(vc => vc.id);
      
      // Prismaユーザー作成
      const user = await prisma.user.create({
          data: {
          id: authUser.user.id,
          displayID,
          email: authUser.user.email!,
          name: userName,
          avatarUrl: '/assets/defaults/default-avatar.svg',
          bannerUrl: '/assets/defaults/default-banner.svg',
          bio: `${userName}のプロフィールです。ゲームを楽しんでいます！`,
          devices: randomDevices.map(d => d.id),
          createdBy: 'system',
          termsAcceptedAt: new Date(),
          isFirstLoginComplete: true,
          inviteCode: `invite_${i.toString().padStart(3, '0')}`,
          account: {
            create: {
              accountStatus: 'active',
              planType: 'free',
              coinBalance: Math.floor(Math.random() * 1000),
              role: 'user'
            }
          },
          gameProfile: {
            create: {
              ownedGames: allGameIds,
              ownedVcTools: allVcToolIds,
              isDiscordLinked: Math.random() > 0.5,
              hostedPartyCount: 0,
              joinedPartyCount: 0,
              reputationScore: Math.floor(Math.random() * 100),
              gameIds: {
                create: allGameIds.map(gameId => ({
                  gameId,
                  value: `${userName}_${gameId}_${Math.floor(Math.random() * 10000)}`
                }))
              },
              vcIds: {
                create: allVcToolIds.map(vcToolId => ({
                  vcToolId,
                  value: `${userName}_vc_${vcToolId}`
                }))
              }
            }
          },
          settings: {
            create: {
              notificationPrefs: {
                partyInvites: true,
                messages: true,
                systemUpdates: true
              },
              dmPreference: 'anyone',
              friendRequestPreference: 'anyone'
            }
          }
        }
      });
      
      createdUsers.push(user);
      
      if (i % 10 === 0) {
        console.log(`✅ ${i}/40 ユーザー作成完了`);
      }
    }
    
    console.log('🎉 40人のモックユーザー作成が完了しました！');
    console.log(`📊 作成されたデータ:`);
    console.log(`   - ユーザー: ${createdUsers.length}人`);
    console.log(`   - 全ゲームのID生成済み (${ALL_GAMES.length}ゲーム × ${createdUsers.length}人)`);
    console.log(`   - 全VCツールのID生成済み (${PROFILE_VC_TOOLS.length}VCツール × ${createdUsers.length}人)`);
    console.log(`   - ランダムなデバイス・年齢設定`);
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
createMockUsers().catch(console.error);
