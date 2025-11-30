import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody, validateWithSafeParse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';

const PARTY_STATUS_OPEN = 'open' as const;
const RECRUITMENT_STATUS_AVAILABLE = 'available' as const;

// パーティ作成リクエストの型定義
const createPartySchema = z.object({
  gameId: z.string().min(1, 'ゲームIDは必須です'),
  modeId: z.string().min(1, 'モードIDは必須です').transform(val => val.toLowerCase()),
  maxMembers: z.number().min(2).max(20),
  requireFull: z.boolean(),
  vcTool: z.string().min(1, 'VCツールは必須です'),
  acceptedDevices: z.array(z.string()).min(1, '対応デバイスを最低1つ選択してください'),
  styleTags: z.array(z.string()).optional(),
  ageGroup: z.string().optional(),
  message: z.string().max(500, 'メッセージは500文字以内で入力してください'),
  roles: z.array(z.string()).optional(),
  rankRange: z.array(z.string()).optional(),
  startTime: z.string().optional(), // 開始時間を追加
  companionCount: z.number().int().min(0).max(10).optional().default(0), // 仲間の数（0以上、上限10）
  companionRoles: z.record(z.string(), z.array(z.string())).optional().default({}) // 仲間のロール { [companionIndex]: string[] }
});

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得（withAutoRestrictionsで認証チェック済み）
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized party creation attempt', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody(request, 'party creation');
    if (parseError) {
      return parseError;
    }

    // バリデーション
    const { data: validatedData, error: validationError } = validateWithSafeParse(
      createPartySchema,
      body,
      request,
      'party creation'
    );

    if (validationError) {
      return validationError;
    }

    if (!validatedData) {
      return NextResponse.json(
        { error: 'Validation failed' },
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
      startTime,
      companionCount = 0,
      companionRoles = {}
    } = validatedData;
    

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
    // 仲間数が0より大きい場合は、代表者と仲間を一度に作成する必要があるため、トランザクションを使用
    const createdParty = await prisma.$transaction(async (tx) => {
      // まずパーティを作成（代表者のみ）
      const party = await tx.party.create({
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
          // ホストを最初のメンバーとして追加（代表者）
          members: {
            create: {
              userId: user.id,
              joinedAt: new Date(),
              roles: roles || [],
              isCompanion: false
            }
          }
        },
        include: {
          members: true
        }
      });

      // 代表者のPartyMemberレコードを取得
      const representativeMember = party.members.find(m => m.userId === user.id && !m.isCompanion);
      
      if (!representativeMember) {
        throw new Error('代表者のメンバーレコードの作成に失敗しました');
      }

      // 仲間がいる場合は、仲間のPartyMemberレコードを作成
      if (companionCount > 0 && representativeMember) {
        const companionMembers = [];
        for (let i = 1; i <= companionCount; i++) {
          // 仲間の個別ロールがあれば使用、なければ代表者のロールを使用
          const companionRole = companionRoles[i.toString()] || companionRoles[i] || roles || [];
          companionMembers.push({
            partyId: party.id,
            userId: user.id, // 代表者のuserIdを再利用
            joinedAt: new Date(),
            roles: companionRole,
            isCompanion: true,
            representativeMemberId: representativeMember.id,
            companionIndex: i
          });
        }
        
        await tx.partyMember.createMany({
          data: companionMembers
        });
      }

      return party;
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

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'party_creation'
    });
  }
}

// 自動制限適用でエクスポート
export const POST = withAutoRestrictions(handlePOST);
