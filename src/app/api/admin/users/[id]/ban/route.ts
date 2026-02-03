import { NextRequest, NextResponse } from 'next/server';

import { parseJsonBody } from '@/lib/api-helpers';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { sendEventToUser } from '@/lib/realtime';
import { createServerSupabaseClient } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: targetUserId } = await params;
    
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      action?: string;
      reason?: string;
    }>(request, 'admin ban user');

    if (parseError) {
      return parseError;
    }

    const { action, reason } = body; // action: 'ban' | 'unban'

    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 管理者権限チェック
    const adminUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { account: true }
    });

    if (!adminUser || adminUser.account?.role !== 'admin') {
      logger.security('Unauthorized admin ban attempt', {
        userId: user.id,
        targetUserId,
        action: action ?? 'unknown',
        userAgent: request.headers.get('user-agent')
      });
      
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    // 削除対象ユーザーの存在確認
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        account: true,
        gameProfile: true
      }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // 自分自身のBANを防止
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: 'Cannot ban yourself' },
        { status: 400 }
      );
    }

    // アクションに応じてaccountStatusを設定
    let newStatus: string;
    let logAction: string;
    
    switch (action) {
      case 'ban':
        newStatus = 'banned';
        logAction = 'admin_user_ban';
        break;
      case 'unban':
        newStatus = 'active';
        logAction = 'admin_user_unban';
        break;
      default:
        return NextResponse.json(
          { error: 'Invalid action. Must be ban or unban' },
          { status: 400 }
        );
    }

    // BAN処理の場合、パーティから強制退出
    let activeParties: { id: string; party: { id: string; gameTitle: string; hostId: string } }[] = [];
    if (action === 'ban') {
      // ユーザーが参加中のアクティブなパーティを検索
      activeParties = await prisma.partyMember.findMany({
        where: {
          userId: targetUserId,
          leftAt: null, // まだ退出していない
          party: {
            partyStatus: 'open' // アクティブなパーティのみ
          }
        },
        include: {
          party: true
        }
      });

      // 各パーティから強制退出処理
      for (const member of activeParties) {
        const party = member.party;
        
        if (party.hostId === targetUserId) {
          // ホストの場合はパーティを解散
          await prisma.$transaction([
            // パーティを解散
            prisma.party.update({
              where: { id: party.id },
              data: {
                partyStatus: 'closed',
                recruitmentStatus: null,
                terminationReason: 'cancelled',
                endedAt: new Date()
              }
            }),
            // 全メンバーを退出状態にする
            prisma.partyMember.updateMany({
              where: { partyId: party.id },
              data: { leftAt: new Date() }
            })
          ]);

          // 他のメンバーに通知
          const otherMembers = await prisma.partyMember.findMany({
            where: {
              partyId: party.id,
              userId: { not: targetUserId }
            }
          });

          const notificationPromises = otherMembers.map(member => {
            return prisma.notification.create({
              data: {
                userId: member.userId,
                type: 'party_cancelled',
                title: 'パーティが解散されました',
                body: `@${targetUser.displayID} のアカウント停止により、パーティが解散されました`,
                linkUrl: '/home',
                metadata: {
                  partyId: party.id,
                  reason: 'host_banned'
                }
              }
            });
          });

          await Promise.all(notificationPromises);

        } else {
          // メンバーの場合は退出処理
          await prisma.partyMember.update({
            where: { id: member.id },
            data: { leftAt: new Date() }
          });

          // 他のメンバーに通知
          const otherMembers = await prisma.partyMember.findMany({
            where: {
              partyId: party.id,
              userId: { not: targetUserId },
              leftAt: null
            }
          });

          const notificationPromises = otherMembers.map(member => {
            return prisma.notification.create({
              data: {
                userId: member.userId,
                type: 'party_member_left',
                title: 'メンバーが退出しました',
                body: `@${targetUser.displayID} がアカウント停止によりパーティから退出しました`,
                linkUrl: '/home',
                metadata: {
                  partyId: party.id,
                  leftUserId: targetUserId,
                  leftUserDisplayId: targetUser.displayID,
                  leftUserName: targetUser.name,
                  reason: 'banned'
                }
              }
            });
          });

          await Promise.all(notificationPromises);
        }
      }
    }

    // ユーザーのaccountStatusを更新
    await prisma.userAccount.update({
      where: { userId: targetUserId },
      data: { 
        accountStatus: newStatus,
        updatedAt: new Date()
      }
    });

    // 管理者ログに記録
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: logAction,
        resource: 'user',
        resourceId: targetUserId,
        details: {
          targetUser: {
            displayID: targetUser.displayID,
            name: targetUser.name,
            previousStatus: targetUser.account?.accountStatus || 'unknown',
            newStatus: newStatus,
            partiesAffected: action === 'ban' ? activeParties.length : 0
          }
        },
        reason: reason || 'No reason provided',
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown'
      }
    });

    // セキュリティログ
    logger.security(`Admin ${action} user`, {
      adminId: user.id,
      targetUserId,
      targetDisplayID: targetUser.displayID,
      action,
      newStatus,
      reason,
      partiesAffected: action === 'ban' ? activeParties.length : 0,
      userAgent: request.headers.get('user-agent')
    });

    // BAN/UNBAN時に該当ユーザーにSSE通知を送信
    try {
      sendEventToUser(targetUserId, {
        type: 'ban',
        data: {
          action,
          accountStatus: newStatus,
          reason: reason || null
        }
      });
    } catch (error) {
      // SSE通知の送信に失敗してもBAN処理は成功とする
      logger.error('Failed to send ban SSE notification', error as Error);
    }

    return NextResponse.json({
      success: true,
      message: `User ${action}ed successfully`,
      user: {
        id: targetUser.id,
        displayID: targetUser.displayID,
        name: targetUser.name,
        accountStatus: newStatus
      },
      partiesAffected: action === 'ban' ? activeParties.length : 0
    });

  } catch (_error) {
    const body: { error: string; details?: string } = { error: 'Internal server error' };
    if (process.env.NODE_ENV === 'development') {
      body.details = _error instanceof Error ? _error.message : 'Unknown error';
    }
    return NextResponse.json(body, { status: 500 });
  }
}
