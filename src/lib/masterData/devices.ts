/**
 * デバイスマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Device } from './types';

export const devices: Device[] = [
  {
    "id": "pc",
    "name": "PC",
    "iconUrl": "/assets/icons/devices/PC.png"
  },
  {
    "id": "ps",
    "name": "PS",
    "iconUrl": "/assets/icons/devices/PS.png"
  },
  {
    "id": "switch",
    "name": "Switch",
    "iconUrl": "/assets/icons/devices/Switch.png"
  },
  {
    "id": "xbox",
    "name": "Xbox",
    "iconUrl": "/assets/icons/devices/Xbox.png"
  }
];
