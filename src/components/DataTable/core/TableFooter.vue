<template>
  <tfoot class="border-t bg-muted/50">
    <tr>
      <td :colspan="colSpan" class="h-12 px-4 text-left align-middle text-sm text-muted-foreground">
        <!-- スロット用フッター -->
        <slot />
      </td>
    </tr>
  </tfoot>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { DATA_TABLE_INJECTION_KEY } from '../types'

/**
 * TableFooter コンポーネント
 * テーブルのフッター部分を管理する
 */

interface Props {
  /** colspan 値 */
  colSpan?: number
}

const props = withDefaults(defineProps<Props>(), {
  colSpan: 0,
})

// Context を取得
const context = inject(DATA_TABLE_INJECTION_KEY)

// 実際の colspan を計算
const colSpan = computed(() => {
  if (props.colSpan > 0) return props.colSpan
  let count = context?.columns.value.filter((col) => col.visible !== false).length ?? 0
  if (context?.selectedKeys) count += 1
  return count
})
</script>
