import { describe, it, expect } from 'vitest'
import {
  LoginRequestSchema,
  UserInfoSchema,
  LoginResponseSchema,
} from '@/schemas/auth'

describe('LoginRequestSchema', () => {
  // 3.2.1 テスト：LoginRequestSchema は有効なデータを受け入れる
  it('有効なログインリクエストデータを受け入れる', () => {
    const validData = {
      username: 'testuser',
      password: 'password123',
    }
    const result = LoginRequestSchema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  // 3.2.2 テスト：LoginRequestSchema は空の username を拒否する
  it('空の username を拒否する', () => {
    const invalidData = {
      username: '',
      password: 'password123',
    }
    const result = LoginRequestSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('用户名不能为空')
    }
  })

  // 3.2.3 テスト：LoginRequestSchema は空の password を拒否する
  it('空の password を拒否する', () => {
    const invalidData = {
      username: 'testuser',
      password: '',
    }
    const result = LoginRequestSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('密码不能为空')
    }
  })

  it('username と password の両方が空の場合は拒否する', () => {
    const invalidData = {
      username: '',
      password: '',
    }
    const result = LoginRequestSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })
})

describe('UserInfoSchema', () => {
  // 3.2.4 テスト：UserInfoSchema は有効なデータを受け入れる
  it('有効なユーザー情報データを受け入れる', () => {
    const validData = {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  // 3.2.5 テスト：UserInfoSchema は非正整数の id を拒否する
  it('負の id を拒否する', () => {
    const invalidData = {
      id: -1,
      username: 'testuser',
      email: 'test@example.com',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it('ゼロの id を拒否する', () => {
    const invalidData = {
      id: 0,
      username: 'testuser',
      email: 'test@example.com',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it('小数の id を拒否する', () => {
    const invalidData = {
      id: 1.5,
      username: 'testuser',
      email: 'test@example.com',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  // 3.2.6 テスト：UserInfoSchema は無効な email 形式を拒否する
  it('無効な email 形式を拒否する', () => {
    const invalidData = {
      id: 1,
      username: 'testuser',
      email: 'invalid-email',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it('@記号がない email を拒否する', () => {
    const invalidData = {
      id: 1,
      username: 'testuser',
      email: 'testexample.com',
      phone: '1234567890',
    }
    const result = UserInfoSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })
})

describe('LoginResponseSchema', () => {
  // 3.2.7 テスト：LoginResponseSchema は有効なデータを受け入れる
  it('有効なログインレスポンスデータを受け入れる', () => {
    const validData = {
      accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      userInfo: {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        phone: '1234567890',
      },
    }
    const result = LoginResponseSchema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  // 3.2.8 テスト：LoginResponseSchema は空の accessToken を拒否する
  it('空の accessToken を拒否する', () => {
    const invalidData = {
      accessToken: '',
      userInfo: {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        phone: '1234567890',
      },
    }
    const result = LoginResponseSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it('accessToken が欠けている場合は拒否する', () => {
    const invalidData = {
      userInfo: {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        phone: '1234567890',
      },
    }
    const result = LoginResponseSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  it('userInfo が無効な場合は拒否する', () => {
    const invalidData = {
      accessToken: 'valid-token',
      userInfo: {
        id: -1, // 無効な id
        username: 'testuser',
        email: 'test@example.com',
        phone: '1234567890',
      },
    }
    const result = LoginResponseSchema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })
})
