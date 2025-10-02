'use client'

import { 
  LogOut
} from 'lucide-react'
import { useState, useEffect, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import UserCard from '@/components/ui/user-card'
import { getAuthToken } from '@/lib/auth'
// colors.tsは削除され、globals.cssで一元管理
import type { PartyMember } from '@prisma/client'
import type { PartyEvaluationModalProps } from '@/types/schema'

export default function PartyEvaluationModal({ 
  onClose, 
  partyId: _partyId
}: PartyEvaluationModalProps) {
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({})
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [isLoadingPastEvaluations, setIsLoadingPastEvaluations] = useState(false)
  const toast = useToast()



  // 評価対象のメンバーを取得
  const evaluationTargets = useMemo(() => {
    // partyMembersが削除されたため、空配列を返す
    
    // partyMembersが削除されたため、空配列を返す
    return [];
  }, [])

  // 過去の評価を読み込む
  const loadPastEvaluations = useCallback(async (targetUserIds: string[]) => {
    if (targetUserIds.length === 0) return
    
    setIsLoadingPastEvaluations(true)
    
    try {
      const response = await fetch('/api/user/past-evaluations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify({
          targetUserIds
        })
      })

      if (response.ok) {
        const data = await response.json()
        const pastEvaluations: Record<string, 'up' | 'down' | null> = {}
        
        // 過去の評価を設定
        data.evaluations.forEach((evaluation: { targetUserId: string; rating: 'up' | 'down' | null }) => {
          if (evaluation.rating) {
            pastEvaluations[evaluation.targetUserId] = evaluation.rating
          }
        })
        
        setEvaluations(pastEvaluations)
      }
    } catch {
      // エラーは無視
    } finally {
      setIsLoadingPastEvaluations(false)
    }
  }, [])

  // モーダルが開いた時に過去の評価を読み込む
  useEffect(() => {
    if (evaluationTargets.length > 0) {
      const targetUserIds = evaluationTargets.map((member: PartyMember) => member.userId)
      loadPastEvaluations(targetUserIds)
    }
  }, [evaluationTargets, loadPastEvaluations])


  const handleFinishEvaluation = async () => {
    if (isEvaluating) return
    
    setIsEvaluating(true)
    
    try {
      // 評価データを準備
      const evaluationData = Object.entries(evaluations)
        .filter(([, rating]) => rating !== null)
        .map(([memberId, rating]) => ({
          targetUserId: memberId,
          rating: rating as 'up' | 'down',
          partyId: _partyId
        }))

      // 評価がある場合のみAPIに送信
      if (evaluationData.length > 0) {
        const promises = evaluationData.map(async (data) => {
          const response = await fetch('/api/party/evaluate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${await getAuthToken()}`,
            },
            body: JSON.stringify(data)
          })

          if (!response.ok) {
            const errorData = await response.json()
            throw new Error(errorData.error || '評価の送信に失敗しました')
          }

          return response.json()
        })

        await Promise.all(promises)
        
        // 評価完了APIで退出処理も行われるため、成功メッセージはAPIレスポンスから取得
        const lastResponse = await promises[promises.length - 1];
        if (lastResponse.action === 'disband') {
          toast.success('評価を完了し、パーティを解散しました');
        } else {
          toast.success('評価を完了し、パーティから退出しました');
        }
      } else {
        // 評価なしの場合でもパーティを評価済みにマーク
        try {
          const response = await fetch('/api/party/evaluate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${await getAuthToken()}`,
            },
            body: JSON.stringify({
              partyId: _partyId,
              skipEvaluation: true
            })
          })

          if (!response.ok) {
            // エラーは無視
          } else {
            const data = await response.json();
            if (data.action === 'disband') {
              toast.success('評価を完了し、パーティを解散しました');
            } else {
              toast.success('評価を完了し、パーティから退出しました');
            }
          }
        } catch (_error) {
          // 評価APIが失敗した場合でも退出処理を実行
          // エラーログは既にUIで通知するためconsoleは不要
          toast.success('評価を完了しました');
        }
      }
      
      // onCompleteが削除されたため無効化
      
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '評価の送信に失敗しました')
    } finally {
      setIsEvaluating(false)
    }
  }



  const getTitle = () => {
    return '一緒にプレイしたメンバーの評価'
  }

  const getDescription = () => {
    return '評価は任意です。評価しなくても退出できます。この評価は相手に通知されず、次回以降のマッチング最適化に使用されます'
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <LogOut className="h-5 w-5" />
            <span>{getTitle()}</span>
          </DialogTitle>
          <DialogDescription>
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {isLoadingPastEvaluations ? (
            <div className="text-center py-4 text-muted-foreground">
              <p>過去の評価を読み込み中...</p>
            </div>
          ) : evaluationTargets.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              <p className="mb-2">評価対象のメンバーがいません</p>
              <p className="text-xs">一人でパーティを作成した場合や、他のメンバーが参加する前に退出した場合は評価対象がいません</p>
            </div>
          ) : (
            evaluationTargets.map((member: PartyMember) => {
              
              return (
                <UserCard
                  key={member.userId}
                  member={{
                    ...member,
                    user: {
                      id: member.userId,
                      name: 'Unknown',
                      displayID: 'unknown'
                    }
                  }}
                />
              )
            })
          )}
        </div>

        {/* 評価進捗状況 */}
        {evaluationTargets.length > 0 && (
          <div className="text-center py-2">
            <p className="text-sm text-muted-foreground">
              {Object.values(evaluations).filter(rating => rating !== null).length}人を評価済み
            </p>
          </div>
        )}

        <DialogFooter>
          <Button
            onClick={handleFinishEvaluation}
            disabled={isEvaluating}
            className="w-full"
                          style={{ 
                        backgroundColor: 'hsl(var(--theme-secondary))',
        borderColor: 'hsl(var(--theme-secondary))',
        color: 'hsl(var(--theme-secondary-foreground))'
              }}
          >
            {isEvaluating ? '処理中...' : evaluationTargets.length === 0 ? '退出する（評価対象なし）' : '退出する（評価は任意）'}
          </Button>
        </DialogFooter>


      </DialogContent>
    </Dialog>
  )
}
