import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'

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
    const cleanDisplayId = displayId.replace(/^@+/, '');
    
    // 基本的なバリデーション
    if (cleanDisplayId.length < 3) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDは3文字以上で入力してください'
      })
    }

    if (cleanDisplayId.length > 20) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDは20文字以下で入力してください'
      })
    }

    // 記号のみのチェック
    if (/^[._-]+$/.test(cleanDisplayId)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDは記号のみでは使用できません'
      })
    }

    // 許可されていない文字が含まれているかチェック
    const invalidChars = /[^a-zA-Z0-9_.-]/g
    
    if (invalidChars.test(cleanDisplayId)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDには英数字と記号(._-)のみ使用できます'
      })
    }

    // 連続する記号のチェック
    if (/[._-]{2,}/.test(cleanDisplayId)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDに連続する記号は使用できません'
      })
    }

    // 先頭・末尾の記号チェック
    if (/^[._-]|[._-]$/.test(cleanDisplayId)) {
      return NextResponse.json({
        available: false,
        reason: 'validation_error',
        message: 'サービスIDは記号で始まったり終わったりすることはできません'
      })
    }

    try {
      // 完全一致チェック（@なしで保存されているため）
      const exactMatch = await prisma.user.findUnique({
        where: { displayID: cleanDisplayId }
      })

      // 自分のIDの場合は利用可能として扱う
      if (exactMatch && exactMatch.id !== currentUserId) {
        logger.database('SELECT', 'users', { displayID: cleanDisplayId, found: true, type: 'exact' });
        return NextResponse.json({
          available: false,
          reason: 'already_taken',
          message: 'このサービスIDは既に使用されています'
        })
      }

      logger.database('SELECT', 'users', { displayID: cleanDisplayId, found: false });
      return NextResponse.json({
        available: true,
        reason: 'available',
        message: 'このサービスIDは利用可能です'
      })

    } catch (dbError) {
      console.error('DisplayID check database error:', dbError);
      logger.error('DisplayID check database error', dbError as Error);
      
      // データベースエラーの場合は、フォーマットチェックのみで許可
      return NextResponse.json({
        available: true,
        reason: 'format_check_only',
        message: 'フォーマットチェックのみ実行しました'
      })
    }

  } catch (error) {
    console.error('DisplayID check error:', error);
    logger.error('DisplayID check error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}