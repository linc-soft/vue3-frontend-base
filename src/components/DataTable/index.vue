<template>
  <div class="w-full">
    <!-- ローディング状態 -->
    <div
      v-if="loading"
      class="flex h-96 items-center justify-center rounded-md border border-input bg-muted/20"
    >
      <slot name="loading">
        <div class="text-center">
          <div class="h-8 w-8 animate-spin rounded-full border-4 border-input border-t-primary" />
          <p class="mt-2 text-sm text-muted-foreground">読込中...</p>
        </div>
      </slot>
    </div>

    <!-- テーブル -->
    <div v-else class="w-full">
      <!-- テーブルコンテナ -->
      <div class="rounded-md border border-input overflow-x-auto">
        <table class="w-full border-collapse text-sm">
          <!-- テーブルヘッダー -->
          <TableHeader />

          <!-- テーブルボディ -->
          <TableBody
            :data="paginatedData"
            :expandable="expandable"
            @row-click="emit('row-click', $event[0], $event[1])"
            @row-dblclick="emit('row-dblclick', $event[0], $event[1])"
            @cell-edit="emit('cell-edit', $event[0], $event[1], $event[2])"
          />

          <!-- テーブルフッター -->
          <TableFooter />
        </table>
      </div>

      <!-- ページネーション -->
      <TablePagination v-if="pagination" />
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import { computed, onMounted, provide, ref, watch } from 'vue'
import type {
  FilterState,
  PaginationState,
  SortState,
  TableColumnConfig,
} from '@/schemas/table'
import {
  useTableData,
  useTableFilter,
  useTablePagination,
  useTableSelection,
  useTableSort,
} from './composables'
import TableBody from './core/TableBody.vue'
import TableFooter from './core/TableFooter.vue'
import TableHeader from './core/TableHeader.vue'
import TablePagination from './core/TablePagination.vue'
import type { DataTableContext, DataTableEmits, DataTableProps } from './types'
import { DATA_TABLE_INJECTION_KEY } from './types'

/**
 * DataTable メインコンポーネント
 *
 * 企業向けの高機能なデータテーブルコンポーネント。
 * 以下の機能をサポート：
 * - ソート（フロントエンド/バックエンド）
 * - フィルタリング（フロントエンド/バックエンド）
 * - ページネーション（フロントエンド/バックエンド）
 * - 行選択（シングル/マルチ）
 * - 行展開
 * - カスタムスロット
 * - 列固定
 * - データ形式化・枚挙マッピング
 */

const props = withDefaults(defineProps<DataTableProps<T>>(), {
  loading: false,
  striped: true,
  bordered: true,
  size: 'default',
  selection: false,
  selectionMode: 'multiple',
  expandable: false,
  frontendSort: true,
  frontendFilter: true,
  frontendPagination: true,
  virtualScrollThreshold: 1000,
  rowKey: 'id',
})

const emit = defineEmits<DataTableEmits<T>>()

// Props のリアクティブ化
const columnsRef = ref<TableColumnConfig[]>(props.columns)
const dataRef = ref<T[]>(props.data)
const loadingRef = ref(props.loading)
const paginationRef = ref<PaginationState | undefined>(props.pagination)
const frontendSortRef = ref(props.frontendSort)
const frontendFilterRef = ref(props.frontendFilter)
const frontendPaginationRef = ref(props.frontendPagination)
const rowKeyRef = ref(props.rowKey)
const sizeRef = ref<'compact' | 'default' | 'comfortable'>(props.size)

// Props の変更を監視
watch(() => props.columns, (newVal) => {
  columnsRef.value = newVal
})

watch(() => props.data, (newVal) => {
  dataRef.value = newVal
})

watch(() => props.loading, (newVal) => {
  loadingRef.value = newVal
})

watch(() => props.pagination, (newVal) => {
  paginationRef.value = newVal
})

// Composable Hooks を組合せ
const { getDisplayValue, processedData } = useTableData({
  data: dataRef,
  columns: columnsRef,
})

const { sortState, sortedData, toggleSort: toggleSortImpl, resetSort } = useTableSort({
  data: processedData,
  frontendSort: frontendSortRef,
})

const { filterState, filteredData, updateFilter, setKeyword, resetFilter } = useTableFilter({
  data: sortedData,
  columns: columnsRef,
  frontendFilter: frontendFilterRef,
})

const { paginationState, paginatedData, totalPages, goToPage, changePageSize } =
  useTablePagination({
    data: filteredData,
    pagination: paginationRef,
    frontendPagination: frontendPaginationRef,
  })

const { selectedKeys, selectedRows, isAllSelected, isIndeterminate, toggleRow, toggleAll, clearSelection } =
  useTableSelection({
    data: filteredData,
    rowKey: rowKeyRef,
    selectionMode: computed(() => props.selectionMode),
  })

// ソート切り替え（イベント発火）
function toggleSort(prop: string): void {
  toggleSortImpl(prop)
  emit('sort-change', sortState.value)
}

// フィルタ更新（イベント発火）
function handleUpdateFilter(prop: string, value: unknown): void {
  updateFilter(prop, value)
  emit('filter-change', filterState.value)
  // フロントエンドフィルタの場合、ページをリセット
  if (frontendFilterRef.value) {
    paginationState.value.current = 1
  }
}

// キーワード設定（イベント発火）
function handleSetKeyword(keyword: string): void {
  setKeyword(keyword)
  emit('filter-change', filterState.value)
  // フロントエンドフィルタの場合、ページをリセット
  if (frontendFilterRef.value) {
    paginationState.value.current = 1
  }
}

// ページ変更（イベント発火）
function handleGoToPage(page: number): void {
  goToPage(page)
  emit('page-change', page)
}

// ページサイズ変更（イベント発火）
function handleChangePageSize(size: number): void {
  changePageSize(size)
  emit('page-size-change', size)
}

// 選択変更（イベント発火）
function handleToggleRow(row: T): void {
  toggleRow(row)
  emit('selection-change', selectedRows.value)
}

function handleToggleAll(): void {
  toggleAll()
  emit('selection-change', selectedRows.value)
}

// provide/inject Context を設定
const context = computed<DataTableContext<T>>(() => ({
  columns: columnsRef,
  processedData: filteredData,
  sortState,
  filterState,
  paginationState,
  selectedKeys,
  size: sizeRef,
  loading: loadingRef,
  toggleSort,
  toggleRow: handleToggleRow,
  toggleAll: handleToggleAll,
  getDisplayValue,
  isAllSelected,
  isIndeterminate,
}))

provide(DATA_TABLE_INJECTION_KEY, context.value as any)

// 初期化
onMounted(() => {
  if (paginationRef.value) {
    paginationState.value = {
      current: paginationRef.value.current ?? 1,
      pageSize: paginationRef.value.pageSize ?? 10,
      total: paginationRef.value.total ?? 0,
    }
  }
})

// 外部から呼び出し可能なメソッド
defineExpose({
  toggleSort,
  resetSort,
  updateFilter: handleUpdateFilter,
  setKeyword: handleSetKeyword,
  resetFilter,
  goToPage: handleGoToPage,
  changePageSize: handleChangePageSize,
  clearSelection,
  selectedRows,
})
</script>
