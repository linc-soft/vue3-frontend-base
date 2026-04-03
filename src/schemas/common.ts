import { z } from 'zod'

/**
 * 非空文字列のバリデーションヘルパー
 * 空文字列やスペースのみの文字列を拒否する
 *
 * @param message - バリデーションエラー時のメッセージ
 * @returns 非空文字列のスキーマ
 */
export const nonEmptyString = (message: string) =>
  z
    .string()
    .min(1, message)
    .refine((s) => s.trim().length > 0, { message })

/**
 * ビジネス統一レスポンスラッパーのスキーマ定義
 * code は必須、message と data はオプション（バックエンドの仕様に準拠）
 *
 * @param dataSchema - data フィールドのスキーマ
 * @returns code, message (optional), data (optional) を含むスキーマ
 */
export const ResultSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    code: z.number(),
    message: z.string().optional(),
    data: dataSchema.optional(),
  })

/**
 * data が必ず存在するエンドポイント向けの厳格版
 * ログインや照会など、必ずデータを返すAPIに使用する
 *
 * @param dataSchema - data フィールドのスキーマ（必須）
 * @returns code, message (optional), data (required) を含むスキーマ
 */
export const ResultWithDataSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    code: z.number(),
    message: z.string().optional(),
    data: dataSchema,
  })

/**
 * Result 型の定義
 * code は必須、message と data はオプション
 */
export type Result<T> = {
  code: number
  message?: string
  data?: T
}

/**
 * ResultWithData 型の定義
 * code は必須、message はオプション、data は必須
 */
export type ResultWithData<T> = {
  code: number
  message?: string
  data: T
}
