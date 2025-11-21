import { z } from 'zod'

import { 
  sanitizedUserName, 
  sanitizedBio, 
  sanitizedDisplayId, 
  sanitizedGameId,
  sanitizedUrl 
} from '@/lib/sanitizer'

import { validateDisplayId } from './displayId'

// プロフィール用のURLバリデーション（blob URLも許可）
const profileUrlSchema = z.string().transform((val) => {
  // blob URLの場合はそのまま返す
  if (val.startsWith('blob:')) {
    return val;
  }
  
  // 通常のURLの場合は既存のサニタイザーを使用
  const sanitized = sanitizedUrl.parse(val);
  return sanitized;
}).optional();

// displayIDのバリデーション（※先に定義してから下で参照する）
export const displayIdSchema = z.string()
  .min(3, 'displayIDは3文字以上で入力してください')
  .max(20, 'displayIDは20文字以下で入力してください')
  .superRefine((value: string, ctx) => {
    const validation = validateDisplayId(value)
    if (!validation.isValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: validation.error || 'displayIDが無効です',
      })
    }
  })

// ログインフォームのバリデーション
export const loginSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(6, 'パスワードは6文字以上で入力してください'),
})

export type LoginFormData = z.infer<typeof loginSchema>

// サインアップフォームのバリデーション
export const signupSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(6, 'パスワードは6文字以上で入力してください'),
  confirmPassword: z.string(),
  // サーバ側で自動付与もするため、ここは optional にしておく
  displayID: displayIdSchema.optional(),
  name: z.string().min(2, '名前は2文字以上で入力してください').max(20, '名前は20文字以下で入力してください'),
  inviteCode: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'パスワードが一致しません',
  path: ['confirmPassword'],
})

export type SignupFormData = z.infer<typeof signupSchema>

// パスワードリセットフォームのバリデーション
export const resetPasswordSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
})

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

// プロフィール更新のバリデーション（サニタイゼーション付き）
export const profileUpdateSchema = z.object({
  displayID: sanitizedDisplayId.optional(),
  name: z.string()
    .min(2, '名前は2文字以上で入力してください')
    .max(100, '名前は100文字以下で入力してください')
    .transform(val => sanitizedUserName.parse(val)),
  bio: z.string()
    .max(150, '自己紹介は150文字以下で入力してください')
    .superRefine((value, ctx) => {
      const lineCount = value.replace(/\r\n/g, '\n').split('\n').length
      if (lineCount > 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: '自己紹介は4行以内で入力してください'
        })
      }
    })
    .transform(val => sanitizedBio.parse(val))
    .optional(),
  userDevice: z.string().nullable().optional(),
  avatarUrl: profileUrlSchema,
  bannerUrl: profileUrlSchema,
  clipUrl: profileUrlSchema,
})

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>

// ユーザー作成のバリデーション（サニタイゼーション付き）
export const userCreateSchema = z.object({
  displayID: z.string()
    .min(3, 'displayIDは3文字以上で入力してください')
    .max(20, 'displayIDは20文字以下で入力してください')
    .transform(val => sanitizedDisplayId.parse(val)),
  name: z.string()
    .min(2, '名前は2文字以上で入力してください')
    .max(100, '名前は100文字以下で入力してください')
    .transform(val => sanitizedUserName.parse(val)),
})

export type UserCreateFormData = z.infer<typeof userCreateSchema>

// ゲームプロファイル更新のバリデーション（サニタイゼーション付き）
export const gameProfileSchema = z.object({
  ingameId: z.record(z.string(), z.string()
    .max(50, 'ゲーム内IDは50文字以下で入力してください')
    .transform(val => sanitizedGameId.parse(val))).optional(),
  vcId: z.record(z.string(), z.string()
    .max(50, 'VC IDは50文字以下で入力してください')
    .transform(val => sanitizedGameId.parse(val))).optional(),
})

export type GameProfileFormData = z.infer<typeof gameProfileSchema>

// 汎用的な検索クエリバリデーション
export const searchQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(10),
  offset: z.coerce.number().min(0).default(0),
  search: z.string().max(100, '検索文字列は100文字以下で入力してください').optional().default(''),
})

export type SearchQueryData = z.infer<typeof searchQuerySchema>

// displayID チェック用のバリデーション
export const displayIdCheckSchema = z.object({
  displayID: displayIdSchema,
})

export type DisplayIdCheckData = z.infer<typeof displayIdCheckSchema>

