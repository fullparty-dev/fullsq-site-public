import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { notifyPartyMembersOfProfileUpdate } from '@/lib/realtime'
import { createServerSupabaseClient } from '@/lib/supabase'


const displayIdChangeSchema = z.object({
  newDisplayId: z.string()
    .min(3, 'サービスIDは3文字以上で入力してください')
    .max(20, 'サービスIDは20文字以下で入力してください')
    .regex(/^[a-zA-Z0-9_-]+$/, 'サービスIDは英数字、ハイフン、アンダースコアのみ使用できます'),
  password: z.string().min(1, 'パスワードを入力してください'),
})

export async function PUT(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized access attempt to display ID change API', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      logger.security('Invalid token used for display ID change', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    // リクエストボディのバリデーション
    let body
    try {
      body = await request.json()
    } catch {
      logger.security('Invalid JSON in display ID change request', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }

    // Zodスキーマでバリデーション
    let validatedData
    try {
      validatedData = displayIdChangeSchema.parse(body)
    } catch (_error) {
      if (_error instanceof z.ZodError) {
        logger.security('Invalid input in display ID change', {
          errors: _error.issues,
          userAgent: request.headers.get('user-agent')
        });
        return NextResponse.json(
          { 
            error: 'Invalid input data',
            details: _error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        )
      }
      throw _error
    }

    const { newDisplayId, password } = validatedData

    // 現在のパスワードを確認
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: password,
    })

    if (signInError) {
      logger.security('Invalid password in display ID change attempt', {
        userId: user.id,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'パスワードが正しくありません' },
        { status: 400 }
      )
    }

    // 新しい表示IDが既に使用されていないかチェック
    const existingUser = await prisma.user.findUnique({
      where: { displayID: newDisplayId },
      select: { id: true }
    })
    
    if (existingUser && existingUser.id !== user.id) {
      return NextResponse.json(
        { error: 'このサービスIDは既に使用されています' },
        { status: 400 }
      )
    }

    // データベースで表示IDを更新
    await prisma.user.update({
      where: { id: user.id },
      data: { displayID: newDisplayId }
    })

    logger.userAction('display_id_changed', user.id, 'user', {
      oldDisplayId: user.user_metadata?.displayID,
      newDisplayId: newDisplayId
    });

    // 表示ID変更をパーティメンバーに通知（非同期で実行、エラーは無視）
    void notifyPartyMembersOfProfileUpdate(user.id);

    return NextResponse.json({
      message: 'サービスIDが変更されました',
      newDisplayId: newDisplayId
    })
    
  } catch (_error) {
    logger.error('Display ID change error', _error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
