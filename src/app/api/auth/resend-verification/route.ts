import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'メールアドレスが必要です' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // メール認証の再送信
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });

    if (error) {
      console.error('メール再送信エラー:', error);
      return NextResponse.json(
        { error: error.message || 'メールの再送信に失敗しました' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: '確認メールを再送信しました' 
    });

  } catch (error) {
    console.error('メール再送信処理エラー:', error);
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    );
  }
}
