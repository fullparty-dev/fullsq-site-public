import { z } from 'zod'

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
}).refine((data) => data.password === data.confirmPassword, {
  message: "パスワードが一致しません",
  path: ["confirmPassword"],
})

export type SignupFormData = z.infer<typeof signupSchema>

// パスワードリセットフォームのバリデーション
export const resetPasswordSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
})

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema> 