/**
 * ゲーム関連マスターデータをDBから静的ファイルに移行するスクリプト
 * 実行方法: npx tsx scripts/migrate-game-master-data.ts
 */

import { PrismaClient } from '@prisma/client';
import { writeFileSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

async function migrateMasterData() {
  try {
    console.log('データベースからゲーム関連マスターデータを取得中...');

    // データを取得
    const [
      devices,
      vcTools,
      games,
      ranks,
      roles,
      modes,
      maxMembersRules,
      styleTags,
      ageGroups,
    ] = await Promise.all([
      prisma.device.findMany({ orderBy: { name: 'asc' } }),
      prisma.vcTool.findMany({ orderBy: { name: 'asc' } }),
      prisma.game.findMany({ 
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          short: true,
          iconUrl: true,
          // requiresRolesとroleIconTypeはマイグレーション後のフィールドなので、存在する場合のみ取得
        },
      }).then(games => games.map(game => ({
        ...game,
        // マイグレーション前のデータには存在しない可能性があるため、デフォルト値を設定
        requiresRoles: (game as any).requiresRoles ?? false,
        roleIconType: (game as any).roleIconType ?? null,
        // isDevelopmentは静的ファイルで管理するため、デフォルト値は不要（後で手動設定）
        isDevelopment: (game as any).isDevelopment ?? false,
      }))),
      prisma.rank.findMany({ orderBy: [{ gameId: 'asc' }, { order: 'asc' }] }),
      prisma.role.findMany({ orderBy: [{ gameId: 'asc' }, { displayOrder: 'asc' }] }),
      prisma.$queryRaw<Array<{
        id: string;
        gameId: string;
        modeId: string;
        name: string;
        displayOrder: number;
      }>>`
        SELECT id, "gameId", "modeId", name, "displayOrder"
        FROM game_modes_info
        ORDER BY "gameId" ASC, "displayOrder" ASC
      `.then(modes => modes.map(mode => ({
        ...mode,
        // requiresRankRangeはマイグレーション後のフィールドなので、存在しない場合はfalse
        requiresRankRange: false,
      }))),
      prisma.$queryRaw<Array<{
        id: string;
        gameId: string;
        modeId: string;
        maxMembers: number;
      }>>`
        SELECT id, "gameId", "modeId", "maxMembers"
        FROM max_members_rules
        ORDER BY "gameId" ASC
      `.then(rules => rules.map(rule => ({
        ...rule,
        // defaultMaxMembersはマイグレーション後のフィールドなので、存在しない場合はnull
        defaultMaxMembers: null,
      }))),
      prisma.styleTag.findMany({ orderBy: [{ gameId: 'asc' }, { order: 'asc' }] }),
      prisma.ageGroup.findMany({ orderBy: { id: 'asc' } }),
    ]);

    console.log(`取得したデータ: devices=${devices.length}, vcTools=${vcTools.length}, games=${games.length}, ranks=${ranks.length}, roles=${roles.length}, modes=${modes.length}, maxMembersRules=${maxMembersRules.length}, styleTags=${styleTags.length}, ageGroups=${ageGroups.length}`);

    // ファイルに書き込み
    const baseDir = join(process.cwd(), 'src/lib/masterData');

    // devices.ts
    const devicesContent = `/**
 * デバイスマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Device } from './types';

export const devices: Device[] = ${JSON.stringify(devices, null, 2)};
`;
    writeFileSync(join(baseDir, 'devices.ts'), devicesContent, 'utf-8');
    console.log('✓ devices.ts を生成しました');

    // vcTools.ts
    const vcToolsContent = `/**
 * VCツールマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { VcTool } from './types';

export const vcTools: VcTool[] = ${JSON.stringify(vcTools, null, 2)};
`;
    writeFileSync(join(baseDir, 'vcTools.ts'), vcToolsContent, 'utf-8');
    console.log('✓ vcTools.ts を生成しました');

    // games.ts
    const gamesContent = `/**
 * ゲームマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Game } from './types';

export const games: Game[] = ${JSON.stringify(games, null, 2)};
`;
    writeFileSync(join(baseDir, 'games.ts'), gamesContent, 'utf-8');
    console.log('✓ games.ts を生成しました');

    // ranks.ts
    const ranksContent = `/**
 * ランクマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Rank } from './types';

export const ranks: Rank[] = ${JSON.stringify(ranks, null, 2)};
`;
    writeFileSync(join(baseDir, 'ranks.ts'), ranksContent, 'utf-8');
    console.log('✓ ranks.ts を生成しました');

    // roles.ts
    const rolesContent = `/**
 * ロールマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Role } from './types';

export const roles: Role[] = ${JSON.stringify(roles, null, 2)};
`;
    writeFileSync(join(baseDir, 'roles.ts'), rolesContent, 'utf-8');
    console.log('✓ roles.ts を生成しました');

    // modes.ts
    const modesContent = `/**
 * ゲームモードマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { GameModeInfo } from './types';

export const modes: GameModeInfo[] = ${JSON.stringify(modes, null, 2)};
`;
    writeFileSync(join(baseDir, 'modes.ts'), modesContent, 'utf-8');
    console.log('✓ modes.ts を生成しました');

    // maxMembersRules.ts
    const maxMembersRulesContent = `/**
 * 最大メンバー数ルールマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { MaxMembersRule } from './types';

export const maxMembersRules: MaxMembersRule[] = ${JSON.stringify(maxMembersRules, null, 2)};
`;
    writeFileSync(join(baseDir, 'maxMembersRules.ts'), maxMembersRulesContent, 'utf-8');
    console.log('✓ maxMembersRules.ts を生成しました');

    // styleTags.ts
    const styleTagsContent = `/**
 * スタイルタグマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { StyleTag } from './types';

export const styleTags: StyleTag[] = ${JSON.stringify(styleTags, null, 2)};
`;
    writeFileSync(join(baseDir, 'styleTags.ts'), styleTagsContent, 'utf-8');
    console.log('✓ styleTags.ts を生成しました');

    // ageGroups.ts
    const ageGroupsContent = `/**
 * 年齢スタンスマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { AgeGroup } from './types';

export const ageGroups: AgeGroup[] = ${JSON.stringify(ageGroups, null, 2)};
`;
    writeFileSync(join(baseDir, 'ageGroups.ts'), ageGroupsContent, 'utf-8');
    console.log('✓ ageGroups.ts を生成しました');

    console.log('\n✅ 移行が完了しました！');
    console.log('\n次のステップ:');
    console.log('1. 生成されたファイルを確認してください');
    console.log('2. 必要に応じてデータを手動で調整してください');
    console.log('3. データベースからこれらのテーブルを削除するか、データを残すか決めてください');

  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

migrateMasterData();

