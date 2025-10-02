/**
 * パーティ状況キャッシュの管理
 */

import { usePartyStatusStore } from '@/store/usePartyStatusStore';
import type { PartyStatusState } from '@/types/schema';

/**
 * キャッシュを更新するヘルパー関数
 * パーティ参加・退出・作成時に呼び出される
 */
export function updatePartyStatusCache(status: PartyStatusState) {
  const store = usePartyStatusStore.getState();
  store.setCachedStatus(status);
}

/**
 * パーティに参加した時のキャッシュ更新
 */
export function onPartyJoined(partyId: string, gameTitle: string, isHost: boolean = false) {
  const status: PartyStatusState = {
    isParticipating: true,
    party: {
      id: partyId,
      gameTitle,
      isHost,
      memberCount: isHost ? 1 : 0, // ホストの場合は1、参加者の場合は後で更新
      maxMembers: 20 // デフォルト値、実際の値は後で更新
    }
  };
  updatePartyStatusCache(status);
}

/**
 * パーティから退出した時のキャッシュ更新
 */
export function onPartyLeft() {
  const status: PartyStatusState = {
    isParticipating: false,
    party: null
  };
  updatePartyStatusCache(status);
}

/**
 * パーティが終了した時のキャッシュ更新
 */
export function onPartyEnded() {
  const status: PartyStatusState = {
    isParticipating: false,
    party: null
  };
  updatePartyStatusCache(status);
}

/**
 * キャッシュをクリア
 */
export function clearPartyStatusCache() {
  const store = usePartyStatusStore.getState();
  store.clearCachedStatus();
}

/**
 * パーティ作成成功時のキャッシュ更新
 */
export function onPartyCreated(partyId: string, gameTitle: string) {
  onPartyJoined(partyId, gameTitle, true);
}
