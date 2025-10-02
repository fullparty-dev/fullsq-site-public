import { NextRequest, NextResponse } from 'next/server';

import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { supabase } from '@/lib/supabase';


export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: partyId } = await params;
    
    // 認証チェック
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      logger.security('Invalid token for party leave', {
        error: authError?.message,
        userAgent: request.headers.get('user-agent')
      });
      return NextResponse.json(
        { error: 'Invalid token', details: authError?.message },
        { status: 401 }
      );
    }

    // パーティの存在確認
    const party = await prisma.party.findFirst({
      where: { 
        id: partyId
      },
      include: {
        members: {
          select: {
            id: true,
            userId: true,
            joinedAt: true,
            leftAt: true
          }
        }
      }
    });

    if (!party) {
      return NextResponse.json(
        { error: 'パーティが見つかりません' },
        { status: 404 }
      );
    }

    // パーティメンバーとして参加しているかチェック
    const memberRecord = party.members.find(member => 
      member.userId === user.id && (member.leftAt === null || member.leftAt === undefined)
    );
    if (!memberRecord) {
      return NextResponse.json(
        { error: 'このパーティに参加していません' },
        { status: 400 }
      );
    }

    // アクティブメンバー数を計算
    const activeMembers = party.members?.filter(member => 
      member.leftAt === null || member.leftAt === undefined
    ) || [];
    const activeMemberCount = activeMembers.length;

    // 一度成立したパーティの場合は評価画面を表示
    if (party.hasBeenEstablished) {
      // 評価画面用に必要なメンバー情報のみ取得（パーティの全メンバー）
      const membersForEvaluation = await prisma.partyMember.findMany({
        where: { partyId: partyId },
        include: {
          user: {
            select: {
              id: true,
              displayID: true,
              name: true,
              avatarUrl: true
            }
          }
        }
      });

      // 成立済みパーティの場合は評価完了後に退出通知を送信するため、
      // ここでは通知を送信しない

      return NextResponse.json({
        success: true,
        message: 'パーティ退出の準備ができました',
        action: 'leave',
        requiresEvaluation: true,
        partyMembers: membersForEvaluation
      });
    }

    // 最後のメンバーが退出する場合（未成立パーティを解散）
    if (activeMemberCount === 1) {
      // 最後のメンバーが退出する場合は自分への通知も作成しない

      await prisma.party.update({
        where: { id: partyId },
        data: {
          partyStatus: 'closed',
          recruitmentStatus: null,
          terminationReason: 'disbanded',
          endedAt: new Date()
        }
      });

      logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1, action: 'disbanded' });
      logger.userAction('party_disbanded', user.id, 'party', {
        partyId: partyId,
        gameTitle: party.gameTitle,
        hostId: party.hostId,
        terminationReason: 'disbanded'
      });

      return NextResponse.json({
        success: true,
        message: 'パーティーを解散しました',
        action: 'disband'
      });
    }

    // ホストが退出する場合は、最古参メンバーをホストに昇格
    if (party.hostId === user.id) {
      // ホスト退出時の通知を作成
      const otherMembers = party.members.filter(member => 
        (member.leftAt === null || member.leftAt === undefined)
      );

      if (otherMembers.length > 0) {
        // ユーザー情報を取得
        const userData = await prisma.user.findUnique({
          where: { id: user.id },
          select: { displayID: true, name: true }
        });

        const notificationPromises = otherMembers.map(member => {
          return prisma.notification.create({
            data: {
              userId: member.userId,
              type: 'party_member_left',
              title: 'メンバーが退出しました',
              body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
              linkUrl: `/home`,
              metadata: {
                partyId,
                leftUserId: user.id,
                leftUserDisplayId: userData?.displayID,
                leftUserName: userData?.name
              }
            }
          });
        });

        await Promise.all(notificationPromises);
      }

      // 参加順でソートして最古参メンバーを取得
      const remainingMembers = party.members
        .filter(member => 
          member.userId !== user.id && (member.leftAt === null || member.leftAt === undefined)
        )
        .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());

      const newHost = remainingMembers[0];

      // 新しいホストが存在する場合のみホスト権限移譲を実行
      if (newHost) {
        // トランザクションでホスト権限移譲とメンバー退出を同時に実行
        await prisma.$transaction([
          // ホスト権限を移譲（成立フラグは変更しない）
          prisma.party.update({
            where: { id: partyId },
            data: { 
              hostId: newHost.userId
            }
          }),
          // 現在のホストを退出状態にする
          prisma.partyMember.update({
            where: { id: memberRecord.id },
            data: { leftAt: new Date() }
          })
        ]);

        logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1 });
        logger.database('UPDATE', 'party_members', { userId: user.id, recordCount: 1 });
        
        logger.userAction('host_transferred', user.id, 'party', {
          partyId: partyId,
          gameTitle: party.gameTitle,
          oldHostId: party.hostId,
          newHostId: newHost.userId
        });
      } else {
        // 新しいホストが存在しない場合（最後のメンバー）はパーティを解散
        await prisma.party.update({
          where: { id: partyId },
          data: {
            partyStatus: 'closed',
            recruitmentStatus: null,
            terminationReason: 'disbanded',
            endedAt: new Date()
          }
        });

        logger.database('UPDATE', 'parties', { userId: user.id, recordCount: 1, action: 'disbanded' });
        logger.userAction('party_disbanded', user.id, 'party', {
          partyId: partyId,
          gameTitle: party.gameTitle,
          hostId: party.hostId
        });

        return NextResponse.json({
          success: true,
          message: 'パーティーを解散しました',
          action: 'disband'
        });
      }

      // ホスト権限移譲後にメンバー退出処理を実行
      if (memberRecord) {
        await prisma.partyMember.update({
          where: { id: memberRecord.id },
          data: { leftAt: new Date() }
        });
      }

      return NextResponse.json({
        success: true,
        message: 'パーティーから退出しました',
        action: 'leave'
      });
    }

    // パーティの他のメンバーに通知を送信（自分も含む）
    // 退出処理の前に通知を作成する必要がある
    const otherMembers = party.members.filter(member => 
      (member.leftAt === null || member.leftAt === undefined)
    );

    if (otherMembers.length > 0) {
      // ユーザー情報を取得
      const userData = await prisma.user.findUnique({
        where: { id: user.id },
        select: { displayID: true, name: true }
      });

      const notificationPromises = otherMembers.map(member => {
        return prisma.notification.create({
          data: {
            userId: member.userId,
            type: 'party_member_left',
            title: 'メンバーが退出しました',
            body: `@${userData?.displayID || userData?.name || 'ユーザー'} がパーティから退出しました`,
            linkUrl: `/home`
          }
        });
      });

      await Promise.all(notificationPromises);
    }

    // 通常のメンバー退出
    await prisma.partyMember.update({
      where: { id: memberRecord.id },
      data: {
        leftAt: new Date()
      }
    });

    // 成立判定は参加時のみ行うため、退出時には成立フラグを変更しない

    // ユーザーのゲームプロフィールを更新（参加パーティ数をデクリメント）
    // 非同期で実行してレスポンスを高速化
    prisma.userGameProfile.findUnique({
      where: { userId: user.id }
    }).then(userGameProfile => {
      if (userGameProfile) {
        const updatedJoinedPartyIds = userGameProfile.joinedPartyIds.filter(id => id !== partyId);
        return prisma.userGameProfile.update({
          where: { userId: user.id },
          data: {
            joinedPartyIds: updatedJoinedPartyIds
          }
        });
      }
      return null;
    }).catch(() => {
      // エラーは無視
    });

    logger.database('UPDATE', 'party_members', { userId: user.id, recordCount: 1 });
    logger.userAction('party_left', user.id, 'party', {
      partyId: partyId,
      gameTitle: party.gameTitle,
      hostId: party.hostId
    });

    return NextResponse.json({
      success: true,
      message: 'パーティーから退出しました',
      action: 'leave'
    });

  } catch (_error) {
    // パーティ退出エラー
    logger.error('Failed to leave party', _error as Error);

    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: _error instanceof Error ? _error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
