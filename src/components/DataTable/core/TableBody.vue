<template>
  <tbody class="[&_tr:last-child]:border-0">
    <!-- 空データ状態 -->
    <tr v-if="displayData.length === 0" class="border-b hover:bg-muted/50">
      <td
        :colspan="colSpan"
        class="h-24 text-center"
      >
        <slot name="empty">
          <p class="text-sm text-muted-foreground">データがありません</p>
        </slot>
      </td>
    </tr>

    <!-- データ行 -->
    <template v-for="(row, rowIndex) in displayData" :key="getRowKey(row)">
      <tr
        class="border-b transition-colors hover:bg-muted/50"
        :class="{ 'bg-muted/30': isRowSelected(row) }"
        @click="emit('row-click', row, rowIndex)"
        @dblclick="emit('row-dblclick', row, rowIndex)"
      >
        <!-- 選択チェックボックス列 -->
        <td
          v-if="context?.selectedKeys"
          class="h-12 px-4 text-left align-middle [&:has([role=checkbox])]:pr-0"
        >
          <input
            type="checkbox"
            class="h-4 w-4 rounded border border-primary/50"
            :checked="isRowSelected(row)"
            @change.stop="context?.toggleRow(row)"
            :aria-label="`${getRowKey(row)} を選択`"
          />
        </td>

        <!-- データセル -->
        <td
          v-for="column in visibleColumns"
          :key="getColumnKey(column)"
          :style="getCellStyle(column)"
          class="h-12 px-4 text-left align-middle"
          :class="getCellClass(column)"
        >
          <!-- スロットレンダリング -->
          <slot
            :name="column.slot || column.prop || column.key || ''"
            :row="row"
            :column="column"
            :index="rowIndex"
          >
            <!-- 表示値をレンダリング -->
            <span
              v-if="!column.slot"
              :contenteditable="column.editable"
              @blur="handleCellEdit(row, column, $event)"
            >
              {{ context?.getDisplayValue(row, column) }}
            </span>
          </slot>
        </td>
      </tr>

      <!-- 行展開スロット -->
      <tr
        v-if="context && expandableRows.has(getRowKey(row))"
        class="border-b hover:bg-muted/50"
      >
        <td
          :colspan="colSpan"
          class="h-auto px-4 py-4"
        >
          <slot name="expand" :row="row" :index="rowIndex" />
        </td>
      </tr>
    </template>
  </tbody>
</template>

<script setup lang="ts" generic="T extends Record<string, unknown>">
import { computed, inject, ref } from 'vue'
import type { TableColumnConfig } from '@/schemas/table'
import { DATA_TABLE_INJECTION_KEY } from '../types'
import { resolveColumnKey } from '../utils/columnHelper'

/**
 * TableBody コンポーネント
 * テーブルのメインボディ部分を管理し、データ行、選択、編集を提供する
 */

interface Props {
  /** 表示対象のデータ */
  data: T[]
  /** 行展開可能フラグ */
  expandable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  expandable: false,
})

const emit = defineEmits<{
  'row-click': [row: T, index: number]
  'row-dblclick': [row: T, index: number]
  'cell-edit': [row: T, prop: string, value: unknown]
}>()

// Context を取得
const context = inject(DATA_TABLE_INJECTION_KEY)

// 展開状態を管理
const expandableRows = ref<Set<string | number>>(new Set())

// 表示データ
const displayData = computed(() => props.data)

// 表示対象の列（非表示列を除外）
const visibleColumns = computed(() => {
  return context?.columns.value.filter((col) => col.visible !== false) ?? []
})

// colspan の計算（選択列 + 通常列）
const colSpan = computed(() => {
  let count = visibleColumns.value.length
  if (context?.selectedKeys) count += 1
  return count
})

/**
 * 行キーを取得
 */
function getRowKey(row: T): string | number {
  if (!context?.columns) return ''
  const rowKeyField = context.columns.value?.[0]?.prop || 'id'
  return (row[rowKeyField] as string | number) || ''
}

/**
 * 列キーを取得
 */
function getColumnKey(column: TableColumnConfig): string {
  return resolveColumnKey(column)
}

/**
 * セルスタイルを生成
 */
function getCellStyle(column: TableColumnConfig): Record<string, string> {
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
 * セルクラスを生成
 */
function getCellClass(column: TableColumnConfig): string {
  const classes: string[] = []
  if (column.align === 'center') classes.push('text-center')
  if (column.align === 'right') classes.push('text-right')
  if (column.fixed === 'left') classes.push('sticky left-0 z-10 bg-background')
  if (column.fixed === 'right') classes.push('sticky right-0 z-10 bg-background')
  if (column.editable) classes.push('cursor-text')
  return classes.join(' ')
}

/**
 * 行が選択されているかチェック
 */
function isRowSelected(row: T): boolean {
  if (!context?.selectedKeys) return false
  return context.selectedKeys.value.has(getRowKey(row))
}

/**
 * セル編集完了時の処理
 */
function handleCellEdit(
  row: T,
  column: TableColumnConfig,
  event: Event,
): void {
  if (!column.editable || !column.prop) return
  const target = event.target as HTMLElement
  const value = target.textContent
  emit('cell-edit', row, column.prop, value)
}

/**
 * 行の展開状態を切り替え
 */
function toggleExpandRow(rowKey: string | number): void {
  if (expandableRows.value.has(rowKey)) {
    expandableRows.value.delete(rowKey)
  } else {
    expandableRows.value.add(rowKey)
  }
}

// 外部から呼び出し可能にするメソッドをエクスポート
defineExpose({
  toggleExpandRow,
})
</script>
