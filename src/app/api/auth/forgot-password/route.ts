import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      email?: string;
    }>(request, 'forgot password');

    if (parseError) {
      return parseError;
    }

    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'メールアドレスが必要です' },
        { status: 400 }
      );
    }

    // メールアドレスの形式チェック
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '有効なメールアドレスを入力してください' },
        { status: 400 }
      );
    }

    // Supabaseでパスワードリセットメールを送信
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/reset-password?type=recovery`,
    });

    if (error) {
      return NextResponse.json(
        { error: 'パスワードリセットメールの送信に失敗しました' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'パスワードリセットメールを送信しました',
      email: email
    });

  } catch (_error) {
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    );
  }
}
