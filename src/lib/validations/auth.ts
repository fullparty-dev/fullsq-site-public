import { z } from 'zod'
import { validateDisplayId } from '../validation/displayId'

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

// プロフィール更新のバリデーション
export const profileUpdateSchema = z.object({
  displayID: displayIdSchema.optional(),
  name: z.string().min(2, '名前は2文字以上で入力してください').max(20, '名前は20文字以下で入力してください'),
  bio: z.string().max(200, '自己紹介は200文字以下で入力してください').optional(),
  devices: z.array(z.string()).optional(),
})

export type ProfileUpdateFormData = z.infer<typeof profileUpdateSchema>