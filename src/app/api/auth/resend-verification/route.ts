import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    console.log('🔗 再送信API呼び出し開始');
    
    const body = await request.json();
    console.log('🔗 リクエストボディ:', body);
    
    const { email } = body;

    if (!email) {
      console.log('❌ メールアドレスが不足');
      return NextResponse.json(
        { error: 'メールアドレスが必要です' },
        { status: 400 }
      );
    }
    
    console.log('🔗 メールアドレス:', email);

    const supabase = createServerSupabaseClient();

    console.log('🔗 Supabase再送信開始');
    
    // メール認証の再送信
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/verify`
      }
    });

    if (error) {
      console.error('❌ メール再送信エラー:', error);
      
      // レート制限エラーの場合は適切なメッセージを返す
      if (error.code === 'over_email_send_rate_limit') {
        return NextResponse.json(
          { 
            error: 'セキュリティのため、少し時間をおいてから再送信してください。',
            code: 'rate_limit',
            retryAfter: error.message.match(/(\d+)/)?.[1] || '60'
          },
          { status: 429 }
        );
      }
      
      return NextResponse.json(
        { error: error.message || 'メールの再送信に失敗しました' },
        { status: 400 }
      );
    }

    console.log('✅ メール再送信成功');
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
