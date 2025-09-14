'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { 
  LogOut
} from 'lucide-react'
import UserCard from '@/components/ui/user-card'
import { useToast } from '@/components/ui/toast'
import { getAuthToken } from '@/lib/auth'
// colors.tsは削除され、globals.cssで一元管理
import { getEncounteredMembers } from '@/lib/partyUtils'
import type { PartyMember, PartyEvaluationModalProps } from '@/types/schema'

export default function PartyEvaluationModal({ 
  isOpen, 
  onClose, 
  party, 
  currentUserId, 
  onComplete 
}: PartyEvaluationModalProps) {
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({})
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [isLoadingPastEvaluations, setIsLoadingPastEvaluations] = useState(false)
  const toast = useToast()



  // 評価対象のメンバーを取得
  const evaluationTargets = useMemo(() => {
    return getEncounteredMembers(party, currentUserId);
  }, [party, currentUserId])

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
    } catch (error) {
      console.warn('過去の評価読み込みエラー:', error)
    } finally {
      setIsLoadingPastEvaluations(false)
    }
  }, [])

  // モーダルが開いた時に過去の評価を読み込む
  useEffect(() => {
    if (isOpen && evaluationTargets.length > 0) {
      const targetUserIds = evaluationTargets.map((member: PartyMember) => member.userId)
      loadPastEvaluations(targetUserIds)
    }
  }, [isOpen, evaluationTargets, loadPastEvaluations])

  const handleEvaluation = (memberId: string, rating: 'up' | 'down' | null) => {
    setEvaluations(prev => ({
      ...prev,
      [memberId]: prev[memberId] === rating ? null : rating
    }))
  }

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
          partyId: party.id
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
              partyId: party.id,
              skipEvaluation: true
            })
          })

          if (!response.ok) {
            console.warn('評価完了時のパーティ更新に失敗しました')
          } else {
            const data = await response.json();
            if (data.action === 'disband') {
              toast.success('評価を完了し、パーティを解散しました');
            } else {
              toast.success('評価を完了し、パーティから退出しました');
            }
          }
        } catch (error) {
          console.warn('評価完了時のエラー:', error)
          toast.success('評価を完了しました');
        }
      }
      
      onComplete()
      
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
    <Dialog open={isOpen} onOpenChange={onClose}>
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
              const currentRating = evaluations[member.userId] || null
              
              return (
                <UserCard
                  key={member.userId}
                  member={member}
                  party={party}
                  currentUserId={currentUserId}
                  showHost={true}
                  showEvaluation={true}
                  onEvaluation={handleEvaluation}
                  currentRating={currentRating}
                  isEvaluating={isEvaluating}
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
            disabled={isEvaluating || evaluationTargets.length === 0}
            className="w-full"
                          style={{ 
                        backgroundColor: 'hsl(var(--theme-secondary))',
        borderColor: 'hsl(var(--theme-secondary))',
        color: 'hsl(var(--theme-secondary-foreground))'
              }}
          >
            {isEvaluating ? '処理中...' : '退出する（評価は任意）'}
          </Button>
        </DialogFooter>


      </DialogContent>
    </Dialog>
  )
}
