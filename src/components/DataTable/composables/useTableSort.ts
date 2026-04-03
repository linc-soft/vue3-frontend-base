import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type { SortState } from '@/schemas/table'
import { getNestedValue } from '../utils/dataTransform'

/**
 * テーブルのソート状態とロジックを管理する Composable
 */
export function useTableSort<T extends Record<string, unknown>>(options: {
  data: Ref<T[]>
  frontendSort: Ref<boolean>
}): {
  /** 現在のソート状態 */
  sortState: Ref<SortState>
  /** ソート済みデータ（フロントエンドモード時） */
  sortedData: ComputedRef<T[]>
  /** ソート状態を切り替える */
  toggleSort: (prop: string) => void
  /** ソート状態をリセットする */
  resetSort: () => void
} {
  const { data, frontendSort } = options

  // ソート状態の初期化
  const sortState = ref<SortState>({
    prop: undefined,
    order: null,
  })

  /**
   * ソート状態を切り替える
   * 無ソート → asc → desc → 無ソート のサイクル
   */
  function toggleSort(prop: string): void {
    if (sortState.value.prop === prop) {
      // 同じ列で切り替え
      if (sortState.value.order === 'asc') {
        sortState.value.order = 'desc'
      } else if (sortState.value.order === 'desc') {
        sortState.value.order = null
        sortState.value.prop = undefined
      } else {
        sortState.value.order = 'asc'
      }
    } else {
      // 別の列を選択
      sortState.value.prop = prop
      sortState.value.order = 'asc'
    }
  }

  /**
   * ソート状態をリセット
   */
  function resetSort(): void {
    sortState.value = {
      prop: undefined,
      order: null,
    }
  }

  /**
   * ソート済みデータ（フロントエンドモード時）
   */
  const sortedData = computed(() => {
    if (
      !frontendSort.value ||
      !sortState.value.prop ||
      !sortState.value.order
    ) {
      return data.value
    }

    const { prop, order } = sortState.value
    const sorted = [...data.value]

    sorted.sort((a, b) => {
      const aValue = getNestedValue(a as Record<string, unknown>, prop)
      const bValue = getNestedValue(b as Record<string, unknown>, prop)

      // null/undefined の処理
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return order === 'asc' ? 1 : -1
      if (bValue == null) return order === 'asc' ? -1 : 1

      // 数値の比較
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return order === 'asc' ? aValue - bValue : bValue - aValue
      }

      // 日付の比較
      const aDate = new Date(aValue as string | number)
      const bDate = new Date(bValue as string | number)
      if (!isNaN(aDate.getTime()) && !isNaN(bDate.getTime())) {
        return order === 'asc'
          ? aDate.getTime() - bDate.getTime()
          : bDate.getTime() - aDate.getTime()
      }

      // 文字列の比較
      const aStr = String(aValue).toLowerCase()
      const bStr = String(bValue).toLowerCase()
      if (order === 'asc') {
        return aStr.localeCompare(bStr, 'ja')
      } else {
        return bStr.localeCompare(aStr, 'ja')
      }
    })

    return sorted
  })

  return {
    sortState,
    sortedData,
    toggleSort,
    resetSort,
  }
}
