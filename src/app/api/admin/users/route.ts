import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

async function handleGET(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証・管理者権限チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // セキュリティログ
    logger.userAction('admin_users_list', user.id, 'admin', {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    });

    // ユーザー一覧を取得
    const users = await prisma.user.findMany({
      include: {
        account: {
          select: {
            accountStatus: true,
            role: true,
            loginCount: true,
            lastLoginAt: true
          }
        },
        gameProfile: {
          select: {
            hostedPartyCount: true,
            joinedPartyCount: true,
            reputationScore: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // レスポンス用のデータを整形
    const formattedUsers = users.map(user => {
      return {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        // emailフィールドは削除（Supabase Authから取得する必要がある場合は別途実装）
        createdAt: user.createdAt.toISOString(),
        accountStatus: user.account?.accountStatus || 'unknown',
        role: user.account?.role || 'user',
        loginCount: user.account?.loginCount || 0,
        lastLoginAt: user.account?.lastLoginAt?.toISOString(),
        hostedPartyCount: user.gameProfile?.hostedPartyCount || 0,
        joinedPartyCount: user.gameProfile?.joinedPartyCount || 0,
        reputationScore: user.gameProfile?.reputationScore || 0,
        deletedAt: user.deletedAt?.toISOString() || null
      };
    });

    // データアクセスログ
    logger.database('SELECT', 'users', { userId: user.id, recordCount: users.length });

    return NextResponse.json({
      users: formattedUsers,
      total: formattedUsers.length
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'admin_users_list'
    });
  }
}

// 自動制限適用でエクスポート（管理者権限チェックはroute-interceptorで自動適用）
export const GET = withAutoRestrictions(handleGET);
