/**
 * 年齢スタンスマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { AgeGroup } from './types';

export const ageGroups: AgeGroup[] = [
  {
    "id": "10s",
    "name": "10代歓迎"
  },
  {
    "id": "20s",
    "name": "20代歓迎"
  },
  {
    "id": "30s",
    "name": "30代以上歓迎"
  },
  {
    "id": "any",
    "name": "誰でも歓迎"
  }
];
