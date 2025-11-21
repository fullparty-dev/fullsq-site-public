/**
 * ゲーム関連マスターデータのエクスポート
 * 静的ファイルからデータを取得
 */
import { devices } from './devices';
import { vcTools } from './vcTools';
import { games } from './games';
import { ranks } from './ranks';
import { roles } from './roles';
import { modes } from './modes';
import { maxMembersRules } from './maxMembersRules';
import { styleTags } from './styleTags';
import { ageGroups } from './ageGroups';
import type { GameMasterData } from './types';

export * from './types';

export const gameMasterData: GameMasterData = {
  devices,
  vcTools,
  games,
  ranks,
  roles,
  modes,
  maxMembersRules,
  styleTags,
  ageGroups,
};

