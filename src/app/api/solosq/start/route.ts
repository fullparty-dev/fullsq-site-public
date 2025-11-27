import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { handleApiError, getUserFromRequest } from '@/lib/api-error-handler';
import { parseJsonBody, validateWithSafeParse } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { ranks } from '@/lib/masterData/ranks';
import { processMatching } from '@/lib/solosq/process-matching';

// マッチング開始リクエストの型定義
const startMatchingSchema = z.object({
  gameId: z.string().min(1, 'ゲームIDは必須です'),
  modeId: z.string().min(1, 'モードIDは必須です').transform(val => val.toLowerCase()),
  maxMembers: z.number().min(2).max(20),
  rankRange: z.array(z.number()).length(2, 'ランク範囲は2つの値が必要です'),
  acceptedDevices: z.array(z.string()).min(1, '対応デバイスを最低1つ選択してください'),
  vcTool: z.string().min(1, 'VCツールは必須です'),
  styleTags: z.array(z.string()).optional(),
  ageGroup: z.string().optional(),
  roles: z.array(z.string()).optional(),
  startTime: z.string().min(1, '開始時刻は必須です')
});

async function handlePOST(request: NextRequest) {
  let userId: string | undefined;
  try {
    // 認証済みユーザーを取得
    const user = await getUserFromRequest(request);
    
    if (!user) {
      logger.security('Unauthorized SoloSq matching start attempt', {
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    userId = user.id;

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody(request, 'SoloSq matching start');
    if (parseError) {
      return parseError;
    }

    // バリデーション
    const { data: validatedData, error: validationError } = validateWithSafeParse(
      startMatchingSchema,
      body,
      request,
      'SoloSq matching start'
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
      rankRange,
      acceptedDevices,
      vcTool,
      styleTags,
      ageGroup,
      roles,
      startTime
    } = validatedData;

    // ユーザーが既にパーティに参加中かチェック
    const activePartyMember = await prisma.partyMember.findFirst({
      where: {
        userId: user.id,
        leftAt: null,
        party: {
          partyStatus: 'open'
        }
      }
    });

    if (activePartyMember) {
      return NextResponse.json(
        { error: '既にパーティに参加中です。先にパーティから退出してください。' },
        { status: 400 }
      );
    }

    // 既にマッチング待機中かチェック
    const existingQueue = await prisma.soloSqMatchQueue.findFirst({
      where: {
        userId: user.id,
        status: 'waiting'
      }
    });

    if (existingQueue) {
      return NextResponse.json(
        { error: '既にマッチング待機中です。先にキャンセルしてください。' },
        { status: 400 }
      );
    }

    // 開始時刻をDateTimeに変換
    let startTimeDate: Date;
    if (startTime === 'now') {
      startTimeDate = new Date();
    } else if (startTime.includes(':') && startTime.length === 5) {
      const [hStr, mStr] = startTime.split(':');
      const hours = Number(hStr ?? 0);
      const minutes = Number(mStr ?? 0);
      startTimeDate = new Date();
      startTimeDate.setHours(hours, minutes, 0, 0);
      
      // 過去の時間の場合は翌日に設定
      if (startTimeDate <= new Date()) {
        startTimeDate.setDate(startTimeDate.getDate() + 1);
      }
    } else {
      startTimeDate = new Date(startTime);
    }

    // ランク範囲をrankIdの配列に変換（ランクモードのみ）
    const rankRangeIds: string[] = [];
    if (modeId === 'rank') {
      const gameRanks = ranks
        .filter(rank => rank.gameId === gameId)
        .sort((a, b) => a.order - b.order);

      if (gameRanks.length > 0 && rankRange.length === 2) {
        const [minIndex, maxIndex] = rankRange;
        if (
          typeof minIndex === 'number' &&
          typeof maxIndex === 'number'
        ) {
          for (let i = minIndex; i <= maxIndex && i < gameRanks.length; i++) {
            const rank = gameRanks[i];
            if (rank) {
              rankRangeIds.push(rank.rankId);
            }
          }
        }
      }
    }

    // 30分後の期限を設定
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30);

    // SoloSqMatchQueueに登録
    const queueEntry = await prisma.soloSqMatchQueue.create({
      data: {
        userId: user.id,
        gameId,
        modeId,
        maxMembers,
        rankRange: rankRangeIds,
        acceptedDevices, // 複数選択を配列として保存
        vcTool,
        styleTags: styleTags || ['any'], // プレイスタイル（デフォルトは「おまかせ」）
        ageGroup: ageGroup || 'any', // 年齢スタンス（デフォルトは「誰でも歓迎」）
        roles: roles || [],
        startTime: startTimeDate,
        status: 'waiting',
        expiresAt
      }
    });

    logger.info('SoloSq matching started', {
      userId: user.id,
      queueId: queueEntry.id,
      gameId,
      modeId
    });

    // マッチング処理を即座に実行（Vercel Cronがなくても動作するように）
    // バックグラウンドで実行するため、エラーは無視
    processMatching().catch((error) => {
      const err = error instanceof Error ? error : new Error(String(error));
      logger.error('SoloSq matching process error', err, {
        queueId: queueEntry.id
      });
    });

    return NextResponse.json({
      success: true,
      queueId: queueEntry.id,
      message: 'マッチングを開始しました'
    });

  } catch (error) {
    return handleApiError(error, request, userId, {
      action: 'SoloSq matching start'
    });
  }
}

export const POST = withAutoRestrictions(handlePOST);

