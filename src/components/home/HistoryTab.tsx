'use client';

import { 
  History, 
  Users
  // 評価機能は一時的に無効化されています
  // ThumbsUp,
  // ThumbsDown
} from 'lucide-react';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

import { ProtectedAuthGuard } from '@/components/ui/auth-guard';
import { MemberAvatar } from '@/components/ui/member-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { useAuth } from '@/hooks/useAuth';
import { getAuthToken } from '@/lib/auth';
import type { MatchHistoryItem, MatchHistoryResponse } from '@/types/schema';

export default function HistoryTab() {
  const { user, isAuthenticated } = useAuth();
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  // 評価機能は一時的に無効化されています
  // const [evaluations, setEvaluations] = useState<Record<string, 'up' | 'down' | null>>({});
  // const [isEvaluating, setIsEvaluating] = useState(false);
  
  // 既に読み込んだユーザーIDを追跡（無駄な再読み込みを防ぐ）
  // 評価機能は一時的に無効化されています
  // const loadedUserIdsRef = useRef<Set<string>>(new Set());

  // パーティごとにグループ化したリストに変換
  const groupedMatches = useMemo(() => {
    return matchHistory.map(match => {
      if (!match.party?.members) return null;
      
      // 自分以外のメンバーを取得
      const allOtherMembers = match.party.members.filter(member => member.userId !== user?.id);
      
      // 代表者と仲間に分ける
      const representatives = allOtherMembers.filter(m => {
        const memberWithCompanion = m as typeof m & { isCompanion?: boolean };
        return !memberWithCompanion.isCompanion;
      });
      const companions = allOtherMembers.filter(m => {
        const memberWithCompanion = m as typeof m & { isCompanion?: boolean };
        return memberWithCompanion.isCompanion === true;
      });
      
      // 代表者ごとに仲間をグループ化し、表示用のメンバーリストを作成
      const displayMembers: Array<{
        member: typeof allOtherMembers[0];
        displayName: string;
        isCompanion: boolean;
        representativeName?: string;
      }> = [];
      
      // 代表者を参加順でソート
      const sortedRepresentatives = [...representatives].sort((a, b) => 
        new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()
      );
      
      sortedRepresentatives.forEach(representative => {
        // 代表者を追加
        displayMembers.push({
          member: representative,
          displayName: representative.user.name,
          isCompanion: false
        });
        
        // この代表者の仲間を追加
        const representativeCompanions = companions
          .filter(c => {
            const companionWithRep = c as typeof c & { representativeMemberId?: string | null };
            const repWithId = representative as typeof representative & { id: string };
            return companionWithRep.representativeMemberId === repWithId.id;
          })
          .sort((a, b) => {
            const aWithIndex = a as typeof a & { companionIndex?: number | null };
            const bWithIndex = b as typeof b & { companionIndex?: number | null };
            return (aWithIndex.companionIndex || 0) - (bWithIndex.companionIndex || 0);
          });
        
        representativeCompanions.forEach(companion => {
          const representativeName = representative.user.name;
          const companionWithIndex = companion as typeof companion & { companionIndex?: number | null };
          displayMembers.push({
            member: companion,
            displayName: `${representativeName}の仲間${companionWithIndex.companionIndex || ''}`,
            isCompanion: true,
            representativeName: representativeName
          });
        });
      });
      
      return {
        matchId: match.id,
        gameTitle: match.gameTitle,
        startAt: match.startAt,
        endedAt: match.endedAt,
        members: displayMembers
      };
    }).filter(Boolean);
  }, [matchHistory, user?.id]);

  // const toast = useToast(); // 未使用のためコメントアウト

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
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]); // userオブジェクトの代わりにuser?.idを使用（無限ループ防止）

  const fetchMatchHistoryRef = useRef(fetchMatchHistory);
  fetchMatchHistoryRef.current = fetchMatchHistory;

  // 評価機能は一時的に無効化されています
  // 有効化する場合は、以下のコメントを解除してください
  /*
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
  */

  // 初期読み込み
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchMatchHistoryRef.current(1, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id]); // userオブジェクトの代わりにuser?.idを使用（無限ループ防止）

  // 評価機能は一時的に無効化されています
  // 有効化する場合は、以下のコメントを解除してください
  /*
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
  */

  // さらに読み込む
  const loadMore = () => {
    if (!loading && hasMore) {
      fetchMatchHistory(currentPage + 1, true);
    }
  };



  // 評価機能は一時的に無効化されています
  // 有効化する場合は、以下のコメントを解除してください
  /*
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
      toast.error('評価の送信に失敗しました', 'ネットワークエラーが発生しました');
    } finally {
      setIsEvaluating(false);
    }
  };
  */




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
        {/* 評価機能は一時的に無効化されています */}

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
                {match.members.map((displayMember) => {
                  // 評価機能は一時的に無効化されています
                  // const currentRating = evaluations[displayMember.member.userId] || null;
                  
                  const isCompanion = displayMember.isCompanion;
                  
                  return (
                    <Card key={displayMember.member.id}>
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <MemberAvatar
                              avatarUrl={displayMember.member.user.avatarUrl}
                              name={displayMember.displayName}
                              isCompanion={isCompanion}
                              companionIndex={(displayMember.member as typeof displayMember.member & { companionIndex?: number | null }).companionIndex}
                              onClick={isCompanion ? undefined : () => window.location.href = `/profile/${displayMember.member.user.displayID}`}
                              size={40}
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span 
                                  className={`font-medium text-sm ${isCompanion ? '' : 'cursor-pointer'}`}
                                  onClick={isCompanion ? undefined : () => window.location.href = `/profile/${displayMember.member.user.displayID}`}
                                >
                                  {displayMember.displayName}
                                </span>
                              </div>
                              {!isCompanion && (
                                <div className="text-xs text-muted-foreground">
                                  @{displayMember.member.user.displayID}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* 評価機能は一時的に無効化されています */}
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
              <LoadingSpinner text="読み込み中..." size="sm" inline />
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
