import { z } from 'zod'
import { ResultWithDataSchema } from './common'

/**
 * 列アラインメントのスキーマ
 */
export const AlignSchema = z.enum(['left', 'center', 'right'])

/**
 * 列固定位置のスキーマ
 */
export const FixedSchema = z.enum(['left', 'right'])

/**
 * フォーマットタイプのスキーマ
 */
export const FormatTypeSchema = z.enum([
  'date',
  'datetime',
  'currency',
  'number',
])

/**
 * フィルタタイプのスキーマ
 */
export const FilterTypeSchema = z.enum(['input', 'select', 'date'])

/**
 * 列設定のスキーマ
 * テーブル列の全設定をバリデーションする
 *
 * 列の一意識別子のフォールバックロジック: key → prop → slot
 * - key: 明示的な一意識別子（操作列など prop がない列に使用）
 * - prop: データフィールド名（通常のデータ列で使用）
 * - slot: スロット名（カスタムレンダリング列で使用）
 *
 * label はオプション（選択列・展開列など、タイトル不要な列がある）
 */
export const TableColumnSchema = z.object({
  /** 列の一意識別子（prop が空の場合の代替キー） */
  key: z.string().optional(),
  /** 列タイトル（オプション：選択列・展開列などはタイトル不要） */
  label: z.string().optional(),
  /** データフィールド名（ネストフィールド対応: "user.name"、操作列など不要な場合は省略可） */
  prop: z.string().optional(),
  /** 列幅（px） */
  width: z.number().int().positive().optional(),
  /** 最小列幅（px） */
  minWidth: z.number().int().positive().optional(),
  /** テキスト配置 */
  align: AlignSchema.optional(),
  /** ソート可能フラグ */
  sortable: z.boolean().optional(),
  /** 列固定位置 */
  fixed: FixedSchema.optional(),
  /** スロット名 */
  slot: z.string().optional(),
  /** フォーマットタイプ */
  format: FormatTypeSchema.optional(),
  /** 列挙マッピング（値 → 表示テキスト） */
  enumMap: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  /** 編集可能フラグ */
  editable: z.boolean().optional(),
  /** フィルタタイプ */
  filterType: FilterTypeSchema.optional(),
  /** フィルタ選択肢（select タイプ用） */
  filterOptions: z
    .array(
      z.object({
        label: z.string(),
        value: z.union([z.string(), z.number(), z.boolean()]),
      }),
    )
    .optional(),
  /** 列表示フラグ（デフォルト: true） */
  visible: z.boolean().optional(),
})

export type TableColumn = z.infer<typeof TableColumnSchema>

/**
 * TableColumn の拡張型（TypeScript interface）
 * Zod Schema でバリデーションできないコールバック関数を含む
 * 実際のコンポーネント内部ではこの型を使用する
 */
export interface TableColumnConfig extends TableColumn {
  /** セル結合：列スパン数を返すコールバック */
  colSpan?: (params: {
    row: Record<string, unknown>
    column: TableColumnConfig
    rowIndex: number
  }) => number
  /** セル結合：行スパン数を返すコールバック */
  rowSpan?: (params: {
    row: Record<string, unknown>
    column: TableColumnConfig
    rowIndex: number
  }) => number
}

/**
 * ソート方向のスキーマ
 */
export const SortOrderSchema = z.enum(['asc', 'desc'])

/**
 * ソート状態のスキーマ
 */
export const SortStateSchema = z.object({
  /** ソートフィールド */
  prop: z.string().optional(),
  /** ソート方向 */
  order: SortOrderSchema.nullable().optional(),
})

export type SortState = z.infer<typeof SortStateSchema>

/**
 * フィルタ状態のスキーマ
 */
export const FilterStateSchema = z.object({
  /** グローバル検索キーワード */
  keyword: z.string().optional(),
  /** フィールド別フィルタ条件 */
  filters: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown())]),
    )
    .optional(),
})

export type FilterState = z.infer<typeof FilterStateSchema>

/**
 * ページネーション状態のスキーマ
 */
export const PaginationStateSchema = z.object({
  /** 現在のページ番号（1始まり） */
  current: z.number().int().positive().default(1),
  /** 1ページあたりの表示件数 */
  pageSize: z.number().int().positive().max(100).default(10),
  /** 総レコード数 */
  total: z.number().int().nonnegative().default(0),
})

export type PaginationState = z.infer<typeof PaginationStateSchema>

/**
 * テーブルデータリクエストのスキーマ（API 用）
 */
export const TableDataRequestSchema = z.object({
  current: z.number().int().positive().default(1),
  pageSize: z.number().int().positive().max(100).default(10),
  prop: z.string().optional(),
  order: SortOrderSchema.nullable().optional(),
  keyword: z.string().optional(),
  filters: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.array(z.unknown())]),
    )
    .optional(),
})

export type TableDataRequest = z.infer<typeof TableDataRequestSchema>

/**
 * テーブルデータレスポンスのスキーマ（API 用）
 */
export const TableDataResponseSchema = z.object({
  /** データリスト */
  list: z.array(z.record(z.string(), z.unknown())),
  /** 総レコード数 */
  total: z.number().int().nonnegative(),
  /** 現在のページ番号 */
  current: z.number().int().positive(),
  /** 1ページあたりの表示件数 */
  pageSize: z.number().int().positive(),
})

export type TableDataResponse = z.infer<typeof TableDataResponseSchema>

/**
 * テーブル API レスポンスのスキーマ（統一レスポンスラッパー）
 */
export const TableApiResponseSchema = ResultWithDataSchema(
  TableDataResponseSchema,
)
export type TableApiResponse = z.infer<typeof TableApiResponseSchema>
