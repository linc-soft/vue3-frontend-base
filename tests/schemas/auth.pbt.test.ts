import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import {
  LoginFormSchema,
  UserInfoSchema,
  LoginResponseSchema,
} from '@/schemas/auth'
import {
  loginFormArb,
  userInfoArb,
  loginResponseArb,
} from '../arbitraries/auth'

describe('Auth Schema Property-Based Tests', () => {
  // 4.2.1 プロパティテスト：loginFormArb が生成したデータは LoginFormSchema を通過する
  it('loginFormArb で生成されたデータは常に LoginFormSchema を通過する', () => {
    fc.assert(
      fc.property(loginFormArb, (formData) => {
        const result = LoginFormSchema.safeParse(formData)
        return result.success
      }),
      { numRuns: 100 }, // 最低 100 回の反復テスト
    )
  })

  // 4.2.2 プロパティテスト：userInfoArb が生成したデータは UserInfoSchema を通過する
  it('userInfoArb で生成されたデータは常に UserInfoSchema を通過する', () => {
    fc.assert(
      fc.property(userInfoArb, (userInfo) => {
        const result = UserInfoSchema.safeParse(userInfo)
        return result.success
      }),
      { numRuns: 100 },
    )
  })

  // 4.2.3 プロパティテスト：loginResponseArb が生成したデータは LoginResponseSchema を通過する
  it('loginResponseArb で生成されたデータは常に LoginResponseSchema を通過する', () => {
    fc.assert(
      fc.property(loginResponseArb, (response) => {
        const result = LoginResponseSchema.safeParse(response)
        return result.success
      }),
      { numRuns: 100 },
    )
  })

  // 追加のプロパティテスト：空文字列は常に失敗する
  it('空の username は常に LoginFormSchema を通過しない', () => {
    fc.assert(
      fc.property(fc.string(), (password) => {
        const result = LoginFormSchema.safeParse({ username: '', password })
        return !result.success
      }),
      { numRuns: 100 },
    )
  })

  it('空の password は常に LoginFormSchema を通過しない', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (username) => {
        const result = LoginFormSchema.safeParse({ username, password: '' })
        return !result.success
      }),
      { numRuns: 100 },
    )
  })

  // 追加のプロパティテスト：無効な id は常に失敗する
  it('非正整数の id は常に UserInfoSchema を通過しない', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ max: 0 }), // ゼロまたは負の整数
          fc.double({ min: 0.1, max: 0.9 }), // 小数
        ),
        fc.string({ minLength: 1 }),
        fc.emailAddress(),
        fc.string(),
        (invalidId, username, email, phone) => {
          const result = UserInfoSchema.safeParse({
            id: invalidId,
            username,
            email,
            phone,
          })
          return !result.success
        },
      ),
      { numRuns: 100 },
    )
  })
})
