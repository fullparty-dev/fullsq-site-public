import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    // withdraw では email も必要なので、直接 Supabase から取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // ユーザー情報を取得
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: true,
        partyMembers: {
          include: { party: true }
        },
        hostedParties: true
      }
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // 既に退会済みかチェック
    if (dbUser.deletedAt) {
      return NextResponse.json(
        { error: 'User already withdrawn' },
        { status: 400 }
      );
    }

    // セキュリティログ
    logger.userAction('user_withdraw', user.id, 'user', {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    });

    // 退会処理
    const withdrawDate = new Date();
    
    // ユーザーを論理削除
    await prisma.user.update({
      where: { id: user.id },
      data: { 
        deletedAt: withdrawDate,
        // 退会時は表示IDを変更して再利用を防ぐ
        displayID: `withdrawn_${dbUser.displayID}_${withdrawDate.getTime()}`
      }
    });

    // アカウントステータスを退会に変更
    if (dbUser.account) {
      await prisma.userAccount.update({
        where: { userId: user.id },
        data: { 
          accountStatus: 'withdrawn',
          updatedAt: withdrawDate
        }
      });
    }

    // アクティブなパーティから退出
    const activeParties = dbUser.partyMembers.filter(member => 
      member.party.partyStatus === 'open' && !member.leftAt
    );

    for (const member of activeParties) {
      await prisma.partyMember.update({
        where: { id: member.id },
        data: { leftAt: withdrawDate }
      });
    }

    // ホストしているパーティを閉じる
    const hostedParties = dbUser.hostedParties.filter(party => 
      party.partyStatus === 'open'
    );

    for (const party of hostedParties) {
      await prisma.party.update({
        where: { id: party.id },
        data: { 
          partyStatus: 'closed',
          recruitmentStatus: null,
          terminationReason: 'cancelled',
          endedAt: withdrawDate
        }
      });
    }

    // アクションログ
    logger.userAction('user_withdrawn', user.id, 'user', {
      displayID: dbUser.displayID,
      email: user.email,
      withdrawDate: withdrawDate.toISOString(),
      activePartiesLeft: activeParties.length,
      hostedPartiesCancelled: hostedParties.length,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json({
      success: true,
      message: '退会手続きが完了しました',
      withdrawDate: withdrawDate.toISOString(),
      details: {
        activePartiesLeft: activeParties.length,
        hostedPartiesCancelled: hostedParties.length
      }
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'withdraw_user'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
