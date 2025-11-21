import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { convertGameIdsToRecord, convertVcIdsToRecord } from '@/types/schema';

/**
 * displayIDでユーザーの公開プロフィールを取得するAPI
 * GET /api/user/[displayId]/profile
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params;

    if (!displayId) {
      return NextResponse.json(
        { error: 'Display ID is required' },
        { status: 400 }
      );
    }

    // ユーザーを取得（大文字小文字を区別しない、BAN中のユーザーは除外）
    const user = await prisma.user.findFirst({
      where: {
        displayID: {
          equals: displayId,
          mode: 'insensitive'
        },
        deletedAt: null,
        account: {
          accountStatus: {
            not: 'banned'
          }
        }
      },
      include: {
        account: {
          select: {
            role: true,
            specialFlags: true,
          }
        },
        gameProfile: {
          include: {
            gameIds: true,
            vcIds: true
          }
        },
        settings: {
          select: {
            notificationPrefs: true,
            dmPreference: true,
            friendRequestPreference: true
          }
        },
        profile: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      );
    }

    // ログ記録
    logger.userAction('public_profile_view', user.id, 'profile', {
      displayId,
      viewerIP: request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown'
    });

    // gameProfileのgameIdsとvcIdsをRecord型に変換
    const transformedGameProfile = user.gameProfile ? {
      ...user.gameProfile,
      gameIds: convertGameIdsToRecord(user.gameProfile.gameIds),
      vcIds: convertVcIdsToRecord(user.gameProfile.vcIds)
    } : null;

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        avatarUrl: user.avatarUrl,
        bannerUrl: user.bannerUrl,
        bio: user.bio,
        userDevice: user.userDevice,
        clipUrl: user.clipUrl,
        role: user.account?.role || 'user',
        account: {
          role: user.account?.role || 'user',
          specialFlags: user.account?.specialFlags || [],
        },
        gameProfile: transformedGameProfile,
        settings: user.settings,
        profile: user.profile,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });

  } catch (_error) {
    // エラーログは既にレスポンスで返されるため、console.logは不要
    
    // Prisma P1001エラー（データベース接続エラー）の特別処理
    if (_error && typeof _error === 'object' && 'code' in _error && _error.code === 'P1001') {
      return NextResponse.json(
        { 
          error: 'データベースに接続できません。WiFi環境やネットワーク設定を確認してください。',
          type: 'network_connection_error',
          hint: 'VPN、ファイアウォール、または制限されたWiFi環境が原因の可能性があります。モバイル回線でお試しください。',
          timestamp: new Date().toISOString()
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
