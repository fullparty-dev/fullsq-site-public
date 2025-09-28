import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * displayIDでユーザーを取得するAPI
 * GET /api/users/[displayId]
 * Query Parameters:
 * - include: カンマ区切りで関連データを指定 (account,gameProfile,settings,profile)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params;

    // ユーザーを取得（BAN中のユーザーは除外）
    const user = await prisma.user.findFirst({
      where: {
        displayID: displayId,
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
          select: {
            hostedPartyCount: true,
            joinedPartyCount: true,
            reputationScore: true
          }
        },
        settings: {
          select: {
            notificationPrefs: true,
            dmPreference: true,
            friendRequestPreference: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        displayID: user.displayID,
        name: user.name,
        role: user.account?.role || 'user',
        gameProfile: user.gameProfile,
        settings: user.settings
      }
    });

  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}