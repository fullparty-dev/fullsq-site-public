'use client';

import { 
  History, 
  Users, 
  Loader2,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import { SmartAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import type { MatchHistoryItem, MatchHistoryResponse } from '@/types/schema';

export default function HistoryTab() {
  const { user, isAuthenticated } = useAuth();
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({});
  const [isEvaluating, setIsEvaluating] = useState(false);
  
  // 既に読み込んだユーザーIDを追跡（無駄な再読み込みを防ぐ）
  const loadedUserIdsRef = useRef<Set<string>>(new Set());

  // パーティごとにグループ化したリストに変換
  const groupedMatches = useMemo(() => {
    return matchHistory.map(match => {
      if (!match.party?.members) return null;
      
      // 自分以外のメンバーを遭遇順（参加順）でソート
      const otherMembers = match.party.members
        .filter(member => member.userId !== user?.id)
        .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
      
      return {
        matchId: match.id,
        gameTitle: match.gameTitle,
        startAt: match.startAt,
        endedAt: match.endedAt,
        members: otherMembers
      };
    }).filter(Boolean);
  }, [matchHistory, user?.id]);

  const toast = useToast();

  // マッチ履歴を取得
  const fetchMatchHistory = useCallback(async (page: number = 1, append: boolean = false) => {
    if (!isAuthenticated || !user) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/user/match-history?page=${page}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${await getAuthToken()}`
        }
      });

      if (response.ok) {
        const data: MatchHistoryResponse = await response.json();
        
        if (append) {
          setMatchHistory(prev => [...prev, ...data.matchHistory]);
        } else {
          setMatchHistory(data.matchHistory);
        }
        
        setHasMore(page < data.pagination.totalPages);
        setCurrentPage(page);
      }
    } catch (_error) {
      // エラーログは既にUIで通知するためconsoleは不要
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  // 過去の評価を読み込む
  const loadPastEvaluations = useCallback(async (targetUserIds: string[]) => {
    if (targetUserIds.length === 0) return;
    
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
      });

      if (response.ok) {
        const data = await response.json();
        const pastEvaluations: Record<string, 'up' | 'down' | null> = {};
        
        // 過去の評価を設定
        data.evaluations.forEach((evaluation: { targetUserId: string; rating: 'up' | 'down' | null }) => {
          if (evaluation.rating) {
            pastEvaluations[evaluation.targetUserId] = evaluation.rating;
          }
        });
        
        setEvaluations(pastEvaluations);
      }
    } catch {
      // エラーは無視
    }
  }, []);

  // 初期読み込み
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchMatchHistory(1, false);
    }
  }, [isAuthenticated, user, fetchMatchHistory]);

  // 過去の評価を読み込む（新しいユーザーIDがある場合のみ）
  useEffect(() => {
    const allUserIds: string[] = [];
    groupedMatches.forEach(match => {
      if (match) {
        match.members.forEach(member => {
          if (!allUserIds.includes(member.userId)) {
            allUserIds.push(member.userId);
          }
        });
      }
    });
    
    // まだ読み込んでいないユーザーIDのみを抽出
    const newUserIds = allUserIds.filter(userId => !loadedUserIdsRef.current.has(userId));
    
    if (newUserIds.length > 0) {
      // 新しいユーザーIDを追跡に追加
      newUserIds.forEach(userId => loadedUserIdsRef.current.add(userId));
      loadPastEvaluations(newUserIds);
    }
  }, [groupedMatches, loadPastEvaluations]);

  // さらに読み込む
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchMatchHistory(currentPage + 1, true);
    }
  };



  // 評価処理
  const handleEvaluation = async (memberId: string, rating: 'up' | 'down' | null) => {
    if (isEvaluating) return;
    
    setIsEvaluating(true);
    
    try {
      // マッチ履歴からの評価はskipEvaluation: trueで送信
      const evaluationData = {
        targetUserId: memberId,
        rating: rating as 'up' | 'down',
        skipEvaluation: true // マッチ履歴からの評価なのでパーティ退出処理をスキップ
      };

      const response = await fetch('/api/party/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await getAuthToken()}`,
        },
        body: JSON.stringify(evaluationData)
      });

      if (response.ok) {
        // ローカル状態を更新
        setEvaluations(prev => ({
          ...prev,
          [memberId]: prev[memberId] === rating ? null : rating
        }));
        toast.success('評価を送信しました');
      } else {
        const errorData = await response.json();
        toast.error('評価の送信に失敗しました', errorData.error || 'エラーが発生しました');
      }
    } catch (_error) {
      // エラーログは既にUIで通知するためconsoleは不要
      toast.error('評価の送信に失敗しました', 'ネットワークエラーが発生しました');
    } finally {
      setIsEvaluating(false);
    }
  };




  const fallback = (
    <div className="flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center">
          <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">マッチ履歴</h3>
          <p className="text-muted-foreground mb-4">
            マッチ履歴を利用するにはアカウントが必要です。パーティ参加履歴を確認するには、アカウントを作成してログインしてください。
          </p>
          <Button asChild>
            <a href="/auth/login">ログイン</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <ProtectedAuthGuard fallback={fallback}>
      <div className="p-4 space-y-4">
        {/* 評価についての説明 */}
        <p className="text-xs text-center text-muted-foreground pb-2">
          ※この評価は相手に通知されず、マッチングの最適化に使用されます
        </p>

      {/* パーティごとにグループ化したリスト */}
      {groupedMatches.length === 0 && !loading ? (
        <Card className="w-full">
          <CardContent className="p-6 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">マッチ履歴がありません</h3>
            <p className="text-muted-foreground">
              パーティに参加すると、ここにマッチ履歴が表示されます。
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {groupedMatches.map((match) => {
            if (!match) return null;
            
            return (
              <div key={match.matchId} className="space-y-2">
                {/* パーティヘッダー */}
                <div className="flex items-center justify-between px-2 py-1 border-b border-border">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold text-sm">{match.gameTitle}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(match.startAt).toLocaleString('ja-JP', { 
                        month: 'short', 
                        day: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-xs pointer-events-none">
                    {match.members.length}人
                  </Badge>
                </div>
                
                {/* メンバーリスト */}
                {match.members.map((member) => {
                  const currentRating = evaluations[member.userId] || null;
                  
                  return (
                    <Card key={member.userId}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <SmartAvatar 
                              src={member.user.avatarUrl || null} 
                              alt={member.user.name}
                              className="h-10 w-10 cursor-pointer"
                              size={40}
                              onClick={() => window.location.href = `/profile/${member.user.displayID}`}
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span 
                                  className="font-medium cursor-pointer text-sm"
                                  onClick={() => window.location.href = `/profile/${member.user.displayID}`}
                                >
                                  {member.user.name}
                                </span>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                @{member.user.displayID}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex space-x-2">
                            <Badge
                              variant={currentRating === 'up' ? 'filterSelected' : 'filter'}
                              className={`p-2 ${isEvaluating ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                              onClick={isEvaluating ? undefined : () => handleEvaluation(member.userId, 'up')}
                            >
                              <ThumbsUp className="h-4 w-4" />
                            </Badge>
                            <Badge
                              variant={currentRating === 'down' ? 'filterSelected' : 'filter'}
                              className={`p-2 ${isEvaluating ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                              onClick={isEvaluating ? undefined : () => handleEvaluation(member.userId, 'down')}
                            >
                              <ThumbsDown className="h-4 w-4" />
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* さらに読み込むボタン */}
      {hasMore && (
        <div className="text-center pt-4">
          <Button 
            variant="default" 
            onClick={loadMore}
            disabled={loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                読み込み中...
              </>
            ) : (
              'さらに読み込む'
            )}
          </Button>
        </div>
      )}


      </div>
    </ProtectedAuthGuard>
  );
}
