import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { signupSchema } from '@/lib/validations/auth'
import { prisma } from '@/lib/prisma'
import { ACCOUNT_STATUS, PLAN_TYPE, USER_ROLE } from '@/types/schema'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // バリデーション
    const validatedData = signupSchema.parse(body)
    
    // Supabaseでサインアップ
    const { data, error } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
    })
    
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    // ユーザーが作成された場合、Prismaで初期データを作成
    if (data.user) {
      // 招待コードを生成
      const inviteCode = generateInviteCode()
      
      // ユーザー基本情報を作成
      await prisma.user.create({
        data: {
          id: data.user.id,
          name: validatedData.email.split('@')[0], // 一時的な名前
          displayID: data.user.id,
          createdBy: 'email',
          termsAcceptedAt: new Date(),
          isFirstLoginComplete: false,
          inviteCode: inviteCode,
        },
      })
      
      // ユーザーアカウント情報を作成
      await prisma.userAccount.create({
        data: {
          userId: data.user.id,
          accountStatus: ACCOUNT_STATUS.ACTIVE,
          loginCount: 0,
          planType: PLAN_TYPE.FREE,
          coinBalance: 0,
          role: USER_ROLE.USER,
          accountRestrictionLevel: 'none',
          specialFlags: [],
          promoCodeHistory: [],
        },
      })
      
      // ユーザーゲームプロファイルを作成
      await prisma.userGameProfile.create({
        data: {
          userId: data.user.id,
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
        },
      })
      
      // ユーザー設定を作成
      await prisma.userSettings.create({
        data: {
          userId: data.user.id,
          notificationPrefs: {
            dm: true,
            matchSuccess: true,
            partyInvite: true,
            systemNotification: true,
          },
          dmPreference: 'anyone',
          friendRequestPreference: 'anyone',
        },
      })
      
      // ユーザープロファイル（学習データ）を作成
      await prisma.userProfile.create({
        data: {
          userId: data.user.id,
          learnedJoinProfile: {
            type: 'default',
            requireFull: false,
            vcTool: 'none',
          },
          activeHoursHistogram: {},
          learnedFilterBias: [],
          playStyleTags: [],
          postStyleTags: [],
          joinStyleTags: [],
        },
      })
    }
    
    return NextResponse.json({
      user: data.user,
      session: data.session,
    })
    
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// 招待コード生成関数
function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}