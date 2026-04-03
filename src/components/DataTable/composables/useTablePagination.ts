import { computed, ref, type ComputedRef, type Ref } from 'vue'
import type { PaginationState } from '@/schemas/table'

/**
 * テーブルのページネーション状態とロジックを管理する Composable
 */
export function useTablePagination<T>(options: {
  data: Ref<T[]>
  pagination: Ref<PaginationState | undefined>
  frontendPagination: Ref<boolean>
}): {
  /** 現在のページネーション状態 */
  paginationState: Ref<PaginationState>
  /** ページネーション済みデータ（フロントエンドモード時） */
  paginatedData: ComputedRef<T[]>
  /** 総ページ数 */
  totalPages: ComputedRef<number>
  /** ページ番号を変更する */
  goToPage: (page: number) => void
  /** ページサイズを変更する */
  changePageSize: (size: number) => void
} {
  const { data, pagination, frontendPagination } = options

  // ページネーション状態の初期化
  const paginationState = ref<PaginationState>({
    current: pagination?.value?.current ?? 1,
    pageSize: pagination?.value?.pageSize ?? 10,
    total: pagination?.value?.total ?? 0,
  })

  /**
   * ページ番号を変更
   */
  function goToPage(page: number): void {
    if (page < 1) return
    if (page > totalPages.value) return
    paginationState.value.current = page
  }

  /**
   * ページサイズを変更
   */
  function changePageSize(size: number): void {
    if (size < 1 || size > 100) return
    paginationState.value.pageSize = size
    // ページサイズ変更時は最初のページに戻す
    paginationState.value.current = 1
  }

  /**
   * 総ページ数を計算
   */
  const totalPages = computed(() => {
    const total = frontendPagination.value
      ? data.value.length
      : paginationState.value.total
    return Math.ceil(total / paginationState.value.pageSize)
  })

  /**
   * ページネーション済みデータ（フロントエンドモード時）
   */
  const paginatedData = computed(() => {
    if (!frontendPagination.value) {
      return data.value
    }

    const { current, pageSize } = paginationState.value
    const start = (current - 1) * pageSize
    const end = start + pageSize

    return data.value.slice(start, end)
  })

  return {
    paginationState,
    paginatedData,
    totalPages,
    goToPage,
    changePageSize,
  }
}
