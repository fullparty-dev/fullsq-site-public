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
export function onPartyJoined(partyId: string, _gameTitle: string, isHost: boolean = false) {
  const status: PartyStatusState = {
    partyId,
    status: 'open' as const,
    recruitmentStatus: 'available' as const,
    memberCount: isHost ? 1 : 0,
    maxMembers: 20,
    isHost,
    isMember: true,
    isParticipating: true,
    canJoin: false,
    canLeave: true,
    canDisband: isHost,
    canStart: false,
    canEnd: false,
    lastUpdated: new Date().toISOString()
  };
  updatePartyStatusCache(status);
}

/**
 * パーティから退出した時のキャッシュ更新
 */
export function onPartyLeft() {
  const status: PartyStatusState = {
    partyId: '',
    status: 'closed' as const,
    recruitmentStatus: 'full' as const,
    memberCount: 0,
    maxMembers: 0,
    isHost: false,
    isMember: false,
    isParticipating: false,
    canJoin: false,
    canLeave: false,
    canDisband: false,
    canStart: false,
    canEnd: false,
    lastUpdated: new Date().toISOString()
  };
  updatePartyStatusCache(status);
}

/**
 * パーティが終了した時のキャッシュ更新
 */
export function onPartyEnded() {
  const status: PartyStatusState = {
    partyId: '',
    status: 'closed' as const,
    recruitmentStatus: 'full' as const,
    memberCount: 0,
    maxMembers: 0,
    isHost: false,
    isMember: false,
    isParticipating: false,
    canJoin: false,
    canLeave: false,
    canDisband: false,
    canStart: false,
    canEnd: false,
    lastUpdated: new Date().toISOString()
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
