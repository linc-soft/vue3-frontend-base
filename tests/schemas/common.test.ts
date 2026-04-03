import { describe, it, expect } from 'vitest'
import { z } from 'zod'
import { ResultSchema, ResultWithDataSchema } from '@/schemas/common'

describe('ResultSchema', () => {
  // 2.2.1 テスト：ResultSchema は有効なデータ（code を含む）を受け入れる
  it('code を含む有効なデータを受け入れる', () => {
    const schema = ResultSchema(z.string())
    const validData = { code: 200, message: 'Success', data: 'test' }
    const result = schema.safeParse(validData)
    expect(result.success).toBe(true)
  })

  // 2.2.2 テスト：ResultSchema は code が欠けているデータを拒否する
  it('code が欠けているデータを拒否する', () => {
    const schema = ResultSchema(z.string())
    const invalidData = { message: 'Error', data: 'test' }
    const result = schema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })

  // 2.2.3 テスト：ResultSchema は message と data がオプションであることを許可する
  it('message と data がオプションであることを許可する', () => {
    const schema = ResultSchema(z.string())

    // code のみ
    const onlyCode = { code: 200 }
    expect(schema.safeParse(onlyCode).success).toBe(true)

    // code と message
    const withMessage = { code: 200, message: 'Success' }
    expect(schema.safeParse(withMessage).success).toBe(true)

    // code と data
    const withData = { code: 200, data: 'test' }
    expect(schema.safeParse(withData).success).toBe(true)
  })

  it('code が number 型でない場合は拒否する', () => {
    const schema = ResultSchema(z.string())
    const invalidData = { code: '200', message: 'Success' }
    const result = schema.safeParse(invalidData)
    expect(result.success).toBe(false)
  })
})

describe('ResultWithDataSchema', () => {
  // 2.2.4 テスト：ResultWithDataSchema は data が必須であることを要求する
  it('data が必須であることを要求する', () => {
    const schema = ResultWithDataSchema(z.string())

    // data がない場合は失敗
    const withoutData = { code: 200, message: 'Success' }
    expect(schema.safeParse(withoutData).success).toBe(false)

    // data がある場合は成功
    const withData = { code: 200, message: 'Success', data: 'test' }
    expect(schema.safeParse(withData).success).toBe(true)
  })

  it('data が指定されたスキーマに準拠していることを検証する', () => {
    const schema = ResultWithDataSchema(z.number())

    // 正しい型の data
    const validData = { code: 200, data: 123 }
    expect(schema.safeParse(validData).success).toBe(true)

    // 間違った型の data
    const invalidData = { code: 200, data: 'not a number' }
    expect(schema.safeParse(invalidData).success).toBe(false)
  })
})
