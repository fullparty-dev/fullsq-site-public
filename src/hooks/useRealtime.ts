import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import type { Party, PartyMember, Notification } from '@/types/schema';

interface UseRealtimeOptions {
  onPartyCreated?: (party: Party) => void;
  onPartyUpdated?: (party: Party) => void;
  onPartyDeleted?: (partyId: string) => void;
  onMemberJoined?: (partyId: string, member: PartyMember) => void;
  onMemberLeft?: (partyId: string, memberId: string) => void;
  onPartyStatusChanged?: (partyId: string, status: string) => void;
  onNotificationCreated?: (notification: Notification) => void;
  onNotificationUpdated?: (notification: Notification) => void;
  onNotificationDeleted?: (notificationId: string) => void;
}

export function useRealtime(options: UseRealtimeOptions = {}) {
  const { isAuthenticated, user } = useAuth();
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    // コールバック関数を参照で保持
    const callbacks = {
      onPartyCreated: options.onPartyCreated,
      onPartyUpdated: options.onPartyUpdated,
      onPartyDeleted: options.onPartyDeleted,
      onMemberJoined: options.onMemberJoined,
      onMemberLeft: options.onMemberLeft,
      onPartyStatusChanged: options.onPartyStatusChanged,
      onNotificationCreated: options.onNotificationCreated,
      onNotificationUpdated: options.onNotificationUpdated,
      onNotificationDeleted: options.onNotificationDeleted
    };

    // パーティテーブルの変更を監視
    const partiesSubscription = supabase
      .channel(`parties-changes-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'parties'
        },
        (payload) => {
          switch (payload.eventType) {
            case 'INSERT':
              if (callbacks.onPartyCreated) {
                callbacks.onPartyCreated(payload.new as Party);
              }
              break;
              
            case 'UPDATE':
              if (callbacks.onPartyUpdated) {
                callbacks.onPartyUpdated(payload.new as Party);
              }
              
              // ステータス変更の検出
              if (payload.old.status !== payload.new.status) {
                if (callbacks.onPartyStatusChanged) {
                  callbacks.onPartyStatusChanged(payload.new.id, payload.new.status);
                }
              }
              break;
              
            case 'DELETE':
              if (callbacks.onPartyDeleted) {
                callbacks.onPartyDeleted(payload.old.id);
              }
              break;
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'party_members'
        },
        (payload) => {
          switch (payload.eventType) {
            case 'INSERT':
              if (callbacks.onMemberJoined) {
                callbacks.onMemberJoined(payload.new.partyId, payload.new as PartyMember);
              }
              break;
              
            case 'UPDATE':
              // leftAtが設定された場合（退出）
              if (payload.old.leftAt === null && payload.new.leftAt !== null) {
                if (callbacks.onMemberLeft) {
                  callbacks.onMemberLeft(payload.new.partyId, payload.new.userId);
                }
              }
              break;
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications'
        },
        (payload) => {
          switch (payload.eventType) {
            case 'INSERT':
              if (callbacks.onNotificationCreated) {
                callbacks.onNotificationCreated(payload.new as Notification);
              }
              break;
              
            case 'UPDATE':
              if (callbacks.onNotificationUpdated) {
                callbacks.onNotificationUpdated(payload.new as Notification);
              }
              break;
              
            case 'DELETE':
              if (callbacks.onNotificationDeleted) {
                callbacks.onNotificationDeleted(payload.old.id);
              }
              break;
          }
        }
      )
      .subscribe();

    subscriptionRef.current = partiesSubscription;

    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
      }
    };
  }, [
    isAuthenticated, 
    user?.id, 
    options.onPartyCreated, 
    options.onPartyUpdated, 
    options.onPartyDeleted, 
    options.onMemberJoined, 
    options.onMemberLeft, 
    options.onPartyStatusChanged,
    options.onNotificationCreated,
    options.onNotificationUpdated,
    options.onNotificationDeleted
  ]);

  // 手動でリアルタイム接続を解除する関数
  const unsubscribe = () => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;
    }
  };

  return {
    unsubscribe
  };
}