import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * マスターデータ取得API
 * 全てのマスターデータを一括で取得
 */
export async function GET() {
  try {
    console.log('🔍 マスターデータ取得開始...');
    
    // 段階的にデータを取得してエラー箇所を特定
    console.log('ゲーム取得中...');
    const games = await prisma.game.findMany({ orderBy: { name: 'asc' } });
    
    console.log('プラン取得中...');
    const plans = await prisma.plan.findMany({ orderBy: { price: 'asc' } });
    
    console.log('バッジ取得中...');
    const badges = await prisma.badge.findMany({ orderBy: { name: 'asc' } });
    
    console.log('VCツール取得中...');
    const vcTools = await prisma.vcTool.findMany({ orderBy: { name: 'asc' } });
    
    console.log('デバイス取得中...');
    const devices = await prisma.device.findMany({ orderBy: { name: 'asc' } });
    
    console.log('年齢グループ取得中...');
    const ageGroups = await prisma.ageGroup.findMany({ orderBy: { id: 'asc' } });
    
    console.log('パーティ状態取得中...');
    const partyStatuses = await prisma.partyStatus.findMany({ orderBy: { id: 'asc' } });
    
    console.log('パーティタイプ取得中...');
    const partyTypes = await prisma.partyType.findMany({ orderBy: { id: 'asc' } });
    
    console.log('ユーザーロール取得中...');
    const userRoles = await prisma.userRole.findMany({ orderBy: { id: 'asc' } });
    
    console.log('関係タイプ取得中...');
    const relationTypes = await prisma.relationType.findMany({ orderBy: { id: 'asc' } });
    
    console.log('ユーザー状態取得中...');
    const userStatuses = await prisma.userStatus.findMany({ orderBy: { id: 'asc' } });
    
    console.log('ゲームモード取得中...');
    const gameModes = await prisma.gameMode.findMany({ orderBy: { gameId: 'asc' } });
    
    console.log('ゲーム最大人数取得中...');
    const gameMaxMembers = await prisma.gameMaxMembers.findMany({ orderBy: { gameId: 'asc' } });
    
    console.log('ゲームスタイルタグ取得中...');
    const gameStyleTags = await prisma.gameStyleTags.findMany({ orderBy: { gameId: 'asc' } });
    
    console.log('ゲームランク情報取得中...');
    const gameRankInfos = await prisma.gameRankInfo.findMany({ orderBy: { gameId: 'asc' } });
    
    console.log('ロール定義取得中...');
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

  } catch (error) {
    console.error('マスターデータ取得エラー:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'マスターデータの取得に失敗しました',
      },
      { status: 500 }
    );
  }
}