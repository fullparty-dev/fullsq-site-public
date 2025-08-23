import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRealtime } from '@/hooks/useRealtime';
import type { Party, PartyMember } from '@/types/schema';

interface UsePartiesOptions {
  gameTitle?: string;
  mode?: string;
  limit?: number;
  autoRefresh?: boolean;
}

export function useParties(options: UsePartiesOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // パーティ一覧を取得する関数
  const fetchParties = useCallback(async () => {
    if (!isAuthenticated) {
      setParties([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (options.gameTitle) {
        params.set('gameTitle', options.gameTitle);
      }
      if (options.mode) {
        params.set('mode', options.mode);
      }
      params.set('limit', (options.limit || 50).toString());

      const response = await fetch(`/api/parties?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setParties(data.parties);
      
    } catch (err) {
      console.error('パーティ取得エラー:', err);
      setError(err instanceof Error ? err.message : 'パーティの取得に失敗しました');
      setParties([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, options.gameTitle, options.mode, options.limit]);

  // 初期データ取得
  useEffect(() => {
    fetchParties();
  }, [fetchParties]);

  // リアルタイム更新の設定
  useRealtime({
    onPartyCreated: (newParty) => {
      setParties(prev => {
        // 同じゲームのパーティのみ追加
        if (options.gameTitle && newParty.gameTitle !== options.gameTitle) {
          return prev;
        }
        // 既に存在する場合は追加しない
        if (prev.some(p => p.id === newParty.id)) {
          return prev;
        }
        return [newParty, ...prev];
      });
    },
    
    onPartyUpdated: (updatedParty) => {
      setParties(prev => 
        prev.map(party => 
          party.id === updatedParty.id ? updatedParty : party
        )
      );
    },
    
    onPartyDeleted: (deletedPartyId) => {
      setParties(prev => 
        prev.filter(party => party.id !== deletedPartyId)
      );
    },
    
    onMemberJoined: (partyId, member) => {
      setParties(prev => 
        prev.map(party => {
          if (party.id === partyId) {
            // メンバー情報を更新
            const updatedMembers = party.members ? [...party.members] : [];
            const existingMemberIndex = updatedMembers.findIndex(m => {
              const memberUserId = (m as PartyMember).userId || (m as { id: string }).id;
              return memberUserId === member.userId;
            });
            
            if (existingMemberIndex >= 0) {
              // 既存メンバーのleftAtをnullに更新
              const existingMember = updatedMembers[existingMemberIndex];
              updatedMembers[existingMemberIndex] = {
                ...existingMember,
                leftAt: undefined
              };
            } else {
              // 新しいメンバーを追加
              updatedMembers.push(member);
            }
            
            return {
              ...party,
              members: updatedMembers
            };
          }
          return party;
        })
      );
    },
    
    onMemberLeft: (partyId, memberId) => {
      setParties(prev => 
        prev.map(party => {
          if (party.id === partyId) {
            // メンバーのleftAtを更新
            const updatedMembers = party.members?.map(member => {
              const memberUserId = (member as PartyMember).userId || (member as { id: string }).id;
              if (memberUserId === memberId) {
                return {
                  ...member,
                  leftAt: new Date().toISOString()
                };
              }
              return member;
            }) || [];
            
            return {
              ...party,
              members: updatedMembers
            };
          }
          return party;
        })
      );
    },
    
    onPartyStatusChanged: (partyId, status) => {
      setParties(prev => 
        prev.map(party => 
          party.id === partyId 
            ? { ...party, status }
            : party
        )
      );
    }
  });

  // 参加中のパーティのみをフィルタリング
  const participatingParties = parties.filter(party => {
    if (!user?.id) return false;
    return party.members && party.members.some((member: PartyMember | { id: string }) => {
      const memberUserId = (member as PartyMember).userId || (member as { id: string }).id;
      return memberUserId === user.id && 
        ((member as PartyMember).leftAt === null || (member as PartyMember).leftAt === undefined);
    });
  });

  // ホストしているパーティのみをフィルタリング
  const hostingParties = parties.filter(party => 
    party.hostId === user?.id && party.status !== 'ended'
  );

  return {
    parties,
    participatingParties,
    hostingParties,
    loading,
    error,
    refetch: fetchParties
  };
}
