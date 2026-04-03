import * as fc from 'fast-check'
import type { LoginFormData, LoginResponse, UserInfo } from '@/schemas/auth'
import { UserInfoSchema } from '@/schemas/auth'

/**
 * 非空白文字列を生成する Arbitrary
 * minLength: 1 だけでは空白文字列（" "）が生成される可能性があるため、
 * trim() 後に長さが 1 以上であることを保証する
 */
const nonEmptyStringArb = (maxLength = 50): fc.Arbitrary<string> =>
  fc.string({ minLength: 1, maxLength }).filter((s) => s.trim().length > 0)

/**
 * Zod の email 検証を通過する email アドレスを生成する Arbitrary
 * fc.emailAddress() が生成する一部の email は Zod の .email() を通過しないため、
 * 検証を通過するものだけをフィルタリングする
 */
const validEmailArb = (): fc.Arbitrary<string> =>
  fc.emailAddress().filter((email) => {
    const result = UserInfoSchema.shape.email.safeParse(email)
    return result.success
  })

/**
 * ログインフォームデータの Arbitrary
 * 有効なデータのみを生成（username と password は非空白文字列）
 */
export const loginFormArb: fc.Arbitrary<LoginFormData> = fc.record({
  username: nonEmptyStringArb(50),
  password: nonEmptyStringArb(100),
})

/**
 * ユーザー情報の Arbitrary
 * スキーマの制約に準拠したデータを生成
 * - id: 正の整数
 * - username: 非空白文字列
 * - email: Zod の .email() 検証を通過する有効なメールアドレス形式
 * - phone: 任意の文字列
 */
export const userInfoArb: fc.Arbitrary<UserInfo> = fc.record({
  id: fc.integer({ min: 1 }),
  username: nonEmptyStringArb(50),
  email: validEmailArb(),
  phone: fc.string({ maxLength: 20 }),
})

/**
 * ログインレスポンスの Arbitrary
 * accessToken（非空白文字列）と userInfo を含む
 */
export const loginResponseArb: fc.Arbitrary<LoginResponse> = fc.record({
  accessToken: nonEmptyStringArb(200),
  userInfo: userInfoArb,
})
