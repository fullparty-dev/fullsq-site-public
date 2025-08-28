'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  History, 
  Users, 
  Loader2,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { COLORS } from '@/lib/constants/colors';


import { useToast } from '@/components/ui/toast';
import type { MatchHistoryItem, MatchHistoryResponse } from '@/types/schema';

export default function HistoryTab() {
  const { user, isAuthenticated } = useAuth();
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({});
  const [isEvaluating, setIsEvaluating] = useState(false);

  // フラットなユーザーリストに変換
  const flatUserList = useMemo(() => {
    const users: Array<{
      userId: string;
      user: {
        id: string;
        name: string;
        displayID: string;
        avatarUrl?: string;
      };
      matchId: string;
      gameTitle: string;
      startAt: string;
      endedAt: string;
      joinedAt: string;
      leftAt?: string;
    }> = [];

    matchHistory.forEach(match => {
      if (match.party?.members) {
        match.party.members.forEach(member => {
          // 自分は除外
          if (member.userId !== user?.id) {
            users.push({
              userId: member.userId,
              user: member.user,
              matchId: match.id,
              gameTitle: match.gameTitle,
              startAt: match.startAt,
              endedAt: match.endedAt,
              joinedAt: member.joinedAt,
              leftAt: member.leftAt
            });
          }
        });
      }
    });

    // 遭遇した順（最新のマッチから、各マッチ内では参加順）でソート
    return users.sort((a, b) => {
      // まずマッチの開始時刻でソート（新しい順）
      const matchComparison = new Date(b.startAt).getTime() - new Date(a.startAt).getTime();
      if (matchComparison !== 0) return matchComparison;
      
      // 同じマッチ内では参加順でソート
      return new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime();
    });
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
    } catch (error) {
      console.error('マッチ履歴取得エラー:', error);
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
    } catch (error) {
      console.warn('過去の評価読み込みエラー:', error);
    }
  }, []);

  // 初期読み込み
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchMatchHistory(1, false);
    }
  }, [isAuthenticated, user, fetchMatchHistory]);

  // フラットなユーザーリストが更新されたら過去の評価を読み込む
  useEffect(() => {
    if (flatUserList.length > 0) {
      const allUserIds = flatUserList.map(user => user.userId);
      loadPastEvaluations(allUserIds);
    }
  }, [flatUserList, loadPastEvaluations]);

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
    } catch (error) {
      console.error('評価送信エラー:', error);
      toast.error('評価の送信に失敗しました', 'ネットワークエラーが発生しました');
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };



  if (!isAuthenticated || !user) {
    return (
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
  }

  return (
    <div className="p-4 space-y-4">
      {/* ヘッダー */}
      <div className="flex items-center space-x-2 mb-4">
        <History className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">マッチ履歴</h2>
      </div>

      {/* フラットなユーザーリスト */}
      {flatUserList.length === 0 && !loading ? (
        <Card className="w-full">
          <CardContent className="p-6 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">出会ったユーザーがいません</h3>
            <p className="text-muted-foreground">
              パーティに参加すると、ここに出会ったユーザーが表示されます。
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {flatUserList.map((userInfo) => {
            const currentRating = evaluations[userInfo.userId] || null;
            
            return (
              <Card key={`${userInfo.matchId}-${userInfo.userId}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar 
                        className="h-10 w-10 cursor-pointer"
                        onClick={() => window.location.href = `/profile/${userInfo.user.displayID}`}
                      >
                        <AvatarImage src={userInfo.user.avatarUrl} />
                        <AvatarFallback>
                          {userInfo.user.name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span 
                            className="font-medium cursor-pointer"
                            onClick={() => window.location.href = `/profile/${userInfo.user.displayID}`}
                          >
                            {userInfo.user.name}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          @{userInfo.user.displayID}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {userInfo.gameTitle} • {formatDate(userInfo.startAt)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEvaluation(userInfo.userId, 'up')}
                        disabled={isEvaluating}
                      >
                        <ThumbsUp 
                          className="h-4 w-4" 
                          style={{ color: currentRating === 'up' ? COLORS.secondary.main : undefined }}
                        />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEvaluation(userInfo.userId, 'down')}
                        disabled={isEvaluating}
                      >
                        <ThumbsDown 
                          className="h-4 w-4" 
                          style={{ color: currentRating === 'down' ? COLORS.secondary.main : undefined }}
                        />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* さらに読み込むボタン */}
      {hasMore && (
        <div className="text-center pt-4">
          <Button 
            variant="outline" 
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
  );
}
