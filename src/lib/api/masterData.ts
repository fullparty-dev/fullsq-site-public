/**
 * マスターデータ取得用のクライアントサイドライブラリ
 */

import type { 
  Game, Plan, Badge, VcTool, Device, AgeGroup,
  Rank, Role, GameModeInfo, MaxMembersRule, StyleTag
} from '@prisma/client';

export interface MasterDataResponse {
  games: (Game & {
    ranks: Rank[];
    roles: Role[];
    modes: GameModeInfo[];
    styleTags: StyleTag[];
    maxMembersRules: MaxMembersRule[];
  })[];
  plans: Plan[];
  badges: Badge[];
  vcTools: VcTool[];
  devices: Device[];
  ageGroups: AgeGroup[];
  // 新しい構造化データ
  ranks: Rank[];
  roles: Role[];
  modes: GameModeInfo[];
  maxMembersRules: MaxMembersRule[];
  styleTags: StyleTag[];
  lastUpdated: string;
}

/**
 * 全てのマスターデータを取得
 */
export async function fetchMasterData(): Promise<MasterDataResponse> {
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

  return result.data;
}

/**
 * 特定のマスターデータタイプのみ取得
 */
export async function fetchMasterDataByType(
  types: (keyof MasterDataResponse)[]
): Promise<Partial<MasterDataResponse>> {
  const typeParam = types.join(',');
  const response = await fetch(`/api/master-data?type=${typeParam}`, {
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

  return result.data;
}

/**
 * ゲーム固有のマスターデータを取得
 */
export async function fetchGameMasterData(gameId: string) {
  const masterData = await fetchMasterData();
  
  return {
    game: masterData.games.find(g => g.id === gameId),
    modes: masterData.modes?.filter(m => m.gameId === gameId) ?? [],
    maxMembersRules: masterData.maxMembersRules?.filter(r => r.gameId === gameId) ?? [],
    styleTags: masterData.styleTags?.filter(st => st.gameId === gameId) ?? [],
    ranks: masterData.ranks?.filter(r => r.gameId === gameId).sort((a, b) => a.order - b.order) ?? [],
    roles: masterData.roles?.filter(r => r.gameId === gameId) ?? [],
  };
}

/**
 * マスターデータのキャッシュ管理
 */
class MasterDataCache {
  private cache: MasterDataResponse | null = null;
  private lastFetch: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5分

  async get(): Promise<MasterDataResponse> {
    const now = Date.now();
    
    // キャッシュが有効な場合はそれを返す
    if (this.cache && (now - this.lastFetch) < this.CACHE_DURATION) {
      return this.cache;
    }

    // キャッシュが無効な場合は新しく取得
    this.cache = await fetchMasterData();
    this.lastFetch = now;
    
    return this.cache;
  }

  invalidate() {
    this.cache = null;
    this.lastFetch = 0;
  }
}

export const masterDataCache = new MasterDataCache();
