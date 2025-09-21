import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const displayId = searchParams.get('displayId');
    
    if (!displayId) {
      return NextResponse.json(
        { error: 'displayId parameter is required' },
        { status: 400 }
      );
    }

    // displayIDでユーザーを検索
    const user = await prisma.user.findUnique({
      where: {
        displayID: displayId,
      },
      select: {
        id: true,
        displayID: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      displayId,
      found: !!user,
      user,
    });
  } catch (error) {
    console.error('Error checking user:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
