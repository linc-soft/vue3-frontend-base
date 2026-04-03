<template>
  <div v-if="context" class="flex items-center justify-between px-4 py-4">
    <!-- 左側：選択情報 -->
    <div class="text-sm text-muted-foreground">
      <span>
        全 <span class="font-semibold">{{ context.paginationState.value.total }}</span> 件中
        <span class="font-semibold">
          {{ startRecord }}-{{ endRecord }}
        </span>
        件を表示
      </span>
      <span v-if="context.selectedKeys.value.size > 0" class="ml-4">
        （<span class="font-semibold">{{ context.selectedKeys.value.size }}</span> 件選択）
      </span>
    </div>

    <!-- 右側：ページネーションコントロール -->
    <div class="flex items-center gap-2">
      <!-- ページサイズセレクタ -->
      <label class="flex items-center gap-2 text-sm">
        <span>表示件数:</span>
        <select
          :value="context.paginationState.value.pageSize"
          @change="handlePageSizeChange"
          class="rounded border border-input bg-background px-2 py-1"
        >
          <option v-for="size in pageSizeOptions" :key="size" :value="size">
            {{ size }}
          </option>
        </select>
      </label>

      <!-- ページネーションボタン -->
      <div class="flex items-center gap-1">
        <!-- 最初のページ -->
        <button
          :disabled="context.paginationState.value.current === 1"
          @click="goToPage(1)"
          class="h-8 w-8 rounded border border-input hover:bg-accent disabled:opacity-50"
          aria-label="最初のページ"
        >
          «
        </button>

        <!-- 前のページ -->
        <button
          :disabled="context.paginationState.value.current === 1"
          @click="goToPage(context.paginationState.value.current - 1)"
          class="h-8 w-8 rounded border border-input hover:bg-accent disabled:opacity-50"
          aria-label="前のページ"
        >
          ‹
        </button>

        <!-- ページ番号入力 -->
        <div class="flex items-center gap-1 px-2">
          <input
            type="number"
            :value="context.paginationState.value.current"
            :max="totalPages"
            min="1"
            @change="handlePageInput"
            class="h-8 w-12 rounded border border-input bg-background px-2 py-1 text-center"
            aria-label="ページ番号"
          />
          <span class="text-sm text-muted-foreground">
            / {{ totalPages }}
          </span>
        </div>

        <!-- 次のページ -->
        <button
          :disabled="context.paginationState.value.current === totalPages"
          @click="goToPage(context.paginationState.value.current + 1)"
          class="h-8 w-8 rounded border border-input hover:bg-accent disabled:opacity-50"
          aria-label="次のページ"
        >
          ›
        </button>

        <!-- 最後のページ -->
        <button
          :disabled="context.paginationState.value.current === totalPages"
          @click="goToPage(totalPages)"
          class="h-8 w-8 rounded border border-input hover:bg-accent disabled:opacity-50"
          aria-label="最後のページ"
        >
          »
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue'
import { DATA_TABLE_INJECTION_KEY } from '../types'

/**
 * TablePagination コンポーネント
 * テーブルのページネーション機能を提供する
 */

// Context を取得
const context = inject(DATA_TABLE_INJECTION_KEY)

// ページサイズ選択肢
const pageSizeOptions = [10, 20, 50, 100]

// 総ページ数
const totalPages = computed(() => {
  if (!context) return 1
  return Math.ceil(context.paginationState.value.total / context.paginationState.value.pageSize)
})

// 現在のレコード範囲（開始）
const startRecord = computed(() => {
  if (!context) return 0
  const { current, pageSize } = context.paginationState.value
  return (current - 1) * pageSize + 1
})

// 現在のレコード範囲（終了）
const endRecord = computed(() => {
  if (!context) return 0
  const { current, pageSize, total } = context.paginationState.value
  return Math.min(current * pageSize, total)
})

/**
 * ページ番号を変更
 */
function goToPage(page: number): void {
  if (!context) return
  if (page < 1 || page > totalPages.value) return
  context.paginationState.value.current = page
}

/**
 * ページサイズ変更時の処理
 */
function handlePageSizeChange(event: Event): void {
  if (!context) return
  const target = event.target as HTMLSelectElement
  const size = Number(target.value)
  context.paginationState.value.pageSize = size
  context.paginationState.value.current = 1
}

/**
 * ページ番号入力フィールド処理
 */
function handlePageInput(event: Event): void {
  if (!context) return
  const target = event.target as HTMLInputElement
  const page = Number(target.value)
  goToPage(page)
}
</script>
