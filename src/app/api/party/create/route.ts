import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import SecurityRequestLogger from '@/lib/security/requestLogger';
import { z } from 'zod';

// パーティ作成リクエストの型定義
const createPartySchema = z.object({
  gameId: z.string().min(1, 'ゲームIDは必須です'),
  modeId: z.string().min(1, 'モードIDは必須です'),
  maxMembers: z.number().min(2).max(20),
  requireFull: z.boolean(),
  vcTool: z.string().min(1, 'VCツールは必須です'),
  acceptedDevices: z.array(z.string()).min(1, '対応デバイスを最低1つ選択してください'),
  styleTags: z.array(z.string()).optional(),
  ageGroup: z.string().optional(),
  message: z.string().max(500, 'メッセージは500文字以内で入力してください'),
  roles: z.array(z.string()).optional(),
  rankRange: z.array(z.string()).optional()
});

export async function POST(request: NextRequest) {
  console.log('🚀 パーティ作成API開始');
  try {
    console.log('🔐 認証チェック開始');
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized party creation attempt', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    console.log('🔑 Supabase認証開始');
    // Supabaseで認証確認
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.log('❌ 認証エラー:', authError?.message);
      logger.security('Invalid token for party creation', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }
    console.log('✅ 認証成功:', user.id);

    // リクエストボディの取得と検証
    const body = await request.json();
    const validationResult = createPartySchema.safeParse(body);
    
    if (!validationResult.success) {
      logger.warn('Invalid party creation data', {
        userId: user.id,
        errors: validationResult.error.issues
      });
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: validationResult.error.issues 
        },
        { status: 400 }
      );
    }

    const {
      gameId,
      modeId,
      maxMembers,
      requireFull,
      vcTool,
      acceptedDevices,
      styleTags,
      ageGroup,
      message,
      roles,
      rankRange
    } = validationResult.data;

    // ユーザー存在確認
    const userData = await prisma.user.findUnique({
      where: { id: user.id }
    });

    if (!userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // UserGameProfileの存在確認と作成
    let userGameProfile = await prisma.userGameProfile.findUnique({
      where: { userId: user.id }
    });

    if (!userGameProfile) {
      console.log('UserGameProfileが存在しないため作成します...');
      userGameProfile = await prisma.userGameProfile.create({
        data: {
          userId: user.id,
          ingameId: {},
          vcId: {},
          hostedPartyCount: 0,
          joinedPartyCount: 0,
          reputationScore: 0,
          joinedPartyIds: []
        }
      });
      console.log('UserGameProfile作成完了');
    }

    // パーティIDの生成（一意性保証）
    const partyId = `party_${user.id}_${Date.now()}`;

    console.log('パーティ作成開始...');
    // データベースにパーティを保存
    const createdParty = await prisma.party.create({
      data: {
        id: partyId,
        hostId: user.id,
        gameTitle: gameId,
        type: modeId.toUpperCase(),
        startAt: new Date(),
        requireFull,
        maxMembers,
        acceptedDevices,
        vcTool,
        message,
        isFullConfirmed: false,
        status: 'OPEN',
        isRated: false,
        styleTags: styleTags || [],
        ageGroup: ageGroup || null,
        roles: roles ? roles.map(roleId => ({ role: roleId, max: 1 })) : undefined,
        rankRange: rankRange || [],
        // ホストを最初のメンバーとして追加
        members: {
          create: {
            userId: user.id,
            joinedAt: new Date()
          }
        }
      }
    });
    console.log('パーティ作成完了:', createdParty.id);

    console.log('ユーザーゲームプロフィール更新開始...');
    // ユーザーのゲームプロフィールを更新（主催パーティ数をインクリメント）
    await prisma.userGameProfile.update({
      where: { userId: user.id },
      data: {
        hostedPartyCount: {
          increment: 1
        },
        joinedPartyIds: {
          push: partyId
        },
        updatedAt: new Date().toISOString()
      }
    });
    console.log('ユーザーゲームプロフィール更新完了');

    // セキュリティログ
    SecurityRequestLogger.logDataAccess('INSERT', 'parties', user.id, 1);
    
    // ユーザーアクションログ
    logger.userAction('party_created', user.id, 'party', {
      partyId: createdParty.id,
      gameTitle: createdParty.gameTitle,
      maxMembers: createdParty.maxMembers
    });

    console.log('パーティメンバー情報取得開始...');
    // 作成されたパーティのメンバー情報を取得
    const partyMembers = await prisma.partyMember.findMany({
      where: { partyId: createdParty.id },
      select: { userId: true }
    });
    console.log('パーティメンバー情報取得完了:', partyMembers.length, '人');

    return NextResponse.json({
      success: true,
      party: {
        id: createdParty.id,
        gameTitle: createdParty.gameTitle,
        type: createdParty.type,
        maxMembers: createdParty.maxMembers,
        memberIds: partyMembers.map(member => member.userId),
        status: createdParty.status
      }
    });

  } catch (error) {
    console.error('❌ Party creation error:', error);

    const errorResponse = {
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
