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

    // ゲームプロフィールを更新
    const updatedProfile = await prisma.userGameProfile.update({
      where: { userId: user.id },
      data: validatedData
    });

    return NextResponse.json({
      success: true,
      message: 'ゲームプロフィールを更新しました',
      data: updatedProfile
    });
    
  } catch (error) {
    console.error('Game profile update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
