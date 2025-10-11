import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

// サーバーサイドキャッシュ
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24時間
interface CachedData {
  data: {
    games: unknown[];
    plans: unknown[];
    badges: unknown[];
    vcTools: unknown[];
    devices: unknown[];
    ageGroups: unknown[];
    partyStatuses: unknown[];
    partyTypes: unknown[];
    userRoles: unknown[];
    relationTypes: unknown[];
    userStatuses: unknown[];
    // 新しい構造化データ
    ranks: unknown[];
    roles: unknown[];
    modes: unknown[];
    maxMembersRules: unknown[];
    styleTags: unknown[];
    // 旧データ（後方互換性）
    gameModes: unknown[];
    gameMaxMembers: unknown[];
    gameStyleTags: unknown[];
    gameRankInfos: unknown[];
    roleDefinitions: unknown[];
  };
  timestamp: number;
}

const masterDataCache = new Map<string, CachedData>();

/**
 * マスターデータ取得API（キャッシュ最適化版）
 * 全てのマスターデータを一括で取得し、24時間キャッシュ
 */
export async function GET() {
  try {
    const cacheKey = 'master-data';
    const cached = masterDataCache.get(cacheKey);
    
    // キャッシュが有効な場合はキャッシュから返す
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return NextResponse.json({
        success: true,
        data: cached.data,
        cached: true,
        lastUpdated: new Date(cached.timestamp).toISOString()
      });
    }
    
    // 並列でデータを取得（パフォーマンス向上）
    const [
      games,
      plans,
      badges,
      vcTools,
      devices,
      ageGroups,
      partyStatuses,
      partyTypes,
      userRoles,
      relationTypes,
      userStatuses,
      // 新しい構造化データ
      ranks,
      roles,
      gameModes,
      maxMembersRules,
      styleTags,
      // 旧データ（後方互換性のため一時的に保持）
      oldGameModes,
      oldGameMaxMembers,
      oldGameStyleTags,
      oldGameRankInfos,
      oldRoleDefinitions
    ] = await Promise.all([
      prisma.game.findMany({ 
        orderBy: { name: 'asc' },
        include: {
          ranks: { orderBy: { order: 'asc' } },
          roles: { orderBy: { displayOrder: 'asc' } },
          modes: { orderBy: { modeId: 'asc' } },
          styleTags: { orderBy: { order: 'asc' } },
          maxMembersRules: true
        }
      }),
      prisma.plan.findMany({ orderBy: { price: 'asc' } }),
      prisma.badge.findMany({ orderBy: { name: 'asc' } }),
      prisma.vcTool.findMany({ orderBy: { name: 'asc' } }),
      prisma.device.findMany({ orderBy: { name: 'asc' } }),
      prisma.ageGroup.findMany({ orderBy: { id: 'asc' } }),
      prisma.partyStatus.findMany({ orderBy: { id: 'asc' } }),
      prisma.partyType.findMany({ orderBy: { id: 'asc' } }),
      prisma.userRole.findMany({ orderBy: { id: 'asc' } }),
      prisma.relationType.findMany({ orderBy: { id: 'asc' } }),
      prisma.userStatus.findMany({ orderBy: { id: 'asc' } }),
      // 新しい構造化データを個別に取得
      prisma.rank.findMany({ orderBy: [{ gameId: 'asc' }, { order: 'asc' }] }),
      prisma.role.findMany({ orderBy: [{ gameId: 'asc' }, { displayOrder: 'asc' }] }),
      prisma.gameModeInfo.findMany({ orderBy: [{ gameId: 'asc' }, { modeId: 'asc' }] }),
      prisma.maxMembersRule.findMany({ orderBy: { gameId: 'asc' } }),
      prisma.styleTag.findMany({ orderBy: [{ gameId: 'asc' }, { order: 'asc' }] }),
      // 旧データ（後方互換性）
      prisma.gameMode.findMany({ orderBy: { gameId: 'asc' } }),
      prisma.gameMaxMembers.findMany({ orderBy: { gameId: 'asc' } }),
      prisma.gameStyleTags.findMany({ orderBy: { gameId: 'asc' } }),
      prisma.gameRankInfo.findMany({ orderBy: { gameId: 'asc' } }),
      prisma.roleDefinition.findMany({ orderBy: { gameId: 'asc' } })
    ]);

    // レスポンス用にデータを整形
    const masterData = {
      games,
      plans,
      badges,
      vcTools,
      devices,
      ageGroups,
      partyStatuses,
      partyTypes,
      userRoles,
      relationTypes,
      userStatuses,
      // 新しい構造化データ（Prisma型が使える）
      ranks,
      roles,
      modes: gameModes,
      maxMembersRules,
      styleTags,
      // 旧データ（後方互換性のため一時的に保持）
      gameModes: oldGameModes,
      gameMaxMembers: oldGameMaxMembers,
      gameStyleTags: oldGameStyleTags,
      gameRankInfos: oldGameRankInfos,
      roleDefinitions: oldRoleDefinitions,
    };

    // キャッシュに保存
    masterDataCache.set(cacheKey, {
      data: masterData,
      timestamp: Date.now()
    });


    return NextResponse.json({
      success: true,
      data: masterData,
      cached: false,
      lastUpdated: new Date().toISOString()
    });

  } catch {
    return NextResponse.json(
      {
        success: false,
        error: 'マスターデータの取得に失敗しました',
      },
      { status: 500 }
    );
  }
}