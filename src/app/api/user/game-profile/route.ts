import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { notifyPartyMembersOfProfileUpdate } from '@/lib/realtime'
import { createServerSupabaseClient } from '@/lib/supabase'
import { gameProfileSchema } from '@/lib/validation/auth'


export async function GET(request: NextRequest) {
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

    // UserGameProfileを取得または作成
    let gameProfile = await prisma.userGameProfile.findUnique({
      where: { userId: user.id },
      include: {
        gameIds: true,
        vcIds: true
      }
    });

    if (!gameProfile) {
      // UserGameProfileが存在しない場合は作成
      gameProfile = await prisma.userGameProfile.create({
        data: {
          userId: user.id,
          isDiscordLinked: false,
          lastMatchedUserIds: [],
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: []
        },
        include: {
          gameIds: true,
          vcIds: true
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: gameProfile
    });
    
  } catch (_error) {
    logger.error('Game profile fetch failed', _error as Error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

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
    } catch (_error) {
      if (_error instanceof z.ZodError) {
        logger.security('Invalid input in game profile update', {
          errors: _error.issues,
          userAgent: request.headers.get('user-agent'),
          userId: user.id
        });
        return NextResponse.json(
          { 
            error: 'Invalid input data',
            details: _error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
          },
          { status: 400 }
        )
      }
      throw _error
    }

    // 構造化データを処理
    const { ingameId, vcId, ...otherData } = validatedData;
    
    // トランザクションで構造化データを更新
    const updatedProfile = await prisma.$transaction(async (tx) => {
      // UserGameProfileが存在するか確認し、なければ作成
      let existingProfile = await tx.userGameProfile.findUnique({
        where: { userId: user.id }
      });

      if (!existingProfile) {
        existingProfile = await tx.userGameProfile.create({
          data: {
            userId: user.id,
            isDiscordLinked: false,
            lastMatchedUserIds: [],
            hostedPartyCount: 0,
            joinedPartyCount: 0,
            reputationScore: 0,
            joinedPartyIds: []
          }
        });
      }

      // 既存のゲームIDとVC IDを削除
      await tx.userGameId.deleteMany({
        where: { userId: user.id }
      });
      await tx.userVcId.deleteMany({
        where: { userId: user.id }
      });
      
      // 新しいゲームIDを挿入（gameIdはマスターデータの形式で保存）
      if (ingameId && Object.keys(ingameId).length > 0) {
        await tx.userGameId.createMany({
          data: Object.entries(ingameId).map(([gameId, value]) => ({
            userId: user.id,
            gameId, // マスターデータの形式（Apex, VALO, OW2）で保存
            value: value.trim()
          }))
        });
      }
      
      // 新しいVC IDを挿入
      if (vcId && Object.keys(vcId).length > 0) {
        await tx.userVcId.createMany({
          data: Object.entries(vcId).map(([vcToolId, value]) => ({
            userId: user.id,
            vcToolId,
            value: value.trim()
          }))
        });
      }
      
      // その他のフィールドを更新
      return await tx.userGameProfile.update({
        where: { userId: user.id },
        data: otherData
      });
    });

    // ゲームプロフィール更新をパーティメンバーに通知（非同期で実行、エラーは無視）
    void notifyPartyMembersOfProfileUpdate(user.id);

    return NextResponse.json({
      success: true,
      message: 'ゲームプロフィールを更新しました',
      data: updatedProfile
    });
    
  } catch (_error) {
    logger.error('Game profile update failed', _error as Error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
