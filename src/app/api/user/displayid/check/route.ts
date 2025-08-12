import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { validateDisplayId } from '@/lib/validation/displayId';

const prisma = new PrismaClient();

/**
 * displayIDの利用可能性をチェックするAPI
 * GET /api/user/displayid/check?id=example
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const displayId = searchParams.get('id');
    const currentUserId = searchParams.get('currentUserId');

    if (!displayId) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'displayIDが指定されていません',
          available: false 
        },
        { status: 400 }
      );
    }

    console.log(`🔍 displayID利用可能性チェック: ${displayId} (現在のユーザーID: ${currentUserId})`);
    console.log(`🔍 displayID詳細:`, {
      original: displayId,
      length: displayId?.length,
      characters: displayId?.split('').map(c => ({ char: c, code: c.charCodeAt(0) }))
    });

    // @記号を除去してからバリデーション
    const cleanDisplayId = displayId?.replace(/^@/, '') || '';
    console.log(`🔍 クリーンアップ後のdisplayID: ${cleanDisplayId}`);

    // 1. 形式バリデーション
    const validation = validateDisplayId(cleanDisplayId);
    console.log(`🔍 バリデーション結果:`, validation);
    
    if (!validation.isValid) {
      console.log(`❌ バリデーションエラー: ${validation.error}`);
      return NextResponse.json({
        success: false,
        message: validation.error,
        available: false,
        reason: 'validation_error'
      });
    }

    // 2. データベースでの重複チェック（自分自身を除外）
    try {
      const whereClause: {
        displayID: { equals: string; mode: 'insensitive' };
        id?: { not: string };
      } = {
        displayID: {
          equals: cleanDisplayId,
          mode: 'insensitive' // 大文字小文字を区別しない
        }
      };

      // 現在のユーザーIDが指定されている場合は、自分自身を除外
      if (currentUserId) {
        whereClause.id = {
          not: currentUserId
        };
      }

      console.log(`🔍 データベース検索条件:`, whereClause);
      
      const existingUser = await prisma.user.findFirst({
        where: whereClause,
        select: {
          id: true,
          displayID: true
        }
      });

      console.log(`🔍 検索結果:`, existingUser);

      const isAvailable = !existingUser;

      if (existingUser) {
        console.log(`❌ displayID既に使用済み: ${displayId} (ユーザーID: ${existingUser.id})`);
      } else {
        console.log(`✅ displayID利用可能: ${displayId}`);
      }

      return NextResponse.json({
        success: true,
        available: isAvailable,
        displayId: cleanDisplayId,
        message: isAvailable 
          ? 'このdisplayIDは利用可能です' 
          : 'このdisplayIDは既に使用されています',
        reason: isAvailable ? 'available' : 'already_taken'
      });

    } catch (dbError) {
      console.error('❌ データベース接続エラー:', dbError);
      
      // データベース接続エラーの場合、形式バリデーションのみで許可
      console.log(`⚠️ データベース接続エラーのため、形式バリデーションのみで判定`);
      
      return NextResponse.json({
        success: true,
        available: true,
        displayId: cleanDisplayId,
        message: 'このdisplayIDは利用可能です（形式チェックのみ）',
        reason: 'available_format_only'
      });
    }

  } catch (error) {
    console.error('❌ displayIDチェックエラー:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'サーバーエラーが発生しました',
        available: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}