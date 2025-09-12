import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const { newEmail } = await request.json();

    if (!newEmail) {
      return NextResponse.json(
        { error: '新しいメールアドレスが必要です' },
        { status: 400 }
      );
    }

    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'ユーザー情報の取得に失敗しました' },
        { status: 401 }
      );
    }

    // Prismaのusersテーブルのemailフィールドを更新
    await prisma.user.update({
      where: { id: user.id },
      data: { email: newEmail },
    });

    // pendingEmailChangeをクリア
    await prisma.userAccount.update({
      where: { userId: user.id },
      data: { 
        pendingEmailChange: null,
        emailChangeToken: null,
        emailChangeTokenExpires: null
      },
    });

    logger.userAction('email_updated', user.id, 'user', {
      newEmail: newEmail
    });

    return NextResponse.json({
      message: 'メールアドレスが正常に更新されました',
      success: true
    });

  } catch (error) {
    console.error('Email update error:', error);
    return NextResponse.json(
      { error: 'メールアドレスの更新に失敗しました' },
      { status: 500 }
    );
  }
}
