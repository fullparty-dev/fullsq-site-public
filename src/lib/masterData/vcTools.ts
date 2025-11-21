/**
 * VCツールマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { VcTool } from './types';

export const vcTools: VcTool[] = [
  {
    "id": "discord",
    "name": "Discord",
    "iconUrl": "/assets/icons/vc/discord.png"
  },
  {
    "id": "ps_party",
    "name": "PS Party",
    "iconUrl": "/assets/icons/vc/psparty.png"
  },
  {
    "id": "switch",
    "name": "Switch",
    "iconUrl": "/assets/icons/vc/switch.png"
  },
  {
    "id": "xbox_party",
    "name": "Xbox Party",
    "iconUrl": "/assets/icons/vc/xbox.png"
  },
  {
    "id": "in_game",
    "name": "ゲーム内",
    "iconUrl": "/assets/icons/vc/ingame.png"
  },
  {
    "id": "none",
    "name": "なし",
    "iconUrl": "/assets/icons/vc/other.png"
  }
];
