/**
 * その他のマスターデータ取得用のクライアントサイドライブラリ
 * ゲーム関連データは静的ファイルから直接取得（`@/lib/masterData`）
 */

import type { 
  Plan, Badge, PartyStatus, PartyType, UserRole, RelationType, UserStatus
} from '@prisma/client';

/**
 * その他のマスターデータ（DBから取得）
 * ゲーム関連データ（games, devices, vcTools, ranks, roles, modes, maxMembersRules, styleTags, ageGroups）は含まれない
 */
export interface AppMasterDataResponse {
  plans: Plan[];
  badges: Badge[];
  partyStatuses: PartyStatus[];
  partyTypes: PartyType[];
  userRoles: UserRole[];
  relationTypes: RelationType[];
  userStatuses: UserStatus[];
  lastUpdated: string;
}

/**
 * その他のマスターデータを取得
 * @deprecated `useAppMasterData`フックを使用してください
 */
export async function fetchAppMasterData(): Promise<AppMasterDataResponse> {
  const response = await fetch('/api/master-data', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`マスターデータ取得失敗: ${response.status}`);
  }

  const result = await response.json();
  
  if (!result.success) {
    throw new Error(result.error || 'マスターデータ取得に失敗しました');
  }

  return {
    ...result.data,
    lastUpdated: result.lastUpdated || new Date().toISOString(),
  };
}
