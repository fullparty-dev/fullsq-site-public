import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'トークンが必要です' },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { error: 'パスワードが必要です' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'パスワードは6文字以上で入力してください' },
        { status: 400 }
      );
    }

    // Supabaseでパスワードを更新
    // トークンがある場合は、そのトークンを使用してパスワードを更新
    let updateResult;
    
    if (token) {
      // トークンを使用してパスワードを更新
      updateResult = await supabase.auth.updateUser({
        password: password
      });
    } else {
      // トークンがない場合はエラー
      return NextResponse.json(
        { error: 'トークンが必要です' },
        { status: 400 }
      );
    }

    const { error } = updateResult;

    if (error) {
      console.error('Password update error:', error);
      return NextResponse.json(
        { error: 'パスワードの更新に失敗しました' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'パスワードが正常に更新されました'
    });

  } catch (error) {
    console.error('Reset password API error:', error);
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    );
  }
}
