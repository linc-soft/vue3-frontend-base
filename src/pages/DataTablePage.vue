<template>
  <div class="w-full space-y-6 p-6">
    <!-- ページタイトル -->
    <div>
      <h1 class="text-3xl font-bold">DataTable コンポーネント デモ</h1>
      <p class="mt-2 text-muted-foreground">
        Vue 3.5 + TypeScript + shadcn-vue による企業向けデータテーブル
      </p>
    </div>

    <!-- フィルター・検索パネル -->
    <div class="rounded-lg border border-input bg-card p-4 space-y-4">
      <h2 class="text-lg font-semibold">フィルター・検索</h2>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <!-- グローバル検索 -->
        <div>
          <label class="block text-sm font-medium mb-2">キーワード検索</label>
          <input
            v-model="searchKeyword"
            type="text"
            placeholder="検索キーワードを入力..."
            @input="handleSearch"
            class="w-full rounded border border-input bg-background px-3 py-2"
          />
        </div>

        <!-- ステータスフィルター -->
        <div>
          <label class="block text-sm font-medium mb-2">ステータス</label>
          <select
            :value="statusFilter"
            @change="handleStatusFilterChange"
            class="w-full rounded border border-input bg-background px-3 py-2"
          >
            <option value="">すべて</option>
            <option value="active">アクティブ</option>
            <option value="inactive">非アクティブ</option>
          </select>
        </div>

        <!-- リセット -->
        <div class="flex items-end">
          <button
            @click="handleResetFilters"
            class="w-full rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2"
          >
            フィルターをリセット
          </button>
        </div>
      </div>
    </div>

    <!-- DataTable -->
    <div class="rounded-lg border border-input bg-card p-4">
      <DataTable
        ref="tableRef"
        :columns="tableColumns"
        :data="tableData"
        :pagination="paginationState"
        :loading="isLoading"
        :selection="true"
        selection-mode="multiple"
        :expandable="true"
        :bordered="true"
        :striped="true"
        @sort-change="handleSortChange"
        @filter-change="handleFilterChange"
        @page-change="handlePageChange"
        @page-size-change="handlePageSizeChange"
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
        @row-dblclick="handleRowDblClick"
        @cell-edit="handleCellEdit"
      >
        <!-- 操作列スロット -->
        <template #actions="{ row }">
          <div class="flex gap-2">
            <button
              @click="handleEdit(row)"
              class="rounded bg-primary text-primary-foreground hover:bg-primary/80 px-3 py-1 text-sm"
            >
              編集
            </button>
            <button
              @click="handleDelete(row)"
              class="rounded bg-destructive text-destructive-foreground hover:bg-destructive/80 px-3 py-1 text-sm"
            >
              削除
            </button>
          </div>
        </template>

        <!-- 行展開スロット -->
        <template #expand="{ row }">
          <div class="space-y-2 py-2">
            <p><span class="font-semibold">詳細:</span> {{ row.description }}</p>
            <p><span class="font-semibold">登録日:</span> {{ formatDate(row.createdAt) }}</p>
            <p><span class="font-semibold">更新日:</span> {{ formatDate(row.updatedAt) }}</p>
          </div>
        </template>
      </DataTable>
    </div>

    <!-- 統計情報 -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
      <div class="rounded-lg border border-input bg-card p-4">
        <p class="text-sm text-muted-foreground">全件数</p>
        <p class="text-2xl font-bold">{{ tableData.length }}</p>
      </div>
      <div class="rounded-lg border border-input bg-card p-4">
        <p class="text-sm text-muted-foreground">選択件数</p>
        <p class="text-2xl font-bold">{{ selectedCount }}</p>
      </div>
      <div class="rounded-lg border border-input bg-card p-4">
        <p class="text-sm text-muted-foreground">ソート状態</p>
        <p class="text-sm">{{ sortStatus }}</p>
      </div>
      <div class="rounded-lg border border-input bg-card p-4">
        <p class="text-sm text-muted-foreground">フィルター状態</p>
        <p class="text-sm">{{ filterStatus }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { PaginationState, SortState, FilterState, TableColumnConfig } from '@/schemas/table'
import { DataTable } from '@/components/DataTable'

/**
 * DataTable デモページ
 * 各機能の使用例を示す
 */

// テーブルリファレンス
const tableRef = ref()

// ローディング状態
const isLoading = ref(false)

// 検索とフィルター状態
const searchKeyword = ref('')
const statusFilter = ref('')

// ページネーション状態
const paginationState = ref<PaginationState>({
  current: 1,
  pageSize: 10,
  total: 100,
})

// 選択状態
const selectedCount = ref(0)

// ソート・フィルター状態
const sortStatus = ref('未設定')
const filterStatus = ref('未設定')

// テーブルデータ（サンプル）
const tableData = ref([
  {
    id: 1,
    name: 'Alice Johnson',
    email: 'alice@example.com',
    status: 'active',
    age: 28,
    salary: 5500000,
    joinDate: '2023-01-15',
    description: 'プロジェクトマネージャー、チームリード',
    createdAt: '2023-01-15T10:00:00Z',
    updatedAt: '2024-03-10T15:30:00Z',
  },
  {
    id: 2,
    name: 'Bob Smith',
    email: 'bob@example.com',
    status: 'inactive',
    age: 35,
    salary: 6200000,
    joinDate: '2022-06-20',
    description: 'シニアエンジニア、アーキテクト',
    createdAt: '2022-06-20T09:15:00Z',
    updatedAt: '2024-02-28T12:45:00Z',
  },
  {
    id: 3,
    name: 'Carol White',
    email: 'carol@example.com',
    status: 'active',
    age: 31,
    salary: 5900000,
    joinDate: '2023-03-10',
    description: 'デザイナー、UX スペシャリスト',
    createdAt: '2023-03-10T11:20:00Z',
    updatedAt: '2024-03-05T14:10:00Z',
  },
  {
    id: 4,
    name: 'David Brown',
    email: 'david@example.com',
    status: 'active',
    age: 26,
    salary: 4800000,
    joinDate: '2023-09-05',
    description: 'ジュニアエンジニア、新入社員',
    createdAt: '2023-09-05T08:30:00Z',
    updatedAt: '2024-03-08T16:20:00Z',
  },
  {
    id: 5,
    name: 'Emma Davis',
    email: 'emma@example.com',
    status: 'active',
    age: 29,
    salary: 5600000,
    joinDate: '2023-05-12',
    description: 'マーケティング、コンテンツクリエイター',
    createdAt: '2023-05-12T09:45:00Z',
    updatedAt: '2024-03-07T13:25:00Z',
  },
])

// テーブル列設定
const tableColumns = ref<TableColumnConfig[]>([
  {
    key: 'selection',
    label: '選択',
    width: 50,
    align: 'center',
  },
  {
    prop: 'name',
    label: '名前',
    width: 150,
    sortable: true,
    searchable: true,
  },
  {
    prop: 'email',
    label: 'メールアドレス',
    width: 200,
  },
  {
    prop: 'status',
    label: 'ステータス',
    width: 120,
    align: 'center',
    filterType: 'select',
    enumMap: {
      active: 'アクティブ',
      inactive: '非アクティブ',
    },
  },
  {
    prop: 'age',
    label: '年齢',
    width: 80,
    align: 'center',
    sortable: true,
  },
  {
    prop: 'salary',
    label: '給与',
    width: 120,
    align: 'right',
    sortable: true,
    format: 'currency',
  },
  {
    prop: 'joinDate',
    label: '入社日',
    width: 130,
    align: 'center',
    sortable: true,
    format: 'date',
  },
  {
    slot: 'actions',
    key: 'actions',
    label: '操作',
    width: 150,
    align: 'center',
    fixed: 'right',
  },
])

/**
 * グローバル検索
 */
function handleSearch(): void {
  if (tableRef.value) {
    tableRef.value.setKeyword(searchKeyword.value)
  }
}

/**
 * ステータスフィルター変更
 */
function handleStatusFilterChange(event: Event): void {
  const target = event.target as HTMLSelectElement
  statusFilter.value = target.value
  if (tableRef.value) {
    if (target.value) {
      tableRef.value.updateFilter('status', target.value)
    } else {
      tableRef.value.updateFilter('status', undefined)
    }
  }
}

/**
 * フィルターをリセット
 */
function handleResetFilters(): void {
  searchKeyword.value = ''
  statusFilter.value = ''
  if (tableRef.value) {
    tableRef.value.resetFilter()
  }
}

/**
 * ソート変更イベント
 */
function handleSortChange(sort: SortState): void {
  if (sort.prop && sort.order) {
    sortStatus.value = `${sort.prop} (${sort.order})`
  } else {
    sortStatus.value = '未設定'
  }
}

/**
 * フィルター変更イベント
 */
function handleFilterChange(filters: FilterState): void {
  if (Object.keys(filters.filters || {}).length > 0 || filters.keyword) {
    filterStatus.value = `フィルタ適用中`
  } else {
    filterStatus.value = '未設定'
  }
}

/**
 * ページ変更イベント
 */
function handlePageChange(page: number): void {
  paginationState.value.current = page
}

/**
 * ページサイズ変更イベント
 */
function handlePageSizeChange(pageSize: number): void {
  paginationState.value.pageSize = pageSize
  paginationState.value.current = 1
}

/**
 * 選択変更イベント
 */
function handleSelectionChange(selectedRows: any[]): void {
  selectedCount.value = selectedRows.length
}

/**
 * 行クリック
 */
function handleRowClick(row: any, index: number): void {
  console.log('行クリック:', row, 'インデックス:', index)
}

/**
 * 行ダブルクリック
 */
function handleRowDblClick(row: any, index: number): void {
  console.log('行ダブルクリック:', row)
}

/**
 * セル編集
 */
function handleCellEdit(row: any, prop: string, value: unknown): void {
  console.log('セル編集:', prop, '新しい値:', value)
}

/**
 * 編集ボタン処理
 */
function handleEdit(row: any): void {
  console.log('編集:', row)
}

/**
 * 削除ボタン処理
 */
function handleDelete(row: any): void {
  const index = tableData.value.findIndex((item) => item.id === row.id)
  if (index > -1) {
    tableData.value.splice(index, 1)
  }
}

/**
 * 日付をフォーマット
 */
function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('ja-JP')
}
</script>
