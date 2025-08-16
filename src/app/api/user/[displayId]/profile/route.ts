import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params
    
    console.log('🔍 Public profile API called - PRISMA VERSION for:', displayId);

    // Prismaで型安全にユーザー情報を取得
    const userData = await prisma.user.findUnique({
      where: { 
        displayID: displayId,
        // 退会していないユーザーのみ取得
        deletedAt: null
      },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    if (!userData) {
      console.log('❌ User not found or withdrawn:', displayId);
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }
    
    console.log('✅ Public profile data found for:', displayId, {
      id: userData.id,
      displayID: userData.displayID,
      name: userData.name,
      hasAccount: !!userData.account,
      hasGameProfile: !!userData.gameProfile,
      hasSettings: !!userData.settings,
      hasProfile: !!userData.profile
    });

    return NextResponse.json({
      user: userData,
    }, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    })
    
  } catch (error) {
    console.error('Public profile fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
