// パーティ関連API呼び出しの統一化
// Phase 2.4: API呼び出しの統一化

import { onPartyJoined, onPartyLeft } from '@/lib/api/partyStatusCache';
import { requestJson, requestJsonWithAuth } from '@/lib/http';
import type { Party } from '@prisma/client';

export interface GetPartiesParams {
  gameTitle?: string;
  mode?: string;
  limit?: number;
  offset?: number;
}

// パーティレスポンスの拡張型（host/members情報を含む）
export interface PartyWithDetails extends Omit<Party, 'startAt' | 'createdAt' | 'updatedAt' | 'endedAt' | 'deletedAt'> {
  startAt: string;
  createdAt: string;
  updatedAt: string;
  endedAt?: string | null;
  deletedAt?: string | null;
  host: {
    id: string;
    displayID: string;
    name: string;
    avatarUrl?: string | null;
    gameProfile?: {
      gameIds: Record<string, string>;
      vcIds: Record<string, string>;
    } | null;
  };
  members: Array<{
    id: string;
    partyId: string;
    userId: string;
    joinedAt: string;
    leftAt?: string | null;
    roles?: string[] | null;
    user: {
      id: string;
      displayID: string;
      name: string;
      avatarUrl?: string | null;
      gameProfile?: {
        gameIds: Record<string, string>;
        vcIds: Record<string, string>;
      } | null;
    };
  }>;
}

export interface GetPartiesResponse {
  success: boolean;
  parties: PartyWithDetails[];
  total?: number;
}

export interface PartyStatusResponse {
  success: boolean;
  data: {
    isParticipating: boolean;
    party: Party | null;
  };
}

export interface JoinPartyParams {
  roles?: string[];
}

export interface JoinPartyResponse {
  success: boolean;
  message: string;
  party?: Party;
}

export interface LeavePartyResponse {
  success: boolean;
  message: string;
}

export interface EvaluatePartyParams {
  targetUserId: string;
  rating: 'up' | 'down';
  skipEvaluation?: boolean;
}

export interface EvaluatePartyResponse {
  success: boolean;
  message: string;
}

/**
 * パーティ一覧を取得
 */
export async function getParties(params: GetPartiesParams = {}): Promise<GetPartiesResponse> {
  const searchParams = new URLSearchParams();
  
  if (params.gameTitle) searchParams.set('gameTitle', params.gameTitle);
  if (params.mode) searchParams.set('mode', params.mode);
  if (params.limit) searchParams.set('limit', params.limit.toString());
  if (params.offset) searchParams.set('offset', params.offset.toString());
  
  const url = `/api/parties${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
  return requestJson<GetPartiesResponse>(url);
}

/**
 * 参加中のパーティ一覧を取得
 */
export async function getParticipatingParties(): Promise<GetPartiesResponse> {
  return requestJsonWithAuth<GetPartiesResponse>('/api/user/participating-parties');
}

/**
 * パーティ参加状況を確認
 */
export async function getPartyStatus(): Promise<PartyStatusResponse> {
  return requestJsonWithAuth<PartyStatusResponse>('/api/user/party-status');
}

/**
 * パーティに参加
 */
export async function joinParty(partyId: string, params: JoinPartyParams = {}): Promise<JoinPartyResponse> {
  const response = await requestJsonWithAuth<JoinPartyResponse>(`/api/party/${partyId}/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  
  // 🚀 キャッシュ更新: 参加成功時にキャッシュを更新
  if (response.success && response.party) {
    onPartyJoined(response.party.id, response.party.gameTitle, false);
  }
  
  return response;
}

/**
 * パーティから退出
 */
export async function leaveParty(partyId: string): Promise<LeavePartyResponse> {
  const response = await requestJsonWithAuth<LeavePartyResponse>(`/api/party/${partyId}/leave`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  // 🚀 キャッシュ更新: 退出成功時にキャッシュを更新
  if (response.success) {
    onPartyLeft();
  }
  
  return response;
}

/**
 * パーティメンバーを評価
 */
export async function evaluatePartyMember(params: EvaluatePartyParams): Promise<EvaluatePartyResponse> {
  return requestJsonWithAuth<EvaluatePartyResponse>('/api/party/evaluate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
}

