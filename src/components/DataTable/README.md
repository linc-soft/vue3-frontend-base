# DataTable コンポーネント

Vue 3.5 + TypeScript + shadcn-vue による企業向けの高機能データテーブルコンポーネント。

## 特徴

- **型安全**: TypeScript + Zod によるランタイム検証
- **高機能**: ソート、フィルタ、ページネーション、選択、展開など
- **フロントエンド/バックエンド対応**: モードを切り替えで対応可能
- **カスタマイズ可能**: 列設定、スロット、イベントで自由にカスタマイズ
- **パフォーマンス**: 大量データへの仮想スクロール対応
- **アクセシビリティ**: WAI-ARIA に準拠

## インストール

```bash
# 既に Vue 3.5 + TypeScript が セットアップされているプロジェクト
# このコンポーネントを src/components/DataTable にコピー
```

## 基本的な使用方法

### シンプルな例

```vue
<template>
  <DataTable
    :columns="columns"
    :data="tableData"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { DataTable } from '@/components/DataTable'
import type { TableColumnConfig } from '@/schemas/table'

const columns: TableColumnConfig[] = [
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '名前', width: 150, sortable: true },
  { prop: 'email', label: 'メール', width: 200 },
]

const tableData = ref([
  { id: 1, name: 'Alice', email: 'alice@example.com' },
  { id: 2, name: 'Bob', email: 'bob@example.com' },
])
</script>
```

### 高度な例（ページネーション + フィルタ + 選択）

```vue
<template>
  <div class="space-y-4">
    <!-- フィルターパネル -->
    <div>
      <input
        v-model="searchKeyword"
        type="text"
        placeholder="検索..."
        @input="tableRef?.setKeyword(searchKeyword)"
      />
    </div>

    <!-- テーブル -->
    <DataTable
      ref="tableRef"
      :columns="columns"
      :data="tableData"
      :pagination="{ current: 1, pageSize: 10, total: 100 }"
      :selection="true"
      selection-mode="multiple"
      :expandable="true"
      @sort-change="handleSortChange"
      @filter-change="handleFilterChange"
      @page-change="handlePageChange"
      @selection-change="handleSelectionChange"
    >
      <!-- 行展開スロット -->
      <template #expand="{ row }">
        <div>詳細: {{ row.description }}</div>
      </template>
    </DataTable>

    <!-- 統計 -->
    <p>選択: {{ selectedRows.length }} 件</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { DataTable } from '@/components/DataTable'

const tableRef = ref()
const searchKeyword = ref('')
const selectedRows = ref([])

const columns = [
  { prop: 'name', label: '名前', sortable: true },
  { prop: 'status', label: 'ステータス', enumMap: { active: 'アクティブ', inactive: '非アクティブ' } },
]

const tableData = ref([...])

function handleSelectionChange(rows) {
  selectedRows.value = rows
}

function handleSortChange(sort) {
  console.log('ソート:', sort)
}

function handleFilterChange(filters) {
  console.log('フィルタ:', filters)
}

function handlePageChange(page) {
  console.log('ページ:', page)
}
</script>
```

## Props

| 名前 | 型 | デフォルト | 説明 |
|------|-----|---------|------|
| `columns` | `TableColumnConfig[]` | - | テーブル列設定（必須） |
| `data` | `T[]` | - | テーブルデータ（必須） |
| `loading` | `boolean` | `false` | ローディング状態 |
| `striped` | `boolean` | `true` | 縞模様表示 |
| `bordered` | `boolean` | `true` | ボーダー表示 |
| `size` | `'compact' \| 'default' \| 'comfortable'` | `'default'` | テーブルサイズ |
| `pagination` | `PaginationState` | - | ページネーション設定 |
| `selection` | `boolean` | `false` | 行選択の有効化 |
| `selectionMode` | `'single' \| 'multiple'` | `'multiple'` | 選択モード |
| `expandable` | `boolean` | `false` | 行展開の有効化 |
| `frontendSort` | `boolean` | `true` | フロントエンドソート |
| `frontendFilter` | `boolean` | `true` | フロントエンドフィルタ |
| `frontendPagination` | `boolean` | `true` | フロントエンドページネーション |
| `virtualScrollThreshold` | `number` | `1000` | 仮想スクロール閾値 |
| `rowKey` | `string` | `'id'` | 行キーフィールド名 |

## Events

| 名前 | ペイロード | 説明 |
|------|-----------|------|
| `sort-change` | `SortState` | ソート状態変更 |
| `filter-change` | `FilterState` | フィルタ条件変更 |
| `page-change` | `number` | ページ番号変更 |
| `page-size-change` | `number` | ページサイズ変更 |
| `selection-change` | `T[]` | 選択状態変更 |
| `row-click` | `[T, number]` | 行クリック |
| `row-dblclick` | `[T, number]` | 行ダブルクリック |
| `cell-edit` | `[T, string, unknown]` | セル編集完了 |

## Slots

| 名前 | スコープ | 説明 |
|------|---------|------|
| `header-{slot}` | `{ column }` | 列ヘッダーカスタマイズ |
| `{column.slot}` | `{ row, column, index }` | セルカスタマイズ |
| `expand` | `{ row, index }` | 行展開コンテンツ |
| `empty` | - | 空データ表示 |
| `loading` | - | ローディング表示 |

## 列設定（TableColumnConfig）

```typescript
interface TableColumnConfig {
  // 一意識別子（フォールバック: key → prop → slot）
  key?: string
  prop?: string
  slot?: string

  // 表示
  label?: string
  width?: number
  minWidth?: number
  align?: 'left' | 'center' | 'right'
  fixed?: 'left' | 'right'

  // 機能
  sortable?: boolean
  editable?: boolean
  visible?: boolean

  // データ処理
  format?: 'date' | 'datetime' | 'currency' | 'number'
  enumMap?: Record<string, string | number>

  // フィルタ
  filterType?: 'input' | 'select' | 'date'
  filterOptions?: Array<{ label: string; value: unknown }>

  // セル結合（コールバック関数）
  colSpan?: (params) => number
  rowSpan?: (params) => number
}
```

## Composable Hooks

各機能は独立した Composable Hook として使用可能。

### useTableSort

```typescript
const { sortState, sortedData, toggleSort, resetSort } = useTableSort({
  data: dataRef,
  frontendSort: ref(true),
})
```

### useTableFilter

```typescript
const { filterState, filteredData, updateFilter, setKeyword, resetFilter } = useTableFilter({
  data: dataRef,
  columns: columnsRef,
  frontendFilter: ref(true),
})
```

### useTablePagination

```typescript
const { paginationState, paginatedData, totalPages, goToPage, changePageSize } =
  useTablePagination({
    data: dataRef,
    pagination: paginationRef,
    frontendPagination: ref(true),
  })
```

### useTableSelection

```typescript
const { selectedKeys, selectedRows, isAllSelected, isIndeterminate, toggleRow, toggleAll, clearSelection } =
  useTableSelection({
    data: dataRef,
    rowKey: ref('id'),
    selectionMode: ref('multiple'),
  })
```

### useTableData

```typescript
const { processedData, getFieldValue, getDisplayValue } = useTableData({
  data: dataRef,
  columns: columnsRef,
})
```

## ユーティリティ関数

### データ変換

```typescript
import { applyEnumMap, applyFormat, getNestedValue } from '@/components/DataTable'

// 列挙値を表示テキストに変換
const text = applyEnumMap('active', { active: 'アクティブ' })

// 値をフォーマット
const formatted = applyFormat(50000000, 'currency') // "¥50,000,000"

// ネストフィールドを取得
const value = getNestedValue({ user: { name: 'Alice' } }, 'user.name')
```

### エクスポート

```typescript
import { exportToCsv, exportToExcel } from '@/components/DataTable'

exportToCsv({
  filename: 'report',
  format: 'csv',
  columns: tableColumns,
  data: tableData,
})
```

### 列設定の永続化

```typescript
import { saveColumnSettings, loadColumnSettings } from '@/components/DataTable'

// 設定を保存
saveColumnSettings('my-table', settings)

// 設定を読み込み
const settings = loadColumnSettings('my-table')
```

## バックエンドモード

フロントエンドモードを無効にしてバックエンドと連携：

```vue
<template>
  <DataTable
    :columns="columns"
    :data="tableData"
    :loading="isLoading"
    :frontendSort="false"
    :frontendFilter="false"
    :frontendPagination="false"
    @sort-change="fetchData"
    @filter-change="fetchData"
    @page-change="fetchData"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'

const isLoading = ref(false)
const tableData = ref([])

async function fetchData() {
  isLoading.value = true
  try {
    const response = await fetch('/api/data', {
      method: 'POST',
      body: JSON.stringify({
        // ソート、フィルタ、ページネーション情報を含める
      }),
    })
    const result = await response.json()
    tableData.value = result.data.list
    paginationState.total = result.data.total
  } finally {
    isLoading.value = false
  }
}

fetchData()
</script>
```

## 注意事項

- 行キーフィールド（デフォルト: `id`）は必須です
- 列の一意識別子は `key` → `prop` → `slot` の順で解決されます
- `sortable` 列は `prop` が必須です
- `enumMap` はデータが文字列/数値の場合に適用されます
