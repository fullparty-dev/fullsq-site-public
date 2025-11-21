/**
 * ゲーム関連マスターデータを取得するフック
 * 静的ファイルから直接取得するため、loading不要で即座に利用可能
 */
import { useMemo } from 'react';
import { gameMasterData } from '@/lib/masterData';
import type { GameMasterData } from '@/lib/masterData/types';

/**
 * ゲーム関連マスターデータを取得するフック
 * 静的ファイルから直接取得されるため、loading状態やエラーは発生しない
 */
export function useGameMasterData() {
  // gamesにリレーションを追加した形で返す
  const data = useMemo(() => {
    return {
      ...gameMasterData,
      games: gameMasterData.games.map(game => ({
        ...game,
        ranks: gameMasterData.ranks.filter(r => r.gameId === game.id).sort((a, b) => a.order - b.order),
        roles: gameMasterData.roles.filter(r => r.gameId === game.id).sort((a, b) => a.displayOrder - b.displayOrder),
        modes: gameMasterData.modes.filter(m => m.gameId === game.id).sort((a, b) => a.displayOrder - b.displayOrder),
        styleTags: gameMasterData.styleTags.filter(st => st.gameId === game.id).sort((a, b) => a.order - b.order),
        maxMembersRules: gameMasterData.maxMembersRules.filter(mmr => mmr.gameId === game.id),
      })),
    } as GameMasterData & {
      games: (typeof gameMasterData.games[0] & {
        ranks: typeof gameMasterData.ranks;
        roles: typeof gameMasterData.roles;
        modes: typeof gameMasterData.modes;
        styleTags: typeof gameMasterData.styleTags;
        maxMembersRules: typeof gameMasterData.maxMembersRules;
      })[];
    };
  }, []);

  return {
    data,
    // 静的ファイルから直接取得するため、loadingは常にfalse
    loading: false,
    // エラーは発生しない
    error: null,
  };
}
