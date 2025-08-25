import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createServerSupabaseClient } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    // 認証ヘッダーからトークンを取得
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.substring(7);

    // Supabaseで認証
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return NextResponse.json({ error: '無効なトークンです' }, { status: 401 })
    }

    const currentUserId = user.id
    const body = await request.json()
    const { targetUserId, rating, partyId, skipEvaluation } = body

    // バリデーション
    if (!partyId) {
      return NextResponse.json({ error: 'パーティIDが必要です' }, { status: 400 })
    }

    // 評価スキップの場合
    if (skipEvaluation) {
      // パーティを評価済みにマーク
      await prisma.party.update({
        where: { id: partyId },
        data: {
          isRated: true,
          updatedAt: new Date().toISOString()
        }
      })

      return NextResponse.json({ 
        success: true, 
        message: '評価をスキップしました'
      })
    }

    // 通常の評価の場合
    if (!targetUserId || !rating) {
      return NextResponse.json({ error: '評価対象と評価値が必要です' }, { status: 400 })
    }

    if (!['up', 'down'].includes(rating)) {
      return NextResponse.json({ error: '無効な評価値です' }, { status: 400 })
    }

    // パーティの存在確認
    const party = await prisma.party.findUnique({
      where: { id: partyId },
      include: {
        members: true
      }
    })

    if (!party) {
      return NextResponse.json({ error: 'パーティが見つかりません' }, { status: 404 })
    }

    // 自分の参加情報を取得
    const currentUserMember = party.members.find(member => member.userId === currentUserId)
    if (!currentUserMember) {
      return NextResponse.json({ error: 'このパーティに参加していません' }, { status: 400 })
    }

    // 対象ユーザーの参加情報を取得
    const targetUserMember = party.members.find(member => member.userId === targetUserId)
    if (!targetUserMember) {
      return NextResponse.json({ error: '無効な評価対象です' }, { status: 400 })
    }

    // 評価対象者の判定（退出時点でパーティにいる人かチェック）
    // 現在のシステムでは退出時に評価するので、その時点でパーティにいる全員を評価可能
    const isTargetInParty = targetUserMember && targetUserMember.userId !== currentUserId
    
    if (!isTargetInParty) {
      return NextResponse.json({ error: '無効な評価対象です' }, { status: 400 })
    }

    // 自分を評価対象にすることはできない
    if (currentUserId === targetUserId) {
      return NextResponse.json({ error: '自分を評価することはできません' }, { status: 400 })
    }

    // 既存の関係を確認
    let userRelation = await prisma.userRelation.findFirst({
      where: {
        userId: currentUserId,
        targetUserId: targetUserId
      }
    })

    // 関係が存在しない場合は作成
    if (!userRelation) {
      userRelation = await prisma.userRelation.create({
        data: {
          userId: currentUserId,
          targetUserId: targetUserId,
          type: 'evaluated',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      })
    }

    // 評価を更新
    await prisma.userRelation.update({
      where: { id: userRelation.id },
      data: {
        partyReview: {
          rating,
          updatedAt: new Date().toISOString()
        },
        updatedAt: new Date().toISOString()
      }
    })

    // 既存の評価を取得してスコアの差分を計算
    const existingReview = userRelation.partyReview as { rating?: 'up' | 'down' } | null
    let scoreChange = 0
    
    if (existingReview && existingReview.rating) {
      // 既存の評価を差し引く
      scoreChange -= existingReview.rating === 'up' ? 1 : -1
    }
    
    // 新しい評価を加算
    scoreChange += rating === 'up' ? 1 : -1

    // 対象ユーザーの評価スコアを更新
    const targetUser = await prisma.userGameProfile.findUnique({
      where: { userId: targetUserId }
    })

    if (targetUser) {
      const newScore = Math.max(0, (targetUser.reputationScore || 0) + scoreChange)

      await prisma.userGameProfile.update({
        where: { userId: targetUserId },
        data: {
          reputationScore: newScore,
          updatedAt: new Date().toISOString()
        }
      })
    }

    // パーティを評価済みにマーク
    await prisma.party.update({
      where: { id: partyId },
      data: {
        isRated: true,
        updatedAt: new Date().toISOString()
      }
    })

    return NextResponse.json({ 
      success: true, 
      message: '評価を保存しました',
      newScore: targetUser ? Math.max(0, (targetUser.reputationScore || 0) + scoreChange) : 0
    })

  } catch (error) {
    console.error('評価保存エラー:', error)
    return NextResponse.json({ error: '評価の保存に失敗しました' }, { status: 500 })
  }
}
