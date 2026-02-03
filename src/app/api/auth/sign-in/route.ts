import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

import { parseJsonBody } from '@/lib/api-helpers';
import { formatAuthError } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * サインインAPI（メールまたはdisplayID + パスワード）
 * サーバー側でemailを解決し、Supabaseでサインインしてセッションを返す。
 * クライアントにメールアドレスを返さないため、displayIDからの漏洩を防ぐ。
 */
export async function POST(request: NextRequest) {
  try {
    const { body, error: parseError } = await parseJsonBody<{
      emailOrId?: string;
      password?: string;
    }>(request, 'sign-in');

    if (parseError) {
      return parseError;
    }

    const { emailOrId, password } = body;

    if (!emailOrId || !password) {
      return NextResponse.json(
        { error: 'メールアドレスまたはIDとパスワードを入力してください' },
        { status: 400 }
      );
    }

    const isEmail = emailOrId.includes('@') && emailOrId.includes('.');
    let email: string;

    if (isEmail) {
      email = emailOrId;
    } else {
      const user = await prisma.user.findUnique({
        where: { displayID: emailOrId },
        select: { email: true },
      });
      if (!user) {
        return NextResponse.json(
          { error: '指定されたIDが見つかりません' },
          { status: 401 }
        );
      }
      email = user.email;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      const formatted = formatAuthError(error);
      return NextResponse.json(
        { error: formatted.message, code: formatted.code },
        { status: 401 }
      );
    }

    if (!data.session) {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at,
      },
      user: data.user,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const body: { error: string; details?: string } = { error: 'サインイン中にエラーが発生しました' };
    if (process.env.NODE_ENV === 'development') {
      body.details = errorMessage;
    }
    return NextResponse.json(body, { status: 500 });
  }
}
