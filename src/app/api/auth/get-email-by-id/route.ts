import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const { displayId } = await request.json();
    
    console.log('Received displayId:', displayId);

    if (!displayId) {
      return NextResponse.json(
        { error: 'displayId is required' },
        { status: 400 }
      );
    }

    // データベースからdisplayIDでユーザーを検索
    const user = await prisma.user.findUnique({
      where: {
        displayID: displayId,
      },
      select: {
        id: true,
        displayID: true,
        email: true,
      },
    });

    console.log('Found user in database:', user);

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      email: user.email,
      displayID: user.displayID,
    });
  } catch (error) {
    console.error('Error fetching user by displayID:', error);
    
    // Prisma P1001エラー（データベース接続エラー）の特別処理
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P1001') {
      return NextResponse.json(
        { 
          error: 'データベースに接続できません。WiFi環境やネットワーク設定を確認してください。',
          type: 'network_connection_error',
          hint: 'VPN、ファイアウォール、または制限されたWiFi環境が原因の可能性があります。モバイル回線でお試しください。'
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
