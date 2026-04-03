import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { getNestedValue } from '../utils/dataTransform'

/**
 * テーブルの行選択状態を管理する Composable
 */
export function useTableSelection<T extends Record<string, unknown>>(options: {
  data: Ref<T[]>
  rowKey: Ref<string>
  selectionMode: Ref<'single' | 'multiple'>
}): {
  /** 選択された行のキー Set */
  selectedKeys: Ref<Set<string | number>>
  /** 選択された行データの配列 */
  selectedRows: ComputedRef<T[]>
  /** 全選択状態 */
  isAllSelected: ComputedRef<boolean>
  /** 部分選択状態（indeterminate） */
  isIndeterminate: ComputedRef<boolean>
  /** 行の選択状態を切り替える */
  toggleRow: (row: T) => void
  /** 全選択/全解除を切り替える */
  toggleAll: () => void
  /** 選択状態をリセットする */
  clearSelection: () => void
} {
  const { data, rowKey, selectionMode } = options

  // 選択状態の管理
  const selectedKeys = ref<Set<string | number>>(new Set())

  /**
   * 行キーを取得
   */
  function getRowKey(row: T): string | number {
    const key = getNestedValue(row as Record<string, unknown>, rowKey.value)
    if (key === undefined || key === null) {
      throw new Error(`行キー "${rowKey.value}" が見つかりません`)
    }
    return key as string | number
  }

  /**
   * 行の選択状態を切り替える
   */
  function toggleRow(row: T): void {
    const key = getRowKey(row)

    if (selectionMode.value === 'single') {
      // シングルセレクション
      if (selectedKeys.value.has(key)) {
        selectedKeys.value.delete(key)
      } else {
        selectedKeys.value.clear()
        selectedKeys.value.add(key)
      }
    } else {
      // マルチセレクション
      if (selectedKeys.value.has(key)) {
        selectedKeys.value.delete(key)
      } else {
        selectedKeys.value.add(key)
      }
    }
  }

  /**
   * 全選択/全解除を切り替える
   */
  function toggleAll(): void {
    if (isAllSelected.value) {
      // 全解除
      selectedKeys.value.clear()
    } else {
      // 全選択
      selectedKeys.value.clear()
      data.value.forEach((row) => {
        selectedKeys.value.add(getRowKey(row))
      })
    }
  }

  /**
   * 選択状態をリセット
   */
  function clearSelection(): void {
    selectedKeys.value.clear()
  }

  /**
   * 選択された行データの配列
   */
  const selectedRows = computed(() => {
    return data.value.filter((row) => {
      try {
        return selectedKeys.value.has(getRowKey(row))
      } catch {
        return false
      }
    })
  })

  /**
   * 全選択状態（全て選択されている）
   */
  const isAllSelected = computed(() => {
    return (
      data.value.length > 0 &&
      data.value.every((row) => {
        try {
          return selectedKeys.value.has(getRowKey(row))
        } catch {
          return false
        }
      })
    )
  })

  /**
   * 部分選択状態（一部だけ選択されている）
   */
  const isIndeterminate = computed(() => {
    return (
      selectedKeys.value.size > 0 &&
      selectedKeys.value.size < data.value.length
    )
  })

  return {
    selectedKeys,
    selectedRows,
    isAllSelected,
    isIndeterminate,
    toggleRow,
    toggleAll,
    clearSelection,
  }
}
