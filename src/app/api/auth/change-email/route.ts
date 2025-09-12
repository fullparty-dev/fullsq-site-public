import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import rateLimiter, { RATE_LIMITS, getClientIP } from '@/lib/rateLimiter';

export async function POST(request: NextRequest) {
  try {
    // レート制限チェック
    const identifier = getClientIP(request);
    const { allowed } = rateLimiter.check(identifier, RATE_LIMITS.auth.limit, RATE_LIMITS.auth.windowMs);
    
    if (!allowed) {
      return NextResponse.json(
        { error: 'リクエストが多すぎます。しばらく待ってから再試行してください。' },
        { status: 429 }
      );
    }

    const { newEmail, password } = await request.json();

    if (!newEmail || !password) {
      return NextResponse.json(
        { error: '新しいメールアドレスとパスワードが必要です。' },
        { status: 400 }
      );
    }

    // メールアドレスの形式チェック
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return NextResponse.json(
        { error: '有効なメールアドレスを入力してください。' },
        { status: 400 }
      );
    }

    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '認証が必要です。' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return NextResponse.json(
        { error: 'ユーザー情報の取得に失敗しました。' },
        { status: 401 }
      );
    }

    // 現在のメールアドレスと同じ場合でも確認メールを送信する
    // （ユーザーが同じアドレスに変更しようとした場合でも、確認プロセスを経る）
    // このチェックを削除して、常に確認メールを送信するようにする

    // 以前使っていたメールアドレスかどうかをチェック
    // pendingEmailChangeがある場合は、以前のメールアドレスに戻す可能性があるので許可
    const { prisma } = await import('@/lib/prisma');
    const userAccount = await prisma.userAccount.findUnique({
      where: { userId: user.id },
      select: { pendingEmailChange: true }
    });
    
    // pendingEmailChangeが設定されていて、それが新しいメールアドレスと同じ場合は許可
    // これは以前のメールアドレスに戻す場合
    if (userAccount?.pendingEmailChange === newEmail) {
      console.log('Allowing email change back to previous address:', newEmail);
    }

    // パスワードで再認証（サーバー側では別のSupabaseインスタンスを使用）
    if (!user.email) {
      return NextResponse.json(
        { error: 'ユーザーのメールアドレスが取得できません。' },
        { status: 400 }
      );
    }

    // パスワード認証用の新しいSupabaseクライアントインスタンス
    const authSupabase = createServerSupabaseClient();
    const { error: reauthError } = await authSupabase.auth.signInWithPassword({
      email: user.email,
      password: password,
    });

    if (reauthError) {
      return NextResponse.json(
        { error: 'パスワードが正しくありません。' },
        { status: 401 }
      );
    }

    // 新しいメールアドレスに確認メールを送信
    const { error: updateError } = await authSupabase.auth.updateUser({
      email: newEmail,
    });

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message || 'メールアドレス変更のリクエストに失敗しました。' },
        { status: 400 }
      );
    }

    // pendingEmailChangeを設定（以前のメールアドレスに戻す場合のため）
    try {
      const { prisma } = await import('@/lib/prisma');
      await prisma.userAccount.upsert({
        where: { userId: user.id },
        update: { 
          pendingEmailChange: newEmail,
          emailChangeToken: null,
          emailChangeTokenExpires: null
        },
        create: {
          userId: user.id,
          accountStatus: 'active',
          planType: 'free',
          pendingEmailChange: newEmail,
        }
      });
    } catch (dbError) {
      console.error('Database update error for pendingEmailChange:', dbError);
      // エラーが発生してもメール送信は成功しているので続行
    }

    // Supabase Authの情報を参照してフロントエンドとDBを更新
    try {
      const { prisma } = await import('@/lib/prisma');
      
      // Supabase Authの最新情報を取得
      const { data: { user: updatedUser }, error: getUserError } = await authSupabase.auth.getUser();
      
      if (getUserError || !updatedUser) {
        console.error('Failed to get updated user info:', getUserError);
        // エラーが発生してもメール送信は成功しているので続行
      } else {
        // Prismaのusersテーブルを更新
        await prisma.user.update({
          where: { id: user.id },
          data: { email: updatedUser.email },
        });
        
        console.log('Updated user email in database:', updatedUser.email);
      }
    } catch (dbError) {
      console.error('Database update error:', dbError);
      // エラーが発生してもメール送信は成功しているので続行
    }

    return NextResponse.json({
      message: '確認メールを送信しました。新しいメールアドレスを確認してリンクをクリックしてください。',
    });

  } catch (error) {
    console.error('Change email error:', error);
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました。' },
      { status: 500 }
    );
  }
}
