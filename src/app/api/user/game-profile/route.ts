import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { gameProfileSchema } from '@/lib/validation/auth'
import { logger } from '@/lib/logger'
import { z } from 'zod'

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

    // リクエストボディのバリデーション
    let body
    try {
      body = await request.json()
    } catch {
      logger.security('Invalid JSON in game profile update', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }

    // Zodスキーマでバリデーション
    let validatedData
    try {
      validatedData = gameProfileSchema.parse(body)
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.security('Invalid input in game profile update', {
          errors: error.issues,
          userAgent: request.headers.get('user-agent'),
          userId: user.id
        });
        return NextResponse.json(
          { 
            error: 'Invalid input data',
            details: error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        )
      }
      throw error
    }

    console.log('🎮 Game profile update - VALIDATED DATA:', validatedData)

    const { ingameId, vcId, ownedGames, ownedVcTools } = validatedData

    // トランザクションで安全に更新
    const updatedGameProfile = await prisma.$transaction(async (tx) => {
      // プロフィールを更新または作成
      await tx.userGameProfile.upsert({
        where: { userId: user.id },
        update: {
          ownedGames: ownedGames || undefined,
          ownedVcTools: ownedVcTools || undefined,
          updatedAt: new Date(),
        },
        create: {
          userId: user.id,
          ownedGames: ownedGames || [],
          ownedVcTools: ownedVcTools || [],
          isDiscordLinked: false,
          lastMatchedUserIds: [],
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: [],
        },
      });

      // 既存の構造化IDを削除
      await tx.userGameId.deleteMany({
        where: { userId: user.id },
      });
      
      await tx.userVcId.deleteMany({
        where: { userId: user.id },
      });

      // 新しい構造化IDを作成
      if (ingameId) {
        for (const [gameId, value] of Object.entries(ingameId)) {
          if (typeof value === 'string' && value.trim()) {
            await tx.userGameId.create({
              data: {
                userId: user.id,
                gameId,
                value: value.trim(),
              },
            });
          }
        }
      }

      if (vcId) {
        for (const [vcToolId, value] of Object.entries(vcId)) {
          if (typeof value === 'string' && value.trim()) {
            await tx.userVcId.create({
              data: {
                userId: user.id,
                vcToolId,
                value: value.trim(),
              },
            });
          }
        }
      }

      // 更新されたプロフィールを構造化IDと一緒に返す
      return await tx.userGameProfile.findUnique({
        where: { userId: user.id },
        include: {
          gameIds: true,
          vcIds: true,
        },
      });
    })

    logger.userAction('game_profile_update', user.id, 'game_profile', {
      updatedFields: Object.keys(validatedData)
    });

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
