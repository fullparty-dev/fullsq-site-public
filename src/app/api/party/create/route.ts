import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

const PARTY_STATUS_OPEN = 'open' as const;
const RECRUITMENT_STATUS_AVAILABLE = 'available' as const;

// パーティ作成リクエストの型定義
const createPartySchema = z.object({
  gameId: z.string().min(1, 'ゲームIDは必須です'),
  modeId: z.string().min(1, 'モードIDは必須です').transform(val => val.toLowerCase()),
  maxMembers: z.number().min(2).max(20),
  requireFull: z.boolean(),
  vcTool: z.string().min(1, 'VCツールは必須です').transform(val => val.toLowerCase()),
  acceptedDevices: z.array(z.string()).min(1, '対応デバイスを最低1つ選択してください').transform(devices => devices.map(d => d.toLowerCase())),
  styleTags: z.array(z.string()).optional(),
  ageGroup: z.string().optional(),
  message: z.string().max(500, 'メッセージは500文字以内で入力してください'),
  roles: z.array(z.string()).optional(),
  rankRange: z.array(z.string()).optional(),
  startTime: z.string().optional() // 開始時間を追加
});

export async function POST(request: NextRequest) {
  try {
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

    // Supabaseで認証確認
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for party creation', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }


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
      rankRange,
      startTime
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

    // ユーザーが既にパーティを主催しているか参加しているかをチェック
    const existingParty = await prisma.party.findFirst({
      where: {
        OR: [
          { hostId: user.id }, // ホストとして参加
          { 
            members: {
              some: {
                userId: user.id,
                leftAt: null // 退出していないメンバーのみ
              }
            }
          } // メンバーとして参加
        ],
        partyStatus: PARTY_STATUS_OPEN
      },
      include: {
        members: {
          where: {
            userId: user.id,
            leftAt: null
          },
          include: {
            user: {
              select: {
                id: true,
                displayID: true,
                name: true
              }
            }
          }
        }
      }
    });

    if (existingParty) {
      const isHost = existingParty.hostId === user.id;
      const partyType = isHost ? '主催している' : '参加している';
      
      return NextResponse.json(
        { 
          error: `既に他のパーティに${partyType}ため、新しいパーティを作成できません。先に既存のパーティから退出してください。`,
          details: {
            otherPartyId: existingParty.id,
            otherPartyGame: existingParty.gameTitle,
            isHost: isHost
          }
        },
        { status: 400 }
      );
    }

    // UserGameProfileの存在確認と作成
    let userGameProfile = await prisma.userGameProfile.findUnique({
      where: { userId: user.id }
    });

    if (!userGameProfile) {
      userGameProfile = await prisma.userGameProfile.create({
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

    // パーティIDはPrismaのCUIDで自動生成されるため、手動生成は不要


    // 開始時間の処理
    let startAtDate: Date;
    
    if (startTime && startTime !== 'now') {
      // startTimeが"HH:MM"形式の場合は現在の日付に適用
      if (startTime.includes(':') && startTime.length === 5) {
        const [hStr, mStr] = startTime.split(':');
        const hours = Number(hStr ?? 0);
        const minutes = Number(mStr ?? 0);
        startAtDate = new Date();
        startAtDate.setHours(hours, minutes, 0, 0);
        
        // 過去の時間の場合は翌日に設定
        if (startAtDate <= new Date()) {
          startAtDate.setDate(startAtDate.getDate() + 1);
        }
      } else {
        // ISO形式または他の形式の場合はそのまま使用
        startAtDate = new Date(startTime);
      }
    } else {
      // startTimeが'now'または未指定の場合は現在時刻を使用
      startAtDate = new Date();
    }

    // データベースにパーティを保存
    
    const createdParty = await prisma.party.create({
      data: {
        hostId: user.id,
        creatorId: user.id,
        gameTitle: gameId,
        type: modeId, // 既にスキーマで正規化済み
        startAt: startAtDate,
        requireFull,
        maxMembers,
        acceptedDevices,
        vcTool,
        message,
        isFullConfirmed: false,
        partyStatus: PARTY_STATUS_OPEN,
        recruitmentStatus: RECRUITMENT_STATUS_AVAILABLE,
        terminationReason: null,
        isRated: false,
        hasBeenEstablished: false,
        styleTags: styleTags || [],
        ageGroup: ageGroup || null,
        roles: roles && roles.length > 0 ? roles : [],
        rankRange: rankRange || [],
        // ホストを最初のメンバーとして追加
        members: {
          create: {
            userId: user.id,
            joinedAt: new Date(),
            roles: roles || []
          }
        }
      }
    });
    
    // パーティ作成完了
    // ユーザーのゲームプロフィールを更新（主催パーティ数をインクリメント）
    await prisma.userGameProfile.update({
      where: { userId: user.id },
      data: {
        hostedPartyCount: {
          increment: 1
        },
        joinedPartyIds: {
          push: createdParty.id
        },
        updatedAt: new Date().toISOString()
      }
    });

    // パーティ作成ログ
    logger.info('Party created', {
      userId: user.id,
      partyId: createdParty.id
    });
    
    // ユーザーアクションログ
    logger.userAction('party_created', user.id, 'party', {
      partyId: createdParty.id,
      gameTitle: createdParty.gameTitle,
      maxMembers: createdParty.maxMembers
    });

    // Google Analytics 4 イベント追跡
    // 注意: サーバーサイドでは直接gtagを呼べないため、
    // フロントエンドで追跡する必要があります

    // 作成されたパーティのメンバー情報を取得
    const partyMembers = await prisma.partyMember.findMany({
      where: { partyId: createdParty.id },
      select: { userId: true }
    });

    return NextResponse.json({
      success: true,
      party: {
        id: createdParty.id,
        gameTitle: createdParty.gameTitle,
        type: createdParty.type,
        maxMembers: createdParty.maxMembers,
        memberIds: partyMembers.map(member => member.userId),
        partyStatus: createdParty.partyStatus,
        recruitmentStatus: createdParty.recruitmentStatus,
        terminationReason: createdParty.terminationReason
      }
    });

  } catch (_error) {
    // エラーログは既にレスポンスで返されるため、console.logは不要
    
    const errorResponse = {
      error: 'Internal server error',
      details: _error instanceof Error ? _error.message : 'Unknown error',
      stack: _error instanceof Error ? _error.stack : undefined,
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
