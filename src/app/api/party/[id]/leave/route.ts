import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { SecurityRequestLogger } from '@/lib/security/requestLogger';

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
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      include: {
        members: {
          where: { 
            userId: user.id,
            leftAt: null // まだ退出していないメンバーのみ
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
    const memberRecord = party.members[0]; // where句で既にフィルタリング済み
    if (!memberRecord) {
      return NextResponse.json(
        { error: 'このパーティに参加していません' },
        { status: 400 }
      );
    }

    // ホストが退出する場合は、パーティー全体を解散する
    if (party.hostId === user.id) {
      // パーティーを削除（CASCADEでメンバーも自動削除される）
      await prisma.party.delete({
        where: { id: partyId }
      });

      // セキュリティログ
      SecurityRequestLogger.logDataAccess('DELETE', 'parties', user.id, 1);
      
      // ユーザーアクションログ
      logger.userAction('party_disbanded', user.id, 'party', {
        partyId: partyId,
        gameTitle: party.gameTitle,
        hostId: party.hostId
      });

      return NextResponse.json({
        success: true,
        message: 'パーティーを解散しました'
      });
    }

    // パーティから退出
    await prisma.partyMember.update({
      where: { id: memberRecord.id },
      data: {
        leftAt: new Date()
      }
    });

    // ユーザーのゲームプロフィールを更新（参加パーティ数をデクリメント）
    const userGameProfile = await prisma.userGameProfile.findUnique({
      where: { userId: user.id }
    });

    if (userGameProfile) {
      const updatedJoinedPartyIds = userGameProfile.joinedPartyIds.filter(id => id !== partyId);
      
      await prisma.userGameProfile.update({
        where: { userId: user.id },
        data: {
          joinedPartyCount: {
            decrement: 1
          },
          joinedPartyIds: updatedJoinedPartyIds,
          updatedAt: new Date().toISOString()
        }
      });
    }

    // セキュリティログ
    SecurityRequestLogger.logDataAccess('UPDATE', 'party_members', user.id, 1);
    
    // ユーザーアクションログ
    logger.userAction('party_left', user.id, 'party', {
      partyId: partyId,
      gameTitle: party.gameTitle,
      hostId: party.hostId
    });

    return NextResponse.json({
      success: true,
      message: 'パーティから退出しました'
    });

  } catch (error) {
    console.error('Party leave error:', error);

    const errorResponse = {
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
