import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ displayId: string }> }
) {
  try {
    const { displayId } = await params

    // ユーザー情報を取得
    const userData = await prisma.user.findUnique({
      where: { displayID: displayId },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true,
      },
    })

    if (!userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      user: userData,
    })
    
  } catch (error) {
    console.error('Public profile fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
