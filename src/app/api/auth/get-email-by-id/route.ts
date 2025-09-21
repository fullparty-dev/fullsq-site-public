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
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
