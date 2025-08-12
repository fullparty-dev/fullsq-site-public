import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'

export async function PUT(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7)
    
    // Supabaseでトークンを検証
    const supabase = createServerSupabaseClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { ingameId, vcId } = body

    // ゲームプロファイルを更新または作成
    const updatedGameProfile = await prisma.userGameProfile.upsert({
      where: { userId: user.id },
      update: {
        ingameId: ingameId || {},
        vcId: vcId || {},
        updatedAt: new Date(),
      },
      create: {
        userId: user.id,
        ingameId: ingameId || {},
        vcId: vcId || {},
        ownedGames: [],
        ownedVcTools: [],
        isDiscordLinked: false,
        lastMatchedUserIds: [],
        hostedPartyCount: 0,
        joinedPartyCount: 0,
        reputationScore: 0,
        joinedPartyIds: [],
      },
    })

    return NextResponse.json({
      gameProfile: updatedGameProfile,
    })
    
  } catch (error) {
    console.error('Game profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
