import type { Party, User } from '@/types/schema';

// モックユーザーデータ
export const mockUsers: User[] = [
  {
    id: 'user1',
    displayID: 'task123',
    name: 'タスク',
    avatarUrl: undefined,
    devices: ['pc'],
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
    createdBy: 'email',
    termsAcceptedAt: '2024-01-01T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'TASK001',
  },
  {
    id: 'user2',
    displayID: 'alice456',
    name: 'アリス',
    avatarUrl: undefined,
    devices: ['ps'],
    createdAt: '2024-01-02T00:00:00Z',
    updatedAt: '2024-01-02T00:00:00Z',
    createdBy: 'discord',
    termsAcceptedAt: '2024-01-02T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'ALICE002',
  },
  {
    id: 'user3',
    displayID: 'bob789',
    name: 'ボブ',
    avatarUrl: undefined,
    devices: ['switch'],
    createdAt: '2024-01-03T00:00:00Z',
    updatedAt: '2024-01-03T00:00:00Z',
    createdBy: 'google',
    termsAcceptedAt: '2024-01-03T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'BOB003',
  },
  {
    id: 'user4',
    displayID: 'charlie101',
    name: 'チャーリー',
    avatarUrl: undefined,
    devices: ['xbox'],
    createdAt: '2024-01-04T00:00:00Z',
    updatedAt: '2024-01-04T00:00:00Z',
    createdBy: 'email',
    termsAcceptedAt: '2024-01-04T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'CHARLIE004',
  },
  {
    id: 'user5',
    displayID: 'david202',
    name: 'デイビッド',
    avatarUrl: undefined,
    devices: ['pc'],
    createdAt: '2024-01-05T00:00:00Z',
    updatedAt: '2024-01-05T00:00:00Z',
    createdBy: 'email',
    termsAcceptedAt: '2024-01-05T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'DAVID005',
  },
  {
    id: 'user6',
    displayID: 'emily303',
    name: 'エミリー',
    avatarUrl: undefined,
    devices: ['ps'],
    createdAt: '2024-01-06T00:00:00Z',
    updatedAt: '2024-01-06T00:00:00Z',
    createdBy: 'discord',
    termsAcceptedAt: '2024-01-06T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'EMILY006',
  },
  {
    id: 'user7',
    displayID: 'frank404',
    name: 'フランク',
    avatarUrl: undefined,
    devices: ['xbox'],
    createdAt: '2024-01-07T00:00:00Z',
    updatedAt: '2024-01-07T00:00:00Z',
    createdBy: 'google',
    termsAcceptedAt: '2024-01-07T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'FRANK007',
  },
  {
    id: 'user8',
    displayID: 'grace505',
    name: 'グレース',
    avatarUrl: undefined,
    devices: ['pc'],
    createdAt: '2024-01-08T00:00:00Z',
    updatedAt: '2024-01-08T00:00:00Z',
    createdBy: 'email',
    termsAcceptedAt: '2024-01-08T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'GRACE008',
  },
  {
    id: 'user9',
    displayID: 'henry606',
    name: 'ヘンリー',
    avatarUrl: undefined,
    devices: ['ps'],
    createdAt: '2024-01-09T00:00:00Z',
    updatedAt: '2024-01-09T00:00:00Z',
    createdBy: 'discord',
    termsAcceptedAt: '2024-01-09T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'HENRY009',
  },
  {
    id: 'user10',
    displayID: 'isabella707',
    name: 'イザベラ',
    avatarUrl: undefined,
    devices: ['xbox'],
    createdAt: '2024-01-10T00:00:00Z',
    updatedAt: '2024-01-10T00:00:00Z',
    createdBy: 'google',
    termsAcceptedAt: '2024-01-10T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'ISABELLA010',
  },
  {
    id: 'user11',
    displayID: 'jack808',
    name: 'ジャック',
    avatarUrl: undefined,
    devices: ['switch'],
    createdAt: '2024-01-11T00:00:00Z',
    updatedAt: '2024-01-11T00:00:00Z',
    createdBy: 'email',
    termsAcceptedAt: '2024-01-11T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'JACK011',
  },
  {
    id: 'user12',
    displayID: 'kate909',
    name: 'ケイト',
    avatarUrl: undefined,
    devices: ['pc'],
    createdAt: '2024-01-12T00:00:00Z',
    updatedAt: '2024-01-12T00:00:00Z',
    createdBy: 'discord',
    termsAcceptedAt: '2024-01-12T00:00:00Z',
    isFirstLoginComplete: true,
    inviteCode: 'KATE012',
  },
];

// 現実的な時間を生成するヘルパー関数
const generateRealisticTime = (hoursFromNow: number, minuteOffset: number = 0): string => {
  const now = new Date();
  const targetTime = new Date(now.getTime() + hoursFromNow * 60 * 60 * 1000 + minuteOffset * 60 * 1000);
  
  // 15分刻みに調整
  const minutes = Math.floor(targetTime.getMinutes() / 15) * 15;
  targetTime.setMinutes(minutes, 0, 0);
  
  return targetTime.toISOString();
};

// モックパーティデータ
export const mockParties: Party[] = [
  {
    id: 'party1',
    hostId: 'user1',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: generateRealisticTime(2), // 2時間後
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user1', 'user2'],
    acceptedDevices: ['pc', 'ps'],
    rankRange: ['Gold', 'Platinum'],
    vcTool: 'DISCORD',
    message: 'ランクマッチで一緒にプレイしましょう！コミュニケーション重視で楽しくやりましょう。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s',
    roles: [
      { role: 'igl', max: 1 },
      { role: 'entry', max: 1 },
      { role: 'cover', max: 1 }
    ]
  },
  {
    id: 'party2',
    hostId: 'user3',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: generateRealisticTime(0, 30), // 30分後
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user3'],
    acceptedDevices: ['switch', 'pc'],
    vcTool: 'NONE',
    message: 'カジュアルで気軽にプレイしましょう！初心者も大歓迎です。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: 'any'
  },
  {
    id: 'party3',
    hostId: 'user4',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: generateRealisticTime(1), // 1時間後
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user4', 'user5', 'user6'], // 自分は参加していない満員の部屋
    acceptedDevices: ['pc'],
    rankRange: ['Diamond'],
    vcTool: 'DISCORD',
    message: 'ダイヤモンドランクで一緒にプレイしましょう！戦略的なプレイを心がけています。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: true,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s',
    roles: [
      { role: 'igl', max: 1 },
      { role: 'entry', max: 2 }
    ]
  },
  {
    id: 'party4',
    hostId: 'user9',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: generateRealisticTime(0, 5), // 5分後（今すぐ扱い）
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user9'],
    acceptedDevices: ['ps', 'pc'],
    vcTool: 'IN_GAME',
    message: '今すぐプレイしましょう！PS Partyでボイスチャットします。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: '10s'
  },
  {
    id: 'party5',
    hostId: 'user7',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: generateRealisticTime(3), // 3時間後
    requireFull: true,
    maxMembers: 2, // 二人で最大になる部屋
    memberIds: ['user7', 'user8'],
    acceptedDevices: ['xbox', 'pc'],
    rankRange: ['Silver', 'Gold'],
    vcTool: 'DISCORD',
    message: 'シルバー〜ゴールドランクで一緒にプレイしましょう！ランクアップ目指して頑張りましょう！',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: true,
    status: 'OPEN',
    isRated: false,
    playStyle: 'antimove',
    ageStance: '30s'
  },
  {
    id: 'party6',
    hostId: 'user10',
    gameTitle: 'apex',
    type: 'OTHER',
    startAt: generateRealisticTime(0, 45), // 45分後
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user10'],
    acceptedDevices: ['pc'],
    vcTool: 'NONE',
    message: 'アリーナモードで遊びましょう！短時間で楽しめます。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'hide',
    ageStance: 'any'
  },
  {
    id: 'party7',
    hostId: 'user11',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: generateRealisticTime(4), // 4時間後
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user11'],
    acceptedDevices: ['ps', 'pc'],
    rankRange: ['Platinum', 'Diamond'],
    vcTool: 'IN_GAME',
    message: 'プラチナ〜ダイヤモンドランクで一緒にプレイしましょう！上級者向けです。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s'
  },
  {
    id: 'party8',
    hostId: 'user12',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: generateRealisticTime(1, 30), // 1時間30分後
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user12'],
    acceptedDevices: ['pc', 'switch'],
    vcTool: 'NONE',
    message: 'カジュアルで楽しくプレイしましょう！Switchでも参加できます。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: '10s'
  },
  {
    id: 'party9',
    hostId: 'user1',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: generateRealisticTime(0, 2), // 2分後（今すぐ扱い）
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user1'],
    acceptedDevices: ['pc'],
    vcTool: 'DISCORD',
    message: '今すぐランクマッチ始めましょう！急いでます！',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s'
  },
  {
    id: 'party10',
    hostId: 'user2',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: generateRealisticTime(0, -1), // 1分前（今すぐ扱い）
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user2'],
    acceptedDevices: ['ps', 'pc'],
    vcTool: 'IN_GAME',
    message: '今ロビーで待ってます！すぐ始めましょう。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: 'any'
  },
  {
    id: 'party11',
    hostId: 'user3',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: (() => {
      // 今から次の15:00を計算（今日15:00を過ぎている場合は明日）
      const now = new Date();
      const today15 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 0);
      if (today15.getTime() <= now.getTime()) {
        // 今日の15:00を過ぎている場合は明日の15:00
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 15, 0).toISOString();
      } else {
        return today15.toISOString();
      }
    })(),
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user3'],
    acceptedDevices: ['pc'],
    vcTool: 'DISCORD',
    message: '15:00ピッタリ開始！時間厳守でお願いします。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s'
  },
  {
    id: 'party12',
    hostId: 'user4',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: (() => {
      const now = new Date();
      const today1515 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 15);
      if (today1515.getTime() <= now.getTime()) {
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 15, 15).toISOString();
      } else {
        return today1515.toISOString();
      }
    })(),
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user4'],
    acceptedDevices: ['ps', 'switch'],
    vcTool: 'NONE',
    message: '15:15から始めましょう！',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: 'any'
  },
  {
    id: 'party13',
    hostId: 'user5',
    gameTitle: 'apex',
    type: 'RANK',
    startAt: (() => {
      const now = new Date();
      const today1530 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 30);
      if (today1530.getTime() <= now.getTime()) {
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 15, 30).toISOString();
      } else {
        return today1530.toISOString();
      }
    })(),
    requireFull: true,
    maxMembers: 3,
    memberIds: ['user5'],
    acceptedDevices: ['pc'],
    vcTool: 'DISCORD',
    message: '15:30開始！ランクマッチで真剣にやりましょう。',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'killmove',
    ageStance: '20s'
  },
  {
    id: 'party14',
    hostId: 'user6',
    gameTitle: 'apex',
    type: 'CASUAL',
    startAt: (() => {
      const now = new Date();
      const today16 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 0);
      if (today16.getTime() <= now.getTime()) {
        return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 16, 0).toISOString();
      } else {
        return today16.toISOString();
      }
    })(),
    requireFull: false,
    maxMembers: 3,
    memberIds: ['user6'],
    acceptedDevices: ['pc', 'ps'],
    vcTool: 'IN_GAME',
    message: '16:00からカジュアルで楽しみましょう！',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isFullConfirmed: false,
    status: 'OPEN',
    isRated: false,
    playStyle: 'enjoy',
    ageStance: 'any'
  }
];
