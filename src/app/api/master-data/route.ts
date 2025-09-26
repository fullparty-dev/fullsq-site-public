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
      console.log('🚀 マスターデータをキャッシュから取得');
      return NextResponse.json({
        success: true,
        data: cached.data,
        cached: true,
        lastUpdated: new Date(cached.timestamp).toISOString()
      });
    }

    console.log('🔄 マスターデータをデータベースから取得中...');
    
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
      gameModes,
      gameMaxMembers,
      gameStyleTags,
      gameRankInfos,
      roleDefinitions
    ] = await Promise.all([
      prisma.game.findMany({ orderBy: { name: 'asc' } }),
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
      gameModes,
      gameMaxMembers,
      gameStyleTags,
      gameRankInfos,
      roleDefinitions,
    };

    // キャッシュに保存
    masterDataCache.set(cacheKey, {
      data: masterData,
      timestamp: Date.now()
    });

    console.log('✅ マスターデータをキャッシュに保存完了');

    return NextResponse.json({
      success: true,
      data: masterData,
      cached: false,
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ マスターデータ取得エラー:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'マスターデータの取得に失敗しました',
      },
      { status: 500 }
    );
  }
}