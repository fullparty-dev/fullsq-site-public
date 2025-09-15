import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params;

    // usersテーブルからユーザー情報を取得
    const user = await prisma.user.findMany({
      where: {
        displayID: displayId,
        deletedAt: null
      },
      select: {
        id: true,
        displayID: true,
        name: true,
        avatarUrl: true,
        bannerUrl: true,
        bio: true,
        clipUrl: true,
        devices: true,
        createdAt: true
      }
    });

    if (!user || user.length === 0) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      );
    }

    const userData = user[0];

    return NextResponse.json({
      success: true,
      data: {
        id: userData.id,
        displayID: userData.displayID,
        name: userData.name,
        avatarUrl: userData.avatarUrl,
        bannerUrl: userData.bannerUrl,
        bio: userData.bio,
        clipUrl: userData.clipUrl,
        devices: userData.devices,
        createdAt: userData.createdAt
      }
    });

  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
