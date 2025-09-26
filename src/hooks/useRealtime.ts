import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import type { Party, PartyMember, Notification } from '@/types/schema';

// Supabase Realtime payload types
interface RealtimePayload {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  new: Record<string, unknown>;
  old: Record<string, unknown>;
}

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
  const { isAuthenticated, user, isInitialized } = useAuth();
  const subscriptionRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const [status, setStatus] = useState<string>('CONNECTING');
  const retryCountRef = useRef(0);
  const maxRetries = 5; // リトライ回数を増加
  const [isRealtimeDisabled] = useState(false);

  // オプションをrefで保持して依存配列の問題を回避
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    // 認証状態が初期化されていない場合は待機
    if (!isInitialized) {
      console.log('🔌 認証状態の初期化を待機中...');
      setStatus('CONNECTING');
      return;
    }
    
    if (!isAuthenticated || !user?.id) {
      console.log('🔌 認証されていないため、リアルタイム接続を停止');
      setStatus('DISCONNECTED');
      return;
    }

    // リアルタイムが無効化されている場合はスキップ
    if (isRealtimeDisabled) {
      console.log('⚠️ リアルタイム機能は無効化されています（ネットワーク制限）');
      setStatus('DISABLED');
      return;
    }

    // 既存の接続を完全にクリーンアップ
    if (subscriptionRef.current) {
      console.log('🧹 既存の接続を完全にクリーンアップ中...');
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;
    }
    
    // 全てのチャンネルをクリーンアップ（重複接続を防ぐ）
    console.log('🧹 全てのチャンネルをクリーンアップ中...');
    supabase.removeAllChannels();

    console.log('🔌 リアルタイム接続を開始中...');
    setStatus('CONNECTING');
    retryCountRef.current = 0; // 新しい接続開始時に再試行カウンターをリセット

    // コールバック関数を参照で保持
    const callbacks = {
      onPartyCreated: optionsRef.current.onPartyCreated,
      onPartyUpdated: optionsRef.current.onPartyUpdated,
      onPartyDeleted: optionsRef.current.onPartyDeleted,
      onMemberJoined: optionsRef.current.onMemberJoined,
      onMemberLeft: optionsRef.current.onMemberLeft,
      onPartyStatusChanged: optionsRef.current.onPartyStatusChanged,
      onNotificationCreated: optionsRef.current.onNotificationCreated,
      onNotificationUpdated: optionsRef.current.onNotificationUpdated,
      onNotificationDeleted: optionsRef.current.onNotificationDeleted
    };

           // パーティテーブルの変更を監視
      const channelName = `parties-${user.id}`;
      console.log(`🔌 チャンネル名: ${channelName}`);
      const partiesSubscription = supabase
        .channel(channelName, {
          config: {
            broadcast: { self: false },
            presence: { key: user.id }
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
        (payload: RealtimePayload) => {
          console.log('🔔 party_members リアルタイムイベント:', {
            eventType: payload.eventType,
            partyId: payload.new?.partyId,
            userId: payload.new?.userId,
            leftAt: payload.new?.leftAt,
            oldLeftAt: payload.old?.leftAt
          });
          
          // デバッグ用：payload全体を確認（必要に応じてコメントアウト）
          // console.log('🔍 payload全体:', payload);
          // console.log('🔍 payload.new:', payload.new);
          // console.log('🔍 payload.old:', payload.old);
          
          // payload.new と payload.old が空の場合は手動データ取得
          if (Object.keys(payload.new).length === 0 && Object.keys(payload.old).length === 0) {
            console.log('⚠️ リアルタイムデータが空のため、手動でデータを再取得します');
            if (callbacks.onMemberJoined) {
              // 手動データ取得のトリガーとして使用
              callbacks.onMemberJoined('manual_refresh', {} as PartyMember);
            }
            return;
          }
          
          switch (payload.eventType) {
            case 'INSERT':
              console.log('✅ 新規入室イベントを検出');
              if (callbacks.onMemberJoined) {
                callbacks.onMemberJoined(payload.new.partyId as string, payload.new as PartyMember);
              }
              break;
              
            case 'UPDATE':
              // leftAtが設定された場合（退出）
              if (payload.old.leftAt === null && payload.new.leftAt !== null) {
                console.log('❌ 退出イベントを検出');
                if (callbacks.onMemberLeft) {
                  callbacks.onMemberLeft(payload.new.partyId as string, payload.new.userId as string);
                }
              }
              // leftAtがnullにリセットされた場合（再入室）
              else if (payload.old.leftAt !== null && payload.new.leftAt === null) {
                console.log('✅ 再入室イベントを検出');
                if (callbacks.onMemberJoined) {
                  callbacks.onMemberJoined(payload.new.partyId as string, payload.new as PartyMember);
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
      .subscribe((status, err) => {
        console.log(`🔌 リアルタイム接続状態: ${status}`);
        setStatus(status);
        if (err && status === 'CHANNEL_ERROR') {
          console.error('❌ リアルタイム接続エラー:', err);
          
                 // バインディングエラーの場合は接続を再試行
                 if (err.message?.includes('mismatch between server and client bindings')) {
                   if (retryCountRef.current < maxRetries) {
                     retryCountRef.current += 1;
                     console.log(`🔄 バインディングエラーを検出、接続を完全にクリーンアップして再試行します... (${retryCountRef.current}/${maxRetries})`);
                     
                     // 既存の接続を完全にクリーンアップ
                     if (subscriptionRef.current) {
                       console.log('🧹 既存のチャンネルを完全にクリーンアップ中...');
                       supabase.removeChannel(subscriptionRef.current);
                       subscriptionRef.current = null;
                     }
                     
                     // 全てのチャンネルをクリーンアップ
                     console.log('🧹 全てのチャンネルをクリーンアップ中...');
                     supabase.removeAllChannels();
                     
                     // 少し待ってから再試行
                     setTimeout(() => {
                       console.log('🔄 クリーンアップ完了、接続を再試行します...');
                       // 再試行はuseEffectの依存配列によって自動的に実行される
                     }, 2000 * retryCountRef.current); // より長い間隔で再試行
                   } else {
                     console.error('❌ 最大再試行回数に達しました。リアルタイム機能が無効です。');
                     setStatus('CHANNEL_ERROR');
                   }
                 }
        } else if (status === 'SUBSCRIBED') {
          console.log('✅ リアルタイム接続が確立されました');
          retryCountRef.current = 0; // 成功時に再試行カウンターをリセット
        }
      });

    subscriptionRef.current = partiesSubscription;

    return () => {
      if (subscriptionRef.current) {
        supabase.removeChannel(subscriptionRef.current);
      }
    };
  }, [isAuthenticated, user?.id, isInitialized, isRealtimeDisabled]); // 認証状態の初期化も依存配列に追加

  // 手動でリアルタイム接続を完全に解除する関数
  const unsubscribe = () => {
    if (subscriptionRef.current) {
      console.log('🧹 手動でリアルタイム接続を完全にクリーンアップ中...');
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;
    }
    
    // 全てのチャンネルをクリーンアップ
    console.log('🧹 全てのチャンネルをクリーンアップ中...');
    supabase.removeAllChannels();
  };

  return {
    unsubscribe,
    status
  };
}