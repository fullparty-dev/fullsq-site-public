import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'
import { prisma } from '@/lib/prisma'
import { logger } from '@/lib/logger'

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

    const body = await request.json()
    const { displayID: originalDisplayID, name } = body
    let displayID = originalDisplayID

    if (!displayID || !name) {
      return NextResponse.json(
        { error: 'displayID and name are required' },
        { status: 400 }
      )
    }

    logger.userAction('user_creation', user.id, 'user', {
      displayID,
      name
    });

    // 既存のユーザーをチェック
    const existingUser = await prisma.user.findUnique({
      where: { id: user.id }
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
    
    // displayIDの重複チェック
    const existingDisplayId = await prisma.user.findUnique({
      where: { displayID: cleanDisplayId }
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

    // ユーザー情報を作成
    const newUser = await prisma.user.create({
      data: {
        id: user.id,
        displayID: displayID,
        name: name,
        createdBy: 'email',
        termsAcceptedAt: new Date(),
        inviteCode: inviteCode,
        devices: [],
      },
      include: {
        account: true,
        gameProfile: true,
        settings: true,
        profile: true,
      },
    });

    // ユーザーアカウント情報を作成
    await prisma.userAccount.create({
      data: {
        userId: user.id,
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
    await prisma.userSettings.create({
      data: {
        userId: user.id,
        notificationPrefs: {},
        dmPreference: 'anyone',
        friendRequestPreference: 'anyone',
      }
    });

    // ゲームプロフィールを作成
    await prisma.userGameProfile.create({
      data: {
        userId: user.id,
        ingameId: {},
        vcId: {},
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
    await prisma.userProfile.create({
      data: {
        userId: user.id,
        learnedJoinProfile: {},
        activeHoursHistogram: {},
        learnedFilterBias: [],
        playStyleTags: [],
        postStyleTags: [],
        joinStyleTags: [],
      }
    });

    logger.database('INSERT', 'users', { userId: user.id });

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
