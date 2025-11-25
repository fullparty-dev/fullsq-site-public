import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { withAutoRestrictions } from '@/lib/api-wrapper'
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler'
import { parseAndValidate } from '@/lib/api-helpers'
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

async function handlePUT(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized access attempt to display ID change API', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパースとバリデーション
    const { data: validatedData, error: validationError } = await parseAndValidate(
      request,
      displayIdChangeSchema,
      'display ID change'
    );

    if (validationError) {
      return validationError;
    }

    if (!validatedData) {
      return NextResponse.json(
        { error: 'Validation failed' },
        { status: 400 }
      );
    }

    const { newDisplayId, password } = validatedData

    // 現在のパスワードを確認（Supabaseユーザー情報を取得）
    const supabase = createServerSupabaseClient();
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.substring(7);
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    const { data: { user: supabaseUser }, error: getUserError } = await supabase.auth.getUser(token);
    if (getUserError || !supabaseUser?.email) {
      return NextResponse.json(
        { error: 'ユーザー情報の取得に失敗しました' },
        { status: 401 }
      );
    }
    
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: supabaseUser.email,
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
      newDisplayId: newDisplayId
    });

    // 表示ID変更をパーティメンバーに通知（非同期で実行、エラーは無視）
    void notifyPartyMembersOfProfileUpdate(user.id);

    return NextResponse.json({
      message: 'サービスIDが変更されました',
      newDisplayId: newDisplayId
    })
    
  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'change_display_id'
    });
  }
}

// 自動制限適用でエクスポート
export const PUT = withAutoRestrictions(handlePUT);
