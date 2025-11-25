import { NextRequest, NextResponse } from 'next/server'

import { cleanDisplayId } from '@/lib/display-id-utils'
import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { validateDisplayId } from '@/lib/validation/displayId'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const displayId = searchParams.get('id')
    const currentUserId = searchParams.get('currentUserId')

    if (!displayId) {
      return NextResponse.json(
        { error: 'Display ID is required' },
        { status: 400 }
      )
    }

    // @を除去してクリーンなIDを取得
    const cleanedDisplayId = cleanDisplayId(displayId);
    
    // 共通のバリデーション関数を使用
    const validation = validateDisplayId(cleanedDisplayId);
    if (!validation.isValid) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: validation.error || '無効なサービスIDです'
      })
    }

    try {
      // 完全一致チェック（@なしで保存されているため）
      const exactMatch = await prisma.user.findUnique({
        where: { displayID: cleanedDisplayId }
      })

      // 自分のIDの場合は利用可能として扱う
      if (exactMatch && exactMatch.id !== currentUserId) {
        logger.database('SELECT', 'users', { displayID: cleanedDisplayId, found: true, type: 'exact' });
        return NextResponse.json({
          available: false,
          reason: 'already_taken',
          message: 'このサービスIDは既に使用されています'
        })
      }

      logger.database('SELECT', 'users', { displayID: cleanedDisplayId, found: false });
      return NextResponse.json({
        available: true,
        reason: 'available',
        message: 'このサービスIDは利用可能です'
      })

    } catch (_dbError) {
      logger.error('DisplayID check database error', _dbError as Error);
      
      // データベースエラーの場合は、フォーマットチェックのみで許可
      return NextResponse.json({
        available: true,
        reason: 'format_check_only',
        message: 'フォーマットチェックのみ実行しました'
      })
    }

  } catch (_error) {
    logger.error('DisplayID check error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}