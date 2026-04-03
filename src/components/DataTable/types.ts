import type { ComputedRef, InjectionKey, Ref, VNode } from 'vue'
import type {
  FilterState,
  PaginationState,
  SortState,
  TableColumnConfig,
} from '@/schemas/table'

/**
 * DataTable メインコンポーネントの Props 定義
 * ジェネリック T でデータ行の型を制約する
 */
export interface DataTableProps<T extends Record<string, unknown>> {
  /** テーブル列設定の配列 */
  columns: TableColumnConfig[]
  /** テーブルデータの配列 */
  data: T[]
  /** ローディング状態 */
  loading?: boolean
  /** ストライプ（縞模様）表示 */
  striped?: boolean
  /** ボーダー表示 */
  bordered?: boolean
  /** テーブルサイズ */
  size?: 'compact' | 'default' | 'comfortable'
  /** ページネーション設定（未指定時はページネーション非表示） */
  pagination?: PaginationState
  /** 行選択の有効化 */
  selection?: boolean
  /** 選択モード */
  selectionMode?: 'single' | 'multiple'
  /** 行展開の有効化 */
  expandable?: boolean
  /** フロントエンドソートモード（false の場合はイベントのみ発火） */
  frontendSort?: boolean
  /** フロントエンドフィルタモード（false の場合はイベントのみ発火） */
  frontendFilter?: boolean
  /** フロントエンドページネーションモード */
  frontendPagination?: boolean
  /** 仮想スクロール閾値（デフォルト: 1000） */
  virtualScrollThreshold?: number
  /** 行キーフィールド名（デフォルト: 'id'） */
  rowKey?: string
}

/**
 * DataTable が発火するイベント定義
 */
export interface DataTableEmits<T> {
  /** ソート状態変更 */
  'sort-change': [sort: SortState]
  /** フィルタ条件変更 */
  'filter-change': [filters: FilterState]
  /** ページ番号変更 */
  'page-change': [page: number]
  /** ページサイズ変更 */
  'page-size-change': [pageSize: number]
  /** 選択状態変更 */
  'selection-change': [selectedRows: T[]]
  /** 行クリック */
  'row-click': [row: T, index: number]
  /** 行ダブルクリック */
  'row-dblclick': [row: T, index: number]
  /** セル編集完了 */
  'cell-edit': [row: T, prop: string, value: unknown]
}

/**
 * DataTable のスロット定義
 * 本コンポーネントは render 関数をサポートせず、全てのカスタムレンダリングは slot で行う
 */
export interface DataTableSlots<T> {
  /** 動的列スロット（列の slot フィールドで指定） */
  [columnSlot: string]: (props: {
    row: T
    column: TableColumnConfig
    index: number
  }) => VNode[]
  /** 動的列ヘッダースロット（header-{slot名} で指定） */
  [headerSlot: `header-${string}`]: (props: {
    column: TableColumnConfig
  }) => VNode[]
  /** 行展開スロット */
  expand: (props: { row: T; index: number }) => VNode[]
  /** 空データスロット */
  empty: () => VNode[]
  /** ローディングスロット */
  loading: () => VNode[]
}

/**
 * DataTable コンテキスト（provide/inject で共有）
 */
export interface DataTableContext<T extends Record<string, unknown>> {
  /** 列設定 */
  columns: Ref<TableColumnConfig[]>
  /** 処理済みデータ */
  processedData: ComputedRef<T[]>
  /** ソート状態 */
  sortState: Ref<SortState>
  /** フィルタ状態 */
  filterState: Ref<FilterState>
  /** ページネーション状態 */
  paginationState: Ref<PaginationState>
  /** 選択状態 */
  selectedKeys: Ref<Set<string | number>>
  /** テーブルサイズ */
  size: Ref<'compact' | 'default' | 'comfortable'>
  /** ローディング状態 */
  loading: Ref<boolean>
  /** 各種操作メソッド */
  toggleSort: (prop: string) => void
  toggleRow: (row: T) => void
  toggleAll: () => void
  getDisplayValue: (row: T, column: TableColumnConfig) => string
}

/** provide/inject キー */
export const DATA_TABLE_INJECTION_KEY: InjectionKey<DataTableContext<any>> =
  Symbol('DataTableContext')

/**
 * エクスポート設定
 */
export interface ExportOptions {
  /** ファイル名（拡張子なし） */
  filename: string
  /** エクスポート形式 */
  format: 'csv' | 'excel'
  /** エクスポート対象の列設定 */
  columns: TableColumnConfig[]
  /** エクスポート対象のデータ */
  data: Record<string, unknown>[]
}

/**
 * 列可視性設定
 */
export interface ColumnVisibility {
  prop: string
  visible: boolean
  order: number
}
