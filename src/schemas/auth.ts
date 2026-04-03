import { z } from 'zod'
import { nonEmptyString } from './common'

/**
 * ログインリクエストのスキーマ
 * ユーザー名とパスワードの検証ルールを定義（空白文字列を拒否）
 */
export const LoginRequestSchema = z.object({
  username: nonEmptyString('用户名不能为空'),
  password: nonEmptyString('密码不能为空'),
})

/**
 * ユーザー情報のスキーマ
 * バックエンドから返されるユーザーデータの構造を定義
 */
export const UserInfoSchema = z.object({
  id: z.number().int().positive(),
  username: nonEmptyString('用户名不能为空'),
  email: z.email('邮箱格式不正确'),
  phone: z.string(),
})

/**
 * ログインレスポンスのスキーマ
 * アクセストークンとユーザー情報を含む
 */
export const LoginResponseSchema = z.object({
  accessToken: nonEmptyString('访问令牌不能为空'),
  userInfo: UserInfoSchema,
})

/**
 * ログインフォームのスキーマ
 * UI バリデーション用（リクエストスキーマと同じ構造）
 */
export const LoginFormSchema = LoginRequestSchema

// TypeScript 型の派生
export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type UserInfo = z.infer<typeof UserInfoSchema>
export type LoginResponse = z.infer<typeof LoginResponseSchema>
export type LoginFormData = z.infer<typeof LoginFormSchema>
