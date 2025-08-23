import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'
import { userCreateSchema } from '@/lib/validation/auth'
import { z } from 'zod'
import SecurityRequestLogger from '@/lib/security/requestLogger'

export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized access attempt to user creation API', {
        userAgent: request.headers.get('user-agent')
      });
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
      logger.security('Invalid token used for user creation', {
        userAgent: request.headers.get('user-agent')
      });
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
      logger.security('Invalid JSON in user creation request', {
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
      validatedData = userCreateSchema.parse(body)
    } catch (error) {
      if (error instanceof z.ZodError) {
        logger.security('Invalid input in user creation', {
          errors: error.issues,
          userAgent: request.headers.get('user-agent')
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

    const { displayID: originalDisplayID, name } = validatedData
    let displayID = originalDisplayID

    logger.userAction('user_creation', user.id, 'user', {
      displayID,
      name
    });

    // 既存のユーザーをPrismaでチェック
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true
      }
    });

    if (existingUser) {
      logger.info('User already exists in database', { userId: user.id });
      return NextResponse.json({
        user: existingUser,
        message: 'User already exists'
      })
    }

    // @を除去してクリーンなIDを取得
    const cleanDisplayId = displayID.replace(/^@+/, '');
    
    // displayIDの重複チェック（Prisma）
    const existingDisplayId = await prisma.user.findUnique({
      where: { displayID: cleanDisplayId },
      select: { id: true }
    });

    if (existingDisplayId) {
      logger.warn('DisplayID already exists', { displayID: cleanDisplayId, existingUserId: existingDisplayId.id });
      // 重複している場合は、ユニークなdisplayIDを生成
      const timestamp = Date.now().toString(36);
      const uniqueDisplayId = `${cleanDisplayId}_${timestamp}`;
      logger.info('Generated unique displayID', { original: cleanDisplayId, new: uniqueDisplayId });
      displayID = uniqueDisplayId;
    } else {
      displayID = cleanDisplayId;
    }

    // 招待コードを生成
    const inviteCode = `INV${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Prismaトランザクションで全テーブルを一括作成
    const newUser = await prisma.$transaction(async (tx) => {
      // メインユーザー作成
      if (!user.email) {
        throw new Error('User email is required');
      }
      
      const createdUser = await tx.user.create({
        data: {
          id: user.id,
          email: user.email,
          displayID: displayID,
          name: name,
          createdBy: 'email',
          termsAcceptedAt: new Date(),
          inviteCode: inviteCode,
          devices: [],
        }
      });

      // ユーザーアカウント情報を作成
      await tx.userAccount.create({
        data: {
          userId: createdUser.id,
          accountStatus: 'active',
          planType: 'free',
          coinBalance: 0,
          role: 'user',
          accountRestrictionLevel: 'none',
          specialFlags: [],
          promoCodeHistory: [],
        }
      });

      // ユーザー設定を作成
      await tx.userSettings.create({
        data: {
          userId: createdUser.id,
          notificationPrefs: {},
          dmPreference: 'anyone',
          friendRequestPreference: 'anyone',
        }
      });

      // ゲームプロフィールを作成
      await tx.userGameProfile.create({
        data: {
          userId: createdUser.id,
                  // ingameId, vcId は構造化テーブルに移行済み
          ownedGames: [],
          ownedVcTools: [],
          isDiscordLinked: false,
          lastMatchedUserIds: [],
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: [],
        }
      });

      // ユーザープロフィールを作成
      await tx.userProfile.create({
        data: {
          userId: createdUser.id,
          learnedJoinProfile: {},
          activeHoursHistogram: {},
          learnedFilterBias: [],
          playStyleTags: [],
          postStyleTags: [],
          joinStyleTags: [],
        }
      });

      return createdUser;
    });

    console.log('✅ User created successfully with Prisma transaction!', {
      id: newUser.id,
      displayID: newUser.displayID,
      name: newUser.name
    });

    logger.database('INSERT', 'users', { userId: user.id });

    // セキュリティログ - ユーザー作成成功
    const requestInfo = {
      method: request.method,
      url: request.url,
      path: new URL(request.url).pathname,
      userAgent: request.headers.get('user-agent') || 'unknown',
      ip: request.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date().toISOString(),
      headers: {},
      queryParams: {}
    }
    SecurityRequestLogger.logAuthEvent('user_creation', user.id, requestInfo, true);
    SecurityRequestLogger.logDataAccess('INSERT', 'users', user.id, 1);

    return NextResponse.json({
      user: newUser,
      message: 'User created successfully'
    })
    
  } catch (error) {
    logger.error('User creation error', error as Error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
