import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * マスターデータ取得API
 * 全てのマスターデータを一括で取得
 */
export async function GET() {
  try {
    const games = await prisma.game.findMany({ orderBy: { name: 'asc' } });
    const plans = await prisma.plan.findMany({ orderBy: { price: 'asc' } });
    const badges = await prisma.badge.findMany({ orderBy: { name: 'asc' } });
    const vcTools = await prisma.vcTool.findMany({ orderBy: { name: 'asc' } });
    const devices = await prisma.device.findMany({ orderBy: { name: 'asc' } });
    const ageGroups = await prisma.ageGroup.findMany({ orderBy: { id: 'asc' } });
    const partyStatuses = await prisma.partyStatus.findMany({ orderBy: { id: 'asc' } });
    const partyTypes = await prisma.partyType.findMany({ orderBy: { id: 'asc' } });
    const userRoles = await prisma.userRole.findMany({ orderBy: { id: 'asc' } });
    const relationTypes = await prisma.relationType.findMany({ orderBy: { id: 'asc' } });
    const userStatuses = await prisma.userStatus.findMany({ orderBy: { id: 'asc' } });
    const gameModes = await prisma.gameMode.findMany({ orderBy: { gameId: 'asc' } });
    const gameMaxMembers = await prisma.gameMaxMembers.findMany({ orderBy: { gameId: 'asc' } });
    const gameStyleTags = await prisma.gameStyleTags.findMany({ orderBy: { gameId: 'asc' } });
    const gameRankInfos = await prisma.gameRankInfo.findMany({ orderBy: { gameId: 'asc' } });
    const roleDefinitions = await prisma.roleDefinition.findMany({ orderBy: { gameId: 'asc' } });

    // レスポンス用にデータを整形
    const masterData = {
      games,
      plans,
      badges,
      vcTools,
      devices,
      ageGroups, // フィールド名を統一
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
      lastUpdated: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: masterData,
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