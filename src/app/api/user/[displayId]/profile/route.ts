import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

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
            role: true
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

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        avatarUrl: user.avatarUrl,
        bannerUrl: user.bannerUrl,
        bio: user.bio,
        devices: user.devices,
        clipUrl: user.clipUrl,
        role: user.account?.role || 'user',
        gameProfile: user.gameProfile,
        settings: user.settings,
        profile: user.profile,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      }
    });

  } catch (error) {
    console.error('Error fetching user profile:', error);
    
    // Prisma P1001エラー（データベース接続エラー）の特別処理
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P1001') {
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
