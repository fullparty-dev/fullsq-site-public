// ユーザー関連API呼び出しの統一化
// Phase 2.4: API呼び出しの統一化

import type { User, UserGameProfile } from '@prisma/client';

import { requestJson, requestJsonWithAuth } from '@/lib/http';
import type { MatchHistoryResponse } from '@/types/schema';

export interface GetUserProfileResponse {
  success: boolean;
  data: User & { gameProfile?: UserGameProfile | null };
}

export interface UpdateProfileParams {
  name?: string;
  bio?: string;
  userDevice?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  clipUrl?: string;
}

export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface SearchUsersParams {
  q: string;
  limit?: number;
}

export interface SearchUsersResponse {
  success: boolean;
  data: {
    users: User[];
    total: number;
  };
}

/**
 * 自分のプロフィールを取得
 */
export async function getMyProfile(): Promise<GetUserProfileResponse> {
  return requestJsonWithAuth<GetUserProfileResponse>('/api/user/profile');
}

/**
 * ユーザープロフィールを取得（displayIDで検索）
 */
export async function getUserProfileByDisplayId(displayId: string): Promise<GetUserProfileResponse> {
  return requestJson<GetUserProfileResponse>(`/api/user/${displayId}/profile`);
}

/**
 * プロフィールを更新
 */
export async function updateProfile(params: UpdateProfileParams): Promise<UpdateProfileResponse> {
  return requestJsonWithAuth<UpdateProfileResponse>('/api/user/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
}

/**
 * ユーザーを検索
 */
export async function searchUsers(params: SearchUsersParams): Promise<SearchUsersResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set('q', params.q);
  if (params.limit) searchParams.set('limit', params.limit.toString());
  
  return requestJson<SearchUsersResponse>(`/api/users/search?${searchParams.toString()}`);
}

/**
 * マッチ履歴を取得
 */
export async function getMatchHistory(page: number = 1, limit: number = 10): Promise<MatchHistoryResponse> {
  return requestJsonWithAuth<MatchHistoryResponse>(`/api/user/match-history?page=${page}&limit=${limit}`);
}

/**
 * ゲームプロフィール（ゲームID・VCID）を更新
 */
export async function updateGameProfile(ingameId: Record<string, string>, vcId: Record<string, string>) {
  return requestJsonWithAuth('/api/user/game-profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ingameId, vcId }),
  });
}

