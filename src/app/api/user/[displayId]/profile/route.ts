import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params;

    // 公開プロフィールビューからユーザー情報を取得
    const user = await prisma.$queryRaw`
      SELECT 
        u.id,
        u.display_id as "displayID",
        u.name,
        u.avatar_url as "avatarUrl",
        u.banner_url as "bannerUrl",
        u.bio,
        u.created_at as "createdAt"
      FROM public.profiles u
      WHERE u.display_id = ${displayId}
      AND u.deleted_at IS NULL
      LIMIT 1
    ` as Array<{
      id: string;
      displayID: string;
      name: string;
      avatarUrl: string | null;
      bannerUrl: string | null;
      bio: string | null;
      createdAt: Date;
    }>;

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
