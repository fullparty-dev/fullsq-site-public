'use client'

import { 
  LogOut,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react'
import { useState, useEffect, useCallback, useMemo } from 'react'

import { SmartAvatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { useToast } from '@/components/ui/toast'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken } from '@/lib/auth'
// colors.tsは削除され、globals.cssで一元管理
import type { PartyEvaluationModalProps } from '@/types/schema'

export default function PartyEvaluationModal({ 
  onClose, 
  partyId: _partyId,
  party,
  onEvaluationComplete
}: PartyEvaluationModalProps) {
  const { user } = useAuth()
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({})
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [isLoadingPastEvaluations, setIsLoadingPastEvaluations] = useState(false)
  const toast = useToast()



  // 評価対象のメンバーを取得（自分と遭遇した全員）
  const evaluationTargets = useMemo(() => {
    if (!party || !party.members || !user) {
      return [];
    }
    
    // 自分のメンバー情報を取得
    const myMember = party.members.find(m => m.userId === user.id);
    
    if (!myMember) {
      return [];
    }
    
    const myJoinedAt = new Date(myMember.joinedAt).getTime();
    const myLeftAt = myMember.leftAt ? new Date(myMember.leftAt).getTime() : Date.now();
    
    return party.members.filter(member => {
      // 自分を除外
      if (member.userId === user.id) return false;
      
      // 相手の在籍期間
      const theirJoinedAt = new Date(member.joinedAt).getTime();
      const theirLeftAt = member.leftAt ? new Date(member.leftAt).getTime() : Date.now();
      
      // 期間が重複しているかチェック
      // [myJoinedAt, myLeftAt] と [theirJoinedAt, theirLeftAt] の重複
      const hasOverlap = myJoinedAt < theirLeftAt && theirJoinedAt < myLeftAt;
      
      return hasOverlap;
    });
  }, [party, user])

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
      const targetUserIds = evaluationTargets.map(member => member.userId)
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
          toast.success('評価を完了しました');
        }
      }
      
      // 評価完了後にUI更新とモーダルを閉じる
      if (onEvaluationComplete) {
        await onEvaluationComplete();
      } else {
        onClose();
      }
      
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
            <div className="text-center py-4">
              <LoadingSpinner text="過去の評価を読み込み中..." size="sm" />
            </div>
          ) : evaluationTargets.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              <p className="mb-2">評価対象のメンバーがいません</p>
              <p className="text-xs">一人でパーティを作成した場合や、他のメンバーが参加する前に退出した場合は評価対象がいません</p>
            </div>
          ) : (
            evaluationTargets.map(member => {
              const currentEvaluation = evaluations[member.userId];
              
              return (
                <Card key={member.userId} className="p-4">
                  <div className="flex items-center gap-3">
                    <SmartAvatar
                      src={member.user?.avatarUrl || null}
                      alt={member.user?.name || 'User'}
                      size={40}
                    />
                    <div className="flex-1">
                      <div className="font-semibold">{member.user?.name || 'Unknown'}</div>
                      <div className="text-sm text-muted-foreground">@{member.user?.displayID || 'unknown'}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant={currentEvaluation === 'up' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          setEvaluations(prev => ({
                            ...prev,
                            [member.userId]: currentEvaluation === 'up' ? null : 'up'
                          }))
                        }}
                        className="h-9 w-9 p-0"
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={currentEvaluation === 'down' ? 'destructive' : 'outline'}
                        size="sm"
                        onClick={() => {
                          setEvaluations(prev => ({
                            ...prev,
                            [member.userId]: currentEvaluation === 'down' ? null : 'down'
                          }))
                        }}
                        className="h-9 w-9 p-0"
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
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
