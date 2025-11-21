import { NextRequest, NextResponse } from 'next/server';

import { withAutoRestrictions } from '@/lib/api-wrapper';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { createServerSupabaseClient } from '@/lib/supabase';

/**
 * ゴールデンタイム（金・土の20:00-24:00）かどうかを判定
 */
function isGoldenTime(date: Date): boolean {
  const dayOfWeek = date.getDay(); // 0=日, 1=月, ..., 5=金, 6=土
  const hours = date.getHours();
  
  // 金曜日（5）または土曜日（6）で、20時以上24時未満
  return (dayOfWeek === 5 || dayOfWeek === 6) && hours >= 20 && hours < 24;
}

async function handlePOST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        account: true,
      },
    });

    if (!dbUser || !dbUser.account) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 既にβテスター特典を持っている場合はそのまま返す
    const specialFlags = dbUser.account.specialFlags || [];
    const hasBetaTesterFlag = specialFlags.includes('beta_tester');
    
    if (hasBetaTesterFlag) {
      return NextResponse.json({
        success: true,
        data: {
          isEligible: true,
          alreadyHasReward: true,
          message: '既にβテスター特典をお持ちです',
        },
      });
    }

    // 条件1: 紹介1人以上かチェック
    const referralCount = await prisma.user.count({
      where: {
        usedInviteCode: dbUser.inviteCode,
        deletedAt: null,
      },
    });

    if (referralCount < 1) {
      return NextResponse.json({
        success: true,
        data: {
          isEligible: false,
          reason: 'referral',
          message: '紹介人数が不足しています（1人以上必要）',
          referralCount,
        },
      });
    }

    // 条件2: ゴールデンタイム初投稿があるかチェック
    // ユーザーが作成したパーティで、startAtがゴールデンタイム（金・土の20:00-24:00）のものを探す
    const goldenTimeParties = await prisma.party.findMany({
      where: {
        creatorId: dbUser.id,
        deletedAt: null,
      },
      select: {
        startAt: true,
      },
      orderBy: {
        createdAt: 'asc', // 最初の投稿を確認するため
      },
    });

    // ゴールデンタイムの投稿があるかチェック
    let hasGoldenTimePost = false;
    let firstGoldenTimePost: Date | null = null;

    for (const party of goldenTimeParties) {
      const startAt = new Date(party.startAt);
      if (isGoldenTime(startAt)) {
        hasGoldenTimePost = true;
        if (!firstGoldenTimePost) {
          firstGoldenTimePost = startAt;
        }
        break; // 最初の1つだけ確認
      }
    }

    if (!hasGoldenTimePost) {
      return NextResponse.json({
        success: true,
        data: {
          isEligible: false,
          reason: 'golden_time',
          message: 'ゴールデンタイム初投稿（金・土の20:00-24:00 startの投稿）が必要です',
          referralCount,
        },
      });
    }

    // 条件を満たしているので、βテスター特典を付与
    await prisma.$transaction(async (tx) => {
      const account = await tx.userAccount.findUnique({
        where: { userId: dbUser.id },
      });

      if (account) {
        const flags = new Set(account.specialFlags || []);
        flags.add('beta_tester');

        await tx.userAccount.update({
          where: { userId: dbUser.id },
          data: {
            specialFlags: Array.from(flags),
          },
        });
      }
    });

    logger.userAction('beta_tester_reward_claimed', user.id, 'user', {
      referralCount,
      firstGoldenTimePost: firstGoldenTimePost?.toISOString(),
    });

    return NextResponse.json({
      success: true,
      data: {
        isEligible: true,
        message: 'βテスター特典を付与しました！',
        referralCount,
      },
    });
  } catch (error) {
    logger.error('Referral check error', error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const POST = withAutoRestrictions(handlePOST);

