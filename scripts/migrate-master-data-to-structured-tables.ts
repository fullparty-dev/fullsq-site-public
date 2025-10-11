import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * 既存のJSONマスターデータを構造化テーブルに移行するスクリプト
 * 
 * 移行対象:
 * - game_rank_infos.ranks -> ranks テーブル
 * - role_definitions.roles -> roles テーブル
 * - game_modes.modes -> game_modes_info テーブル
 * - game_max_members.modes -> max_members_rules テーブル
 * - game_style_tags.styleTags -> style_tags テーブル
 */

async function migrateRanks() {
  console.log('\n📊 ランク情報を移行中...');
  
  const rankInfos = await prisma.gameRankInfo.findMany();
  
  for (const rankInfo of rankInfos) {
    const ranks = rankInfo.ranks as any;
    if (!Array.isArray(ranks)) {
      console.warn(`⚠️  ${rankInfo.gameId}: ranks が配列ではありません`);
      continue;
    }
    
    for (const rank of ranks) {
      await prisma.rank.upsert({
        where: {
          gameId_rankId: {
            gameId: rankInfo.gameId,
            rankId: rank.id
          }
        },
        update: {
          name: rank.name,
          color: rank.color || '#000000',
          order: rank.order !== undefined ? rank.order : 0
        },
        create: {
          gameId: rankInfo.gameId,
          rankId: rank.id,
          name: rank.name,
          color: rank.color || '#000000',
          order: rank.order !== undefined ? rank.order : 0
        }
      });
    }
    
    console.log(`✅ ${rankInfo.gameId}: ${ranks.length}個のランクを移行`);
  }
}

async function migrateRoles() {
  console.log('\n🎭 ロール情報を移行中...');
  
  const roleDefinitions = await prisma.roleDefinition.findMany();
  
  for (const roleDef of roleDefinitions) {
    const roles = roleDef.roles as any;
    if (!Array.isArray(roles)) {
      console.warn(`⚠️  ${roleDef.gameId}: roles が配列ではありません`);
      continue;
    }
    
    for (const role of roles) {
      await prisma.role.upsert({
        where: {
          gameId_roleId: {
            gameId: roleDef.gameId,
            roleId: role.id
          }
        },
        update: {
          name: role.name,
          displayOrder: role.displayOrder !== undefined ? role.displayOrder : 0,
          iconType: role.iconType || null,
          iconUrl: role.iconUrl || null
        },
        create: {
          gameId: roleDef.gameId,
          roleId: role.id,
          name: role.name,
          displayOrder: role.displayOrder !== undefined ? role.displayOrder : 0,
          iconType: role.iconType || null,
          iconUrl: role.iconUrl || null
        }
      });
    }
    
    console.log(`✅ ${roleDef.gameId}: ${roles.length}個のロールを移行`);
  }
}

async function migrateGameModes() {
  console.log('\n🎮 ゲームモード情報を移行中...');
  
  const gameModes = await prisma.gameMode.findMany();
  
  for (const gameMode of gameModes) {
    const modes = gameMode.modes as any;
    if (!Array.isArray(modes)) {
      console.warn(`⚠️  ${gameMode.gameId}: modes が配列ではありません`);
      continue;
    }
    
    for (const mode of modes) {
      await prisma.gameModeInfo.upsert({
        where: {
          gameId_modeId: {
            gameId: gameMode.gameId,
            modeId: mode.id
          }
        },
        update: {
          name: mode.name
        },
        create: {
          gameId: gameMode.gameId,
          modeId: mode.id,
          name: mode.name
        }
      });
    }
    
    console.log(`✅ ${gameMode.gameId}: ${modes.length}個のモードを移行`);
  }
}

async function migrateMaxMembers() {
  console.log('\n👥 最大メンバー数設定を移行中...');
  
  const maxMembersData = await prisma.gameMaxMembers.findMany();
  
  for (const maxMember of maxMembersData) {
    const modes = maxMember.modes as any;
    if (!Array.isArray(modes)) {
      console.warn(`⚠️  ${maxMember.gameId}: modes が配列ではありません`);
      continue;
    }
    
    for (const mode of modes) {
      await prisma.maxMembersRule.upsert({
        where: {
          gameId_modeId: {
            gameId: maxMember.gameId,
            modeId: mode.modeId
          }
        },
        update: {
          maxMembers: mode.maxMembers
        },
        create: {
          gameId: maxMember.gameId,
          modeId: mode.modeId,
          maxMembers: mode.maxMembers
        }
      });
    }
    
    console.log(`✅ ${maxMember.gameId}: ${modes.length}個のモード設定を移行`);
  }
}

async function migrateStyleTags() {
  console.log('\n🏷️  スタイルタグを移行中...');
  
  const styleTagsData = await prisma.gameStyleTags.findMany();
  
  for (const styleTags of styleTagsData) {
    const tags = styleTags.styleTags as any;
    if (!Array.isArray(tags)) {
      console.warn(`⚠️  ${styleTags.gameId}: styleTags が配列ではありません`);
      continue;
    }
    
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      await prisma.styleTag.upsert({
        where: {
          gameId_tagId: {
            gameId: styleTags.gameId,
            tagId: tag.id
          }
        },
        update: {
          name: tag.name,
          order: tag.order !== undefined ? tag.order : i
        },
        create: {
          gameId: styleTags.gameId,
          tagId: tag.id,
          name: tag.name,
          order: tag.order !== undefined ? tag.order : i
        }
      });
    }
    
    console.log(`✅ ${styleTags.gameId}: ${tags.length}個のスタイルタグを移行`);
  }
}

async function verifyMigration() {
  console.log('\n🔍 移行結果を検証中...');
  
  const [ranks, roles, modes, maxMembers, styleTags] = await Promise.all([
    prisma.rank.count(),
    prisma.role.count(),
    prisma.gameModeInfo.count(),
    prisma.maxMembersRule.count(),
    prisma.styleTag.count()
  ]);
  
  console.log('\n📊 移行結果:');
  console.log(`- Ranks: ${ranks}件`);
  console.log(`- Roles: ${roles}件`);
  console.log(`- Game Modes: ${modes}件`);
  console.log(`- Max Members Rules: ${maxMembers}件`);
  console.log(`- Style Tags: ${styleTags}件`);
  
  // サンプルデータを表示
  console.log('\n📝 サンプルデータ:');
  const sampleRanks = await prisma.rank.findMany({ take: 3 });
  console.log('Ranks:', sampleRanks);
}

async function main() {
  try {
    console.log('🚀 マスターデータの構造化移行を開始します...');
    
    await migrateRanks();
    await migrateRoles();
    await migrateGameModes();
    await migrateMaxMembers();
    await migrateStyleTags();
    
    await verifyMigration();
    
    console.log('\n🎉 マスターデータの移行が完了しました！');
  } catch (error) {
    console.error('\n❌ 移行中にエラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// スクリプト実行
if (require.main === module) {
  main()
    .then(() => {
      console.log('✅ スクリプト実行完了');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ スクリプト実行エラー:', error);
      process.exit(1);
    });
}

export { main as migrateMasterDataToStructuredTables };

