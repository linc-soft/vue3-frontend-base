<template>
  <thead class="border-b bg-muted/50">
    <tr>
      <!-- 選択チェックボックス列 -->
      <th
        v-if="context?.selectedKeys"
        class="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0"
      >
        <input
          type="checkbox"
          class="h-4 w-4 rounded border border-primary/50"
          :checked="context.isAllSelected"
          :indeterminate="context.isIndeterminate"
          @change="context.toggleAll()"
          aria-label="全選択"
        />
      </th>

      <!-- データ列 -->
      <th
        v-for="column in visibleColumns"
        :key="getColumnKey(column)"
        :style="getColumnStyle(column)"
        class="h-12 px-4 text-left align-middle font-medium text-muted-foreground"
        :class="getColumnClass(column)"
      >
        <!-- スロットレンダリング -->
        <slot :name="`header-${column.slot || column.prop || column.key}`" :column="column">
          <!-- ソート可能列のヘッダー -->
          <div
            v-if="column.sortable"
            class="flex cursor-pointer select-none items-center gap-2"
            @click="context?.toggleSort(column.prop || column.key || '')"
          >
            <span>{{ column.label }}</span>
            <!-- ソートアイコン -->
            <span
              v-if="isSorted(column)"
              class="text-primary"
            >
              {{
                getSortOrder(column) === 'asc'
                  ? '↑'
                  : '↓'
              }}
            </span>
          </div>

          <!-- 通常のヘッダー -->
          <span v-else>{{ column.label }}</span>
        </slot>
      </th>
    </tr>
  </thead>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import type { TableColumnConfig } from '@/schemas/table'
import { DATA_TABLE_INJECTION_KEY } from '../types'
import { resolveColumnKey } from '../utils/columnHelper'

/**
 * TableHeader コンポーネント
 * テーブルの表頭部分を管理し、ソート操作とチェックボックス選択を提供する
 */

// Context を取得
const context = inject(DATA_TABLE_INJECTION_KEY)

// 表示対象の列（非表示列を除外）
const visibleColumns = computed(() => {
  return context?.columns.value.filter((col) => col.visible !== false) ?? []
})

/**
 * 列キーを取得
 */
function getColumnKey(column: TableColumnConfig): string {
  return resolveColumnKey(column)
}

/**
 * 列スタイルを生成
 */
function getColumnStyle(column: TableColumnConfig): Record<string, string> {
  const style: Record<string, string> = {}
  if (column.width) {
    style.width = `${column.width}px`
  }
  if (column.minWidth) {
    style.minWidth = `${column.minWidth}px`
  }
  return style
}

/**
 * 列クラスを生成
 */
function getColumnClass(column: TableColumnConfig): string {
  const classes: string[] = []
  if (column.align === 'center') classes.push('text-center')
  if (column.align === 'right') classes.push('text-right')
  if (column.fixed === 'left') classes.push('sticky left-0 z-10 bg-muted/50')
  if (column.fixed === 'right') classes.push('sticky right-0 z-10 bg-muted/50')
  return classes.join(' ')
}

/**
 * 列がソート対象かチェック
 */
function isSorted(column: TableColumnConfig): boolean {
  return (
    context?.sortState.value.prop === (column.prop || column.key) &&
    context?.sortState.value.order !== null
  )
}

/**
 * ソート順序を取得
 */
function getSortOrder(column: TableColumnConfig): string | null {
  if (context?.sortState.value.prop === (column.prop || column.key)) {
    return context.sortState.value.order || null
  }
  return null
}
</script>
