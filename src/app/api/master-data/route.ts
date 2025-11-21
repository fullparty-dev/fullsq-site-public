import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

// サーバーサイドキャッシュ（その他のマスターデータのみ）
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24時間
interface CachedOtherData {
  data: {
    plans: unknown[];
    badges: unknown[];
    partyStatuses: unknown[];
    partyTypes: unknown[];
    userRoles: unknown[];
    relationTypes: unknown[];
    userStatuses: unknown[];
  };
  timestamp: number;
}

const otherDataCache = new Map<string, CachedOtherData>();

/**
 * マスターデータ取得API（キャッシュ最適化版）
 * 全てのマスターデータを一括で取得し、24時間キャッシュ
 */
export async function GET() {
  try {
    const cacheKey = 'other-master-data';
    const cached = otherDataCache.get(cacheKey);
    
    // その他のマスターデータのキャッシュが有効な場合はキャッシュから返す
    let otherData;
    let isCached = false;
    let lastUpdated = new Date().toISOString();
    
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      otherData = cached.data;
      isCached = true;
      lastUpdated = new Date(cached.timestamp).toISOString();
    } else {
      // その他のマスターデータはDBから取得（並列で取得）
      const [
        plans,
        badges,
        partyStatuses,
        partyTypes,
        userRoles,
        relationTypes,
        userStatuses,
      ] = await Promise.all([
        prisma.plan.findMany({ orderBy: { price: 'asc' } }),
        prisma.badge.findMany({ orderBy: { name: 'asc' } }),
        prisma.partyStatus.findMany({ orderBy: { id: 'asc' } }),
        prisma.partyType.findMany({ orderBy: { id: 'asc' } }),
        prisma.userRole.findMany({ orderBy: { id: 'asc' } }),
        prisma.relationType.findMany({ orderBy: { id: 'asc' } }),
        prisma.userStatus.findMany({ orderBy: { id: 'asc' } }),
      ]);

      otherData = {
        plans,
        badges,
        partyStatuses,
        partyTypes,
        userRoles,
        relationTypes,
        userStatuses,
      };

      // キャッシュに保存
      otherDataCache.set(cacheKey, {
        data: otherData,
        timestamp: Date.now()
      });
    }

    return NextResponse.json({
      success: true,
      data: otherData,
      cached: isCached,
      lastUpdated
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