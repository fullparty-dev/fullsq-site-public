import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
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

async function handleGET(request: NextRequest) {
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

    const referralCount = await prisma.user.count({
      where: {
        usedInviteCode: dbUser.inviteCode,
        deletedAt: null,
      },
    });

    const specialFlags = dbUser.account.specialFlags || [];
    const hasBetaTesterFlag = specialFlags.includes('beta_tester');

    // ゴールデンタイム初投稿の有無をチェック
    const goldenTimeParties = await prisma.party.findMany({
      where: {
        creatorId: dbUser.id,
        deletedAt: null,
      },
      select: {
        startAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    let hasGoldenTimePost = false;
    for (const party of goldenTimeParties) {
      const startAt = new Date(party.startAt);
      if (isGoldenTime(startAt)) {
        hasGoldenTimePost = true;
        break;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        inviteCode: dbUser.inviteCode,
        usedInviteCode: dbUser.usedInviteCode,
        referralCount,
        isBetaTester: hasBetaTesterFlag,
        hasLifetimeFree: hasBetaTesterFlag,
        hasGoldenTimePost,
      },
    });
  } catch (error) {
    logger.error('Referral GET error', error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.security('Unauthorized referral update attempt', {
        userAgent: request.headers.get('user-agent'),
      });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    const supabase = createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      logger.security('Invalid token used for referral update', {
        userAgent: request.headers.get('user-agent'),
      });
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      inviteCode?: string;
    }>(request, 'referral update');

    if (parseError) {
      return parseError;
    }

    const rawCode = (body?.inviteCode as string | undefined) ?? '';
    const inviteCode = rawCode.trim();

    if (!inviteCode) {
      return NextResponse.json({ error: '招待コードを入力してください' }, { status: 400 });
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

    if (dbUser.usedInviteCode) {
      return NextResponse.json(
        { error: 'すでに招待コードを使用済みです' },
        { status: 400 }
      );
    }

    if (inviteCode === dbUser.inviteCode) {
      return NextResponse.json(
        { error: '自分の招待コードは使用できません' },
        { status: 400 }
      );
    }

    const inviter = await prisma.user.findUnique({
      where: { inviteCode },
      include: {
        account: true,
      },
    });

    if (!inviter || !inviter.account) {
      return NextResponse.json(
        { error: '有効な招待コードが見つかりませんでした' },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      // 自分に usedInviteCode を設定（紹介された側にはフラグは付けない）
      await tx.user.update({
        where: { id: dbUser.id },
        data: {
          usedInviteCode: inviteCode,
        },
      });

      // 紹介者側の紹介人数をカウント（βテスター = 永年無料セット、2人達成時のみ付与）
      const referralCount = await tx.user.count({
        where: {
          usedInviteCode: inviter.inviteCode,
          deletedAt: null,
        },
      });

      const inviterAccount = await tx.userAccount.findUnique({
        where: { userId: inviter.id },
      });

      if (inviterAccount && referralCount >= 2) {
        const inviterFlags = new Set(inviterAccount.specialFlags || []);

        // 紹介者にのみβテスターフラグを付与（2人達成時）
        inviterFlags.add('beta_tester');

        await tx.userAccount.update({
          where: { userId: inviter.id },
          data: {
            specialFlags: Array.from(inviterFlags),
          },
        });
      }
    });

    logger.userAction('referral_code_used', user.id, 'user', {
      inviteCode,
    });

    return NextResponse.json({
      success: true,
      message: '招待コードを登録しました',
    });
  } catch (error) {
    logger.error('Referral POST error', error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export const GET = withAutoRestrictions(handleGET);
export const POST = withAutoRestrictions(handlePOST);


