import { NextRequest, NextResponse } from 'next/server';

import { createServerSupabaseClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { token, type } = await request.json();

    if (!token || type !== 'signup') {
      return NextResponse.json(
        { error: '無効な認証トークンです' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // メール認証を完了
    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: 'signup',
    });

    if (error) {
      // エラーログは既にレスポンスで返されるため、console.logは不要
      
      // 期限切れエラーの特別な処理
      if (error.message?.includes('expired') || error.message?.includes('invalid')) {
        return NextResponse.json(
          { 
            error: '認証リンクの有効期限が切れています。新しい確認メールを送信してください。',
            code: 'otp_expired'
          },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: error.message || 'メール認証に失敗しました' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: 'メールアドレスが正常に認証されました' 
    });

  } catch (_error) {
    // エラーログは既にレスポンスで返されるため、console.logは不要
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    );
  }
}
