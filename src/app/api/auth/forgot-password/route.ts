import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import rateLimiter, { RATE_LIMITS } from '@/lib/rateLimiter';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    // レート制限チェック
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const { allowed, resetTime } = rateLimiter.check(ip, RATE_LIMITS.auth.limit, RATE_LIMITS.auth.windowMs);
    
    if (!allowed) {
      return NextResponse.json(
        {
          error: 'リクエストが多すぎます。しばらく時間をおいてから再試行してください。',
          code: 'rate_limit',
          retryAfter: Math.ceil((resetTime - Date.now()) / 1000)
        },
        { status: 429 }
      );
    }

    const { email } = await request.json();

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
      console.error('Password reset error:', error);
      return NextResponse.json(
        { error: 'パスワードリセットメールの送信に失敗しました' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'パスワードリセットメールを送信しました',
      email: email
    });

  } catch (error) {
    console.error('Forgot password API error:', error);
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    );
  }
}
