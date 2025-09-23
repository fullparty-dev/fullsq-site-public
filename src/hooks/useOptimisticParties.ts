import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import { getAuthToken } from '@/lib/auth';
import type { Party, PartyMember } from '@/types/schema';

/**
 * Optimistic Updates + リアルタイム更新のみでパーティ状態を管理
 * ポーリングは一切使用しない
 */
export function useOptimisticParties() {
  const { user, isAuthenticated } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 初回データ取得のみ
  const fetchInitialParties = useCallback(async () => {
    if (!user?.id || !isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      const token = await getAuthToken();
      const response = await fetch('/api/user/participating-parties', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'パーティの取得に失敗しました');
      }

      const participatingParties = data.data || [];
      setParties(participatingParties);
      setError(null);
      
    } catch (err) {
      console.error('初回パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, isAuthenticated]); // optionsを依存配列から削除

  // 楽観的更新: 参加処理
  const optimisticJoin = useCallback((partyId: string, tempMember: PartyMember) => {
    setParties(prev => prev.map(party => {
      if (party.id === partyId) {
        const updatedMembers = [...(party.members || [])];
        // 既存メンバーの leftAt をリセットまたは新規追加
        const existingIndex = updatedMembers.findIndex(m => 
          (m.userId || m.user?.id) === tempMember.userId
        );
        
        if (existingIndex >= 0) {
          updatedMembers[existingIndex] = {
            ...updatedMembers[existingIndex],
            leftAt: undefined
          };
        } else {
          updatedMembers.push(tempMember);
        }
        
        return {
          ...party,
          members: updatedMembers
        };
      }
      return party;
    }));
  }, []);

  // 楽観的更新: 退出処理
  const optimisticLeave = useCallback((partyId: string, userId: string) => {
    setParties(prev => prev.map(party => {
      if (party.id === partyId) {
        const updatedMembers = (party.members || []).map(member => {
          const memberUserId = member.userId || member.user?.id;
          if (memberUserId === userId) {
            return {
              ...member,
              leftAt: new Date().toISOString()
            };
          }
          return member;
        });
        
        return {
          ...party,
          members: updatedMembers
        };
      }
      return party;
    }));
  }, []);

  // 楽観的更新の失敗時にロールバック
  const rollbackJoin = useCallback((partyId: string, userId: string) => {
    setParties(prev => prev.map(party => {
      if (party.id === partyId) {
        const updatedMembers = (party.members || []).map(member => {
          const memberUserId = member.userId || member.user?.id;
          if (memberUserId === userId) {
            return {
              ...member,
              leftAt: new Date().toISOString() // 退出状態に戻す
            };
          }
          return member;
        }).filter(member => {
          const memberUserId = member.userId || member.user?.id;
          return memberUserId !== userId || member.leftAt !== null;
        });
        
        return {
          ...party,
          members: updatedMembers
        };
      }
      return party;
    }));
  }, []);

  const rollbackLeave = useCallback((partyId: string, userId: string) => {
    setParties(prev => prev.map(party => {
      if (party.id === partyId) {
        const updatedMembers = (party.members || []).map(member => {
          const memberUserId = member.userId || member.user?.id;
          if (memberUserId === userId) {
            return {
              ...member,
              leftAt: undefined // 参加状態に戻す
            };
          }
          return member;
        });
        
        return {
          ...party,
          members: updatedMembers
        };
      }
      return party;
    }));
  }, []);

  // リアルタイム更新で正確な状態に同期（refetch なし）
  useRealtime({
    onPartyCreated: (newParty) => {
      // 自分が関連するパーティのみ追加
      if (newParty.hostId === user?.id || 
          newParty.members?.some(m => (m.userId || m.user?.id) === user?.id)) {
        setParties(prev => {
          if (prev.some(p => p.id === newParty.id)) {
            return prev; // 重複防止
          }
          return [newParty, ...prev];
        });
      }
    },
    
    onPartyUpdated: (updatedParty) => {
      setParties(prev => prev.map(party => 
        party.id === updatedParty.id ? updatedParty : party
      ));
    },
    
    onPartyDeleted: (partyId) => {
      setParties(prev => prev.filter(party => party.id !== partyId));
    },
    
    onMemberJoined: (partyId, member) => {
      // リアルタイム通知による正確な状態更新
      setParties(prev => prev.map(party => {
        if (party.id === partyId) {
          const updatedMembers = [...(party.members || [])];
          const existingIndex = updatedMembers.findIndex(m => 
            (m.userId || m.user?.id) === member.userId
          );
          
          if (existingIndex >= 0) {
            updatedMembers[existingIndex] = {
              ...updatedMembers[existingIndex],
              ...member,
              leftAt: undefined
            };
          } else {
            updatedMembers.push(member);
          }
          
          return {
            ...party,
            members: updatedMembers
          };
        }
        return party;
      }));
    },
    
    onMemberLeft: (partyId, memberId) => {
      // リアルタイム通知による正確な状態更新
      setParties(prev => prev.map(party => {
        if (party.id === partyId) {
          const updatedMembers = (party.members || []).map(member => {
            const memberUserId = member.userId || member.user?.id;
            if (memberUserId === memberId) {
              return {
                ...member,
                leftAt: new Date().toISOString()
              };
            }
            return member;
          });
          
          return {
            ...party,
            members: updatedMembers
          };
        }
        return party;
      }));
    }
  });

  // 初回データ取得
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      fetchInitialParties();
    } else {
      setLoading(false);
      setParties([]);
      setError(null);
    }
  }, [isAuthenticated, user?.id, fetchInitialParties]);

  return {
    parties,
    loading,
    error,
    refetch: fetchInitialParties,
    // 楽観的更新用の関数
    optimisticJoin,
    optimisticLeave,
    rollbackJoin,
    rollbackLeave
  };
}
