import { computed, type ComputedRef, type Ref } from 'vue'
import type { TableColumnConfig } from '@/schemas/table'
import { applyEnumMap, applyFormat, getNestedValue } from '../utils/dataTransform'

/**
 * テーブルデータの変換・フォーマット処理を管理する Composable
 */
export function useTableData<T extends Record<string, unknown>>(options: {
  data: Ref<T[]>
  columns: Ref<TableColumnConfig[]>
}): {
  /** 変換済みデータ（enumMap・format 適用後） */
  processedData: ComputedRef<T[]>
  /** 指定フィールドの値を取得（ネストフィールド対応） */
  getFieldValue: (row: T, prop: string) => unknown
  /** 指定フィールドの表示値を取得（enumMap・format 適用後） */
  getDisplayValue: (row: T, column: TableColumnConfig) => string
} {
  const { data, columns } = options

  /**
   * フィールドの値を取得する
   */
  function getFieldValue(row: T, prop: string): unknown {
    return getNestedValue(row as Record<string, unknown>, prop)
  }

  /**
   * 表示値を取得する（enumMap・format を適用）
   */
  function getDisplayValue(row: T, column: TableColumnConfig): string {
    if (!column.prop) return ''

    let value = getFieldValue(row, column.prop)

    // enumMap を適用
    if (column.enumMap && value !== null && value !== undefined) {
      return applyEnumMap(value, column.enumMap)
    }

    // フォーマットを適用
    if (column.format && value !== null && value !== undefined) {
      return applyFormat(value, column.format)
    }

    return value === null || value === undefined ? '' : String(value)
  }

  // 処理済みデータ（現在は元データと同じ、拡張可能）
  const processedData = computed(() => data.value)

  return {
    processedData,
    getFieldValue,
    getDisplayValue,
  }
}
