/* ----------------------------- 定数定義 ----------------------------- */
export const ACCOUNT_STATUS = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  BANNED: 'banned'
} as const;

export const PARTY_STATUS = {
  OPEN: 'open',
  CLOSED: 'closed',
  CANCELLED: 'cancelled'
} as const;

export const PLAN_TYPE = {
  FREE: 'free',
  EX: 'ex',
  PRO: 'pro'
} as const;

export const USER_ROLE = {
  USER: 'user',
  MOD: 'mod',
  ADMIN: 'admin'
} as const;

export const RELATION_TYPE = {
  FRIEND: 'friend',
  BLOCKED: 'blocked',
  PENDING_SENT: 'pending_sent',
  PENDING_RECEIVED: 'pending_received'
} as const;

export const PARTY_TYPE = {
  CASUAL: 'casual',
  RANK: 'rank',
  OTHER: 'other'
} as const;

export const DEVICE = {
  PC: 'PC',
  PS5: 'PS5',
  XBOX: 'Xbox',
  SWITCH: 'Switch'
} as const;

export const VC_TOOL = {
  DISCORD: 'discord',
  LINE: 'line',
  IN_GAME: 'inGame',
  NONE: 'none'
} as const;

/* ----------------------------- 型定義 ----------------------------- */
export type AccountStatus = keyof typeof ACCOUNT_STATUS;
export type PartyStatus = keyof typeof PARTY_STATUS;
export type PlanType = keyof typeof PLAN_TYPE;
export type UserRole = keyof typeof USER_ROLE;
export type RelationType = keyof typeof RELATION_TYPE;
export type PartyType = keyof typeof PARTY_TYPE;
export type Device = keyof typeof DEVICE;
export type VcTool = keyof typeof VC_TOOL; 