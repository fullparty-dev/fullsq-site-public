import { useEffect, useRef, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import type { Party, PartyMember, Notification } from '@/types/schema';

// Supabase Realtime payload types
interface RealtimePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

export interface RealtimeCallbacks {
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

// グローバルシングルトン接続管理
class RealtimeConnectionManager {
  private subscription: ReturnType<typeof supabase.channel> | null = null;
  private subscribers = new Map<string, RealtimeCallbacks>();
  private currentUserId: string | null = null;
  private status: string = 'DISCONNECTED';
  private retryCount = 0;
  private maxRetries = 5;

  subscribe(subscriberId: string, userId: string, callbacks: RealtimeCallbacks): () => void {
    this.subscribers.set(subscriberId, callbacks);

    // ユーザーが変更された場合、接続をリセット
    if (this.currentUserId !== userId) {
      this.disconnect();
      this.currentUserId = userId;
    }

    // 接続がない場合のみ新規接続
    if (!this.subscription && userId) {
      this.connect(userId);
    }

    // アンサブスクライブ関数を返す
    return () => {
      this.subscribers.delete(subscriberId);

      // サブスクライバーがいなくなったら接続を切断
      if (this.subscribers.size === 0) {
        this.disconnect();
      }
    };
  }

  private connect(userId: string) {
    if (this.subscription) return;

    this.status = 'CONNECTING';
    this.retryCount = 0;

    const channelName = `parties-${userId}`;
    const subscription = supabase
      .channel(channelName, {
        config: {
          broadcast: { self: false },
          presence: { key: userId }
        }
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'parties'
        },
        (payload) => {
          this.subscribers.forEach(cb => {
            switch (payload.eventType) {
              case 'INSERT':
                cb.onPartyCreated?.(payload.new as Party);
                break;
              case 'UPDATE':
                cb.onPartyUpdated?.(payload.new as Party);
                if (payload.old.status !== payload.new.status) {
                  cb.onPartyStatusChanged?.(payload.new.id, payload.new.status);
                }
                break;
              case 'DELETE':
                cb.onPartyDeleted?.(payload.old.id);
                break;
            }
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'party_members'
        },
        (payload: RealtimePayload) => {
          if (Object.keys(payload.new).length === 0 && Object.keys(payload.old).length === 0) {
            this.subscribers.forEach(cb => {
              cb.onMemberJoined?.('manual_refresh', {} as PartyMember);
            });
            return;
          }

          this.subscribers.forEach(cb => {
            switch (payload.eventType) {
              case 'INSERT':
                cb.onMemberJoined?.(payload.new.partyId as string, payload.new as PartyMember);
                break;
              case 'UPDATE':
                if (payload.old.leftAt === null && payload.new.leftAt !== null) {
                  cb.onMemberLeft?.(payload.new.partyId as string, payload.new.userId as string);
                } else if (payload.old.leftAt !== null && payload.new.leftAt === null) {
                  cb.onMemberJoined?.(payload.new.partyId as string, payload.new as PartyMember);
                }
                break;
            }
          });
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
          this.subscribers.forEach(cb => {
            switch (payload.eventType) {
              case 'INSERT':
                cb.onNotificationCreated?.(payload.new as Notification);
                break;
              case 'UPDATE':
                cb.onNotificationUpdated?.(payload.new as Notification);
                break;
              case 'DELETE':
                cb.onNotificationDeleted?.(payload.old.id);
                break;
            }
          });
        }
      )
      .subscribe((status, err) => {
        this.status = status;
        if (err && status === 'CHANNEL_ERROR') {
          console.error('❌ リアルタイム接続エラー:', err);

          if (err.message?.includes('mismatch between server and client bindings')) {
            if (this.retryCount < this.maxRetries) {
              this.retryCount += 1;
              this.disconnect();
              setTimeout(() => {
                if (this.currentUserId) {
                  this.connect(this.currentUserId);
                }
              }, 2000 * this.retryCount);
            } else {
              console.error('❌ 最大再試行回数に達しました。リアルタイム機能が無効です。');
              this.status = 'CHANNEL_ERROR';
            }
          }
        } else if (status === 'SUBSCRIBED') {
          this.retryCount = 0;
        }
      });

    this.subscription = subscription;
  }

  private disconnect() {
    if (this.subscription) {
      supabase.removeChannel(this.subscription);
      this.subscription = null;
    }
    this.status = 'DISCONNECTED';
  }

  getStatus(): string {
    return this.status;
  }

  getSubscriberCount(): number {
    return this.subscribers.size;
  }
}

// グローバルインスタンス
const connectionManager = new RealtimeConnectionManager();

/**
 * リアルタイム接続を使用するフック（シングルトンパターン）
 * 複数のコンポーネントから呼び出されても、1つの接続を共有する
 */
export function useRealtimeConnection(callbacks: RealtimeCallbacks = {}) {
  const { isAuthenticated, user, isInitialized } = useAuth();
  const subscriberIdRef = useRef(`subscriber-${Math.random().toString(36).slice(2)}`);

  // callbacksをメモ化して安定した参照を保つ
  const stableCallbacks = useMemo(() => callbacks, [
    callbacks.onPartyCreated,
    callbacks.onPartyUpdated,
    callbacks.onPartyDeleted,
    callbacks.onMemberJoined,
    callbacks.onMemberLeft,
    callbacks.onPartyStatusChanged,
    callbacks.onNotificationCreated,
    callbacks.onNotificationUpdated,
    callbacks.onNotificationDeleted,
  ]);

  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !user?.id) {
      return;
    }

    const unsubscribe = connectionManager.subscribe(
      subscriberIdRef.current,
      user.id,
      stableCallbacks
    );

    return unsubscribe;
  }, [isAuthenticated, user?.id, isInitialized, stableCallbacks]);

  return {
    status: connectionManager.getStatus(),
    subscriberCount: connectionManager.getSubscriberCount()
  };
}
