/**
 * マスターデータ取得用のクライアントサイドライブラリ
 */

import type { 
  Game, Plan, Badge, VcTool, Device, AgeStance,
  GameMode, GameMaxMembers, GamePlayStyle, GameRankInfo, RoleDefinition 
} from '@/types/schema';

export interface MasterDataResponse {
  games: Game[];
  plans: Plan[];
  badges: Badge[];
  vcTools: VcTool[];
  devices: Device[];
  ageStances: AgeStance[];
  gameModes: GameMode[];
  gameMaxMembers: GameMaxMembers[];
  gamePlayStyles: GamePlayStyle[];
  gameRankInfos: GameRankInfo[];
  roleDefinitions: RoleDefinition[];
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
    modes: masterData.gameModes.find(gm => gm.gameId === gameId),
    maxMembers: masterData.gameMaxMembers.find(gmm => gmm.gameId === gameId),
    playStyles: masterData.gamePlayStyles.find(gps => gps.gameId === gameId),
    rankInfo: masterData.gameRankInfos.find(gri => gri.gameId === gameId),
    roleDefinitions: masterData.roleDefinitions.find(rd => rd.gameId === gameId),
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
