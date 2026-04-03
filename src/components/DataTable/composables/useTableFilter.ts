import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type { FilterState, TableColumnConfig } from '@/schemas/table'
import { getNestedValue } from '../utils/dataTransform'

/**
 * テーブルのフィルタ状態とロジックを管理する Composable
 */
export function useTableFilter<T extends Record<string, unknown>>(options: {
  data: Ref<T[]>
  columns: Ref<TableColumnConfig[]>
  frontendFilter: Ref<boolean>
}): {
  /** 現在のフィルタ状態 */
  filterState: Ref<FilterState>
  /** フィルタ済みデータ（フロントエンドモード時） */
  filteredData: ComputedRef<T[]>
  /** フィルタ条件を更新する */
  updateFilter: (prop: string, value: unknown) => void
  /** グローバル検索キーワードを設定する */
  setKeyword: (keyword: string) => void
  /** フィルタ条件をリセットする */
  resetFilter: () => void
} {
  const { data, columns, frontendFilter } = options

  // フィルタ状態の初期化
  const filterState = ref<FilterState>({
    keyword: '',
    filters: {},
  })

  /**
   * フィルタ条件を更新
   */
  function updateFilter(prop: string, value: unknown): void {
    if (!filterState.value.filters) {
      filterState.value.filters = {}
    }
    if (value === undefined || value === null || value === '') {
      delete filterState.value.filters[prop]
    } else {
      filterState.value.filters[prop] = value
    }
  }

  /**
   * グローバル検索キーワードを設定
   */
  function setKeyword(keyword: string): void {
    filterState.value.keyword = keyword
  }

  /**
   * フィルタ条件をリセット
   */
  function resetFilter(): void {
    filterState.value = {
      keyword: '',
      filters: {},
    }
  }

  /**
   * フィルタ済みデータ（フロントエンドモード時）
   */
  const filteredData = computed(() => {
    if (!frontendFilter.value) {
      return data.value
    }

    return data.value.filter((row) => {
      // フィールド別フィルタチェック
      if (filterState.value.filters) {
        for (const [prop, filterValue] of Object.entries(
          filterState.value.filters,
        )) {
          const rowValue = getNestedValue(
            row as Record<string, unknown>,
            prop,
          )
          if (!matchesFilter(rowValue, filterValue)) {
            return false
          }
        }
      }

      // グローバル検索キーワードチェック
      if (filterState.value.keyword) {
        const keyword = filterState.value.keyword.toLowerCase()
        const matched = columns.value.some((col) => {
          if (!col.prop) return false
          const value = getNestedValue(
            row as Record<string, unknown>,
            col.prop,
          )
          return String(value).toLowerCase().includes(keyword)
        })
        if (!matched) return false
      }

      return true
    })
  })

  /**
   * フィルタ値との一致を判定
   */
  function matchesFilter(rowValue: unknown, filterValue: unknown): boolean {
    if (filterValue === undefined || filterValue === null) return true

    // 配列の場合：いずれか一つにマッチすれば true
    if (Array.isArray(filterValue)) {
      return filterValue.some((fv) => rowValue === fv || String(rowValue) === String(fv))
    }

    // 文字列の場合：部分一致
    if (typeof filterValue === 'string') {
      return String(rowValue).toLowerCase().includes(filterValue.toLowerCase())
    }

    // その他：完全一致
    return rowValue === filterValue || String(rowValue) === String(filterValue)
  }

  return {
    filterState,
    filteredData,
    updateFilter,
    setKeyword,
    resetFilter,
  }
}
