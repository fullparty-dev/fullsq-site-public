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

    console.log(`🔍 displayID利用可能性チェック: ${displayId}`);

    // 1. 形式バリデーション
    const validation = validateDisplayId(displayId);
    if (!validation.isValid) {
      return NextResponse.json({
        success: false,
        message: validation.error,
        available: false,
        reason: 'validation_error'
      });
    }

    // 2. データベースでの重複チェック
    const existingUser = await prisma.user.findFirst({
      where: {
        displayID: {
          equals: displayId,
          mode: 'insensitive' // 大文字小文字を区別しない
        }
      },
      select: {
        id: true,
        displayID: true
      }
    });

    const isAvailable = !existingUser;

    if (existingUser) {
      console.log(`❌ displayID既に使用済み: ${displayId} (ユーザーID: ${existingUser.id})`);
    } else {
      console.log(`✅ displayID利用可能: ${displayId}`);
    }

    return NextResponse.json({
      success: true,
      available: isAvailable,
      displayId: displayId,
      message: isAvailable 
        ? 'このdisplayIDは利用可能です' 
        : 'このdisplayIDは既に使用されています',
      reason: isAvailable ? 'available' : 'already_taken'
    });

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