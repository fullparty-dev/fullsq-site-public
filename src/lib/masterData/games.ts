/**
 * ゲームマスターデータ
 * ゲーム関連マスターデータとして静的ファイル化
 */
import type { Game } from './types';

export const games: Game[] = [
  {
    "id": "Apex",
    "name": "Apex Legends",
    "short": "Apex",
    "iconUrl": "/assets/icons/games/apex.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": false
  },
  {
    "id": "bf",
    "name": "Battlefield",
    "short": "BF",
    "iconUrl": "/assets/icons/games/bf.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "cod",
    "name": "Call of Duty",
    "short": "CoD",
    "iconUrl": "/assets/icons/games/cod.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "csgo2",
    "name": "CS:GO 2",
    "short": "CS2",
    "iconUrl": "/assets/icons/games/csgo2.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "fortnite",
    "name": "Fortnite",
    "short": "FN",
    "iconUrl": "/assets/icons/games/fortnite.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "marvelrivals",
    "name": "Marvel Rivals",
    "short": "MR",
    "iconUrl": "/assets/icons/games/marvelrivals.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "OW2",
    "name": "Overwatch 2",
    "short": "OW2",
    "iconUrl": "/assets/icons/games/ow2.png",
    "requiresRoles": true,
    "roleIconType": null,
    "isDevelopment": false
  },
  {
    "id": "r6s",
    "name": "Rainbow Six Siege",
    "short": "R6S",
    "iconUrl": "/assets/icons/games/r6s.png",
    "requiresRoles": false,
    "roleIconType": null,
    "isDevelopment": true
  },
  {
    "id": "VALO",
    "name": "VALORANT",
    "short": "VALO",
    "iconUrl": "/assets/icons/games/valorant.png",
    "requiresRoles": true,
    "roleIconType": "valorant",
    "isDevelopment": false
  }
];
