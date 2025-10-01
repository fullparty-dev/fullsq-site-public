import { NextResponse } from 'next/server';

import { prisma } from '@/lib/prisma';

// 公開用メンテナンス情報取得（認証不要）
export async function GET() {
  try {
    // メンテナンス情報を取得
    const maintenanceInfo = await prisma.maintenanceInfo.findFirst({
      where: {
        OR: [
          { isAnnouncement: true },
          { isMaintenance: true }
        ]
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: maintenanceInfo
    });

  } catch {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
