import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  // 本番環境でも動作するように一時的にコメントアウト
  // if (process.env.NODE_ENV !== 'development') {
  //   return NextResponse.json({ error: '開発環境でのみ利用可能です' }, { status: 403 });
  // }

  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'メールアドレスが必要です' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    // ユーザー一覧を取得
    const { data: users, error: listError } = await supabase.auth.admin.listUsers();
    if (listError) {
      console.error('ユーザー一覧取得エラー:', listError);
      return NextResponse.json({ error: 'ユーザー情報の取得に失敗しました' }, { status: 500 });
    }

    // 指定されたメールアドレスのユーザーを検索
    const user = users.users.find(user => user.email === email);
    if (!user) {
      return NextResponse.json({ error: 'ユーザーが見つかりません' }, { status: 404 });
    }

    // メール確認を完了
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      email_confirm: true
    });

    if (error) {
      console.error('メール確認エラー:', error);
      return NextResponse.json({ error: 'メール確認に失敗しました' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'メール確認が完了しました',
      user: {
        id: data.user.id,
        email: data.user.email,
        emailConfirmedAt: data.user.email_confirmed_at
      }
    });

  } catch (error) {
    console.error('メール確認処理エラー:', error);
    return NextResponse.json({ error: 'サーバーエラーが発生しました' }, { status: 500 });
  }
}
