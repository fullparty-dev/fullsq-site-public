import { NextRequest, NextResponse } from 'next/server'

import { parseJsonBody } from '@/lib/api-helpers'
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
    
    // リクエストボディのパース
    const { body, error: parseError } = await parseJsonBody<{
      targetUserIds?: string[];
    }>(request, 'past evaluations');

    if (parseError) {
      return parseError;
    }

    const { targetUserIds } = body

    // バリデーション
    if (!targetUserIds || !Array.isArray(targetUserIds)) {
      return NextResponse.json({ error: '評価対象のユーザーIDリストが必要です' }, { status: 400 })
    }

    // 過去の評価を取得
    const pastEvaluations = await prisma.userRelation.findMany({
      where: {
        userId: currentUserId,
        targetUserId: {
          in: targetUserIds
        }
      },
      select: {
        targetUserId: true,
        partyReview: true
      }
    })

    // partyReviewがnullでないもののみをフィルタリング
    const validEvaluations = pastEvaluations.filter(relation => 
      relation.partyReview !== null
    )

    // レスポンス形式に変換
    const evaluations = validEvaluations.map(relation => ({
      targetUserId: relation.targetUserId,
      rating: (relation.partyReview as { rating?: 'up' | 'down' } | null)?.rating || null
    }))

    return NextResponse.json({ 
      success: true, 
      evaluations
    })

  } catch (_error) {
    return NextResponse.json({ error: '過去の評価の取得に失敗しました' }, { status: 500 })
  }
}
