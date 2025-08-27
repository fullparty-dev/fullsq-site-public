import { NextResponse } from 'next/server';
import { generateCSRFToken } from '@/lib/csrf';

export async function GET() {
  try {
    // CSRFトークンを生成
    const token = generateCSRFToken();

    // レスポンスヘッダーにトークンを設定
    const response = NextResponse.json({
      success: true,
      token: token
    });

    // セキュアなクッキーとしてトークンを設定
    response.cookies.set('csrf-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 // 24時間
    });

    return response;

  } catch {
    return NextResponse.json(
      { error: 'CSRFトークンの生成に失敗しました' },
      { status: 500 }
    );
  }
}

