<script setup lang="ts">
// ログ検索ページコンポーネント
// - 検索条件フォーム（時間範囲、HTTPメソッド、モジュール、エラー有無）
// - 集約ログ一覧テーブル（エラーログ・操作ログの展開表示）
// - 長文テキストはクリックでDialogに全文表示
// - ページネーション
import { ref, reactive } from 'vue'
import http from '@/services/http'

// ===== 型定義 =====

interface ErrorLogVO {
  exceptionFile: string
  exceptionLine: number
  exceptionClass: string
  exceptionMethod: string
  exceptionMessage: string
  rootCauseMessage: string
  stackTrace: string
}

interface OperationLogVO {
  module: string
  subModule: string
  operationType: string
  description: string
}

interface LogAggregateVO {
  traceId: string
  createTime: string
  requestMethod: string
  requestUrl: string
  requestParams: string
  requestHeaders: string
  requestBody: string
  responseStatus: number
  responseHeaders: string
  responseBody: string
  username: string
  clientIp: string
  userAgent: string
  duration: number
  errorLog: ErrorLogVO | null
  operationLogs: OperationLogVO[]
}

interface IPage<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}

interface Result<T> {
  code: number
  message: string
  data: T
}

// ===== 検索フォーム =====
const form = reactive({
  startTime: '',
  endTime: '',
  requestMethods: [] as string[],
  module: '',
  subModule: '',
  hasError: null as boolean | null,
  page: 1,
  size: 10,
})

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE']

// ===== 状態 =====
const loading = ref(false)
const records = ref<LogAggregateVO[]>([])
const total = ref(0)
// 行展開状態：traceId -> { error, operation }
const expandedRows = reactive<
  Record<string, { error: boolean; operation: boolean }>
>({})

// ===== Dialog状態 =====
// テキスト全文表示用Dialog
const dialog = reactive({
  visible: false,
  title: '',
  content: '',
  isCode: false,
})

/**
 * Dialog を開いてテキストを表示する
 * @param title - Dialogのタイトル
 * @param content - 表示するテキスト
 * @param isCode - コードブロックとして表示するか
 */
function openDialog(title: string, content: string, isCode = false) {
  dialog.title = title
  dialog.content = content
  dialog.isCode = isCode
  dialog.visible = true
}

/** Dialog を閉じる */
function closeDialog() {
  dialog.visible = false
}

// ===== API =====

/** ログ検索APIを呼び出す */
async function fetchLogs() {
  loading.value = true
  try {
    const payload: Record<string, unknown> = {
      page: form.page,
      size: form.size,
    }
    if (form.startTime) payload.startTime = form.startTime
    if (form.endTime) payload.endTime = form.endTime
    if (form.requestMethods.length > 0)
      payload.requestMethods = form.requestMethods
    if (form.module) payload.module = form.module
    if (form.subModule) payload.subModule = form.subModule
    if (form.hasError !== null) payload.hasError = form.hasError

    const res = await http.post<Result<IPage<LogAggregateVO>>>('/logs', payload)
    records.value = res.data.data.records
    total.value = res.data.data.total
  } finally {
    loading.value = false
  }
}

/** 検索ボタン：ページを1に戻してから検索 */
function handleSearch() {
  form.page = 1
  fetchLogs()
}

/** リセットボタン：フォームをクリアして再検索 */
function handleReset() {
  form.startTime = ''
  form.endTime = ''
  form.requestMethods = []
  form.module = ''
  form.subModule = ''
  form.hasError = null
  form.page = 1
  fetchLogs()
}

/** ページ変更 */
function handlePageChange(page: number) {
  form.page = page
  fetchLogs()
}

// ===== 行展開 =====

function ensureExpanded(traceId: string) {
  if (!expandedRows[traceId])
    expandedRows[traceId] = { error: false, operation: false }
}

function toggleError(traceId: string) {
  ensureExpanded(traceId)
  expandedRows[traceId].error = !expandedRows[traceId].error
}

function toggleOperation(traceId: string) {
  ensureExpanded(traceId)
  expandedRows[traceId].operation = !expandedRows[traceId].operation
}

// ===== ユーティリティ =====

/** HTTPステータスコードに応じたスタイルクラスを返す */
function statusClass(status: number): string {
  if (status >= 500) return 'text-red-600 font-semibold'
  if (status >= 400) return 'text-orange-500 font-semibold'
  if (status >= 200 && status < 300) return 'text-green-600 font-semibold'
  return 'text-gray-600'
}

/** 日時文字列をフォーマットする */
function formatDateTime(dt: string): string {
  if (!dt) return '-'
  return dt.replace('T', ' ').substring(0, 19)
}

/** 総ページ数を計算する */
function totalPages(): number {
  return Math.ceil(total.value / form.size)
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-6">
    <!-- 検索条件エリア -->
    <div class="mb-4 rounded-lg bg-white p-5 shadow-sm">
      <h2 class="mb-4 text-base font-semibold text-gray-700">
        Search Conditions
      </h2>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">Start Time</label>
          <input
            v-model="form.startTime"
            type="datetime-local"
            class="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">End Time</label>
          <input
            v-model="form.endTime"
            type="datetime-local"
            class="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">Request Method</label>
          <div class="flex flex-wrap gap-2">
            <label
              v-for="method in HTTP_METHODS"
              :key="method"
              class="flex cursor-pointer items-center gap-1 text-sm"
            >
              <input
                type="checkbox"
                :value="method"
                v-model="form.requestMethods"
                class="accent-blue-500"
              />
              <span
                :class="{
                  'text-green-600': method === 'GET',
                  'text-blue-600': method === 'POST',
                  'text-yellow-600': method === 'PUT',
                  'text-red-600': method === 'DELETE',
                }"
                class="font-mono font-semibold"
                >{{ method }}</span
              >
            </label>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">Module</label>
          <input
            v-model="form.module"
            type="text"
            placeholder="Module name"
            class="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">Sub Module</label>
          <input
            v-model="form.subModule"
            type="text"
            placeholder="Sub module name"
            class="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          />
        </div>
        <div class="flex flex-col gap-1">
          <label class="text-sm text-gray-600">Has Error</label>
          <select
            v-model="form.hasError"
            class="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-400 focus:outline-none"
          >
            <option :value="null">All</option>
            <option :value="true">With Error</option>
            <option :value="false">No Error</option>
          </select>
        </div>
      </div>
      <div class="mt-4 flex gap-2">
        <button
          @click="handleSearch"
          :disabled="loading"
          class="rounded bg-blue-500 px-4 py-1.5 text-sm text-white hover:bg-blue-600 disabled:opacity-50"
        >
          {{ loading ? 'Searching...' : 'Search' }}
        </button>
        <button
          @click="handleReset"
          class="rounded border border-gray-300 px-4 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
        >
          Reset
        </button>
      </div>
    </div>

    <!-- 検索結果エリア -->
    <div class="rounded-lg bg-white shadow-sm">
      <div class="border-b px-5 py-3 text-sm text-gray-500">
        Total:
        <span class="font-semibold text-gray-700">{{ total }}</span> records
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 text-xs text-gray-500">
            <tr>
              <th class="px-3 py-2 text-left whitespace-nowrap">Trace ID</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Created At</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Username</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Client IP</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">User-Agent</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">
                Duration (ms)
              </th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Method</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Request URL</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Params</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Req Headers</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Req Body</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Status</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Res Headers</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Res Body</th>
              <th class="px-3 py-2 text-left whitespace-nowrap">Details</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!loading && records.length === 0">
              <td colspan="15" class="py-12 text-center text-gray-400">
                No data
              </td>
            </tr>
            <tr v-if="loading">
              <td colspan="15" class="py-12 text-center text-gray-400">
                Loading...
              </td>
            </tr>

            <template v-for="row in records" :key="row.traceId">
              <tr class="border-t hover:bg-gray-50">
                <!-- Trace ID：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    @click="openDialog('Trace ID', row.traceId)"
                    class="block max-w-[100px] cursor-pointer truncate font-mono text-xs text-blue-500 hover:underline"
                  >
                    {{ row.traceId }}
                  </span>
                </td>
                <td class="px-3 py-2 text-xs whitespace-nowrap">
                  {{ formatDateTime(row.createTime) }}
                </td>
                <td class="px-3 py-2 text-xs">{{ row.username || '-' }}</td>
                <td class="px-3 py-2 font-mono text-xs whitespace-nowrap">
                  {{ row.clientIp }}
                </td>
                <!-- User-Agent：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.userAgent"
                    @click="openDialog('User-Agent', row.userAgent)"
                    class="block max-w-[120px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.userAgent }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <td class="px-3 py-2 text-right text-xs whitespace-nowrap">
                  {{ row.duration }}
                </td>
                <td class="px-3 py-2">
                  <span
                    :class="{
                      'text-green-600': row.requestMethod === 'GET',
                      'text-blue-600': row.requestMethod === 'POST',
                      'text-yellow-600': row.requestMethod === 'PUT',
                      'text-red-600': row.requestMethod === 'DELETE',
                    }"
                    class="font-mono text-xs font-semibold"
                    >{{ row.requestMethod }}</span
                  >
                </td>
                <!-- Request URL：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    @click="openDialog('Request URL', row.requestUrl)"
                    class="block max-w-[160px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.requestUrl }}
                  </span>
                </td>
                <!-- Params：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.requestParams"
                    @click="
                      openDialog('Request Params', row.requestParams, true)
                    "
                    class="block max-w-[100px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.requestParams }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <!-- Req Headers：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.requestHeaders"
                    @click="
                      openDialog('Request Headers', row.requestHeaders, true)
                    "
                    class="block max-w-[100px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.requestHeaders }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <!-- Req Body：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.requestBody"
                    @click="openDialog('Request Body', row.requestBody, true)"
                    class="block max-w-[100px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.requestBody }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <td class="px-3 py-2">
                  <span
                    :class="statusClass(row.responseStatus)"
                    class="text-xs"
                    >{{ row.responseStatus }}</span
                  >
                </td>
                <!-- Res Headers：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.responseHeaders"
                    @click="
                      openDialog('Response Headers', row.responseHeaders, true)
                    "
                    class="block max-w-[100px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.responseHeaders }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <!-- Res Body：クリックでDialog表示 -->
                <td class="px-3 py-2">
                  <span
                    v-if="row.responseBody"
                    @click="openDialog('Response Body', row.responseBody, true)"
                    class="block max-w-[100px] cursor-pointer truncate text-xs text-blue-500 hover:underline"
                  >
                    {{ row.responseBody }}
                  </span>
                  <span v-else class="text-xs text-gray-400">-</span>
                </td>
                <!-- 詳細展開ボタン -->
                <td class="px-3 py-2 whitespace-nowrap">
                  <button
                    v-if="row.errorLog"
                    @click="toggleError(row.traceId)"
                    class="mr-1 rounded bg-red-50 px-2 py-0.5 text-xs text-red-600 hover:bg-red-100"
                  >
                    {{
                      expandedRows[row.traceId]?.error ? '▲ Error' : '▼ Error'
                    }}
                  </button>
                  <button
                    v-if="row.operationLogs && row.operationLogs.length > 0"
                    @click="toggleOperation(row.traceId)"
                    class="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-600 hover:bg-blue-100"
                  >
                    {{
                      expandedRows[row.traceId]?.operation ? '▲ Ops' : '▼ Ops'
                    }}
                  </button>
                </td>
              </tr>

              <!-- エラーログ展開行 -->
              <tr
                v-if="row.errorLog && expandedRows[row.traceId]?.error"
                :key="row.traceId + '-error'"
              >
                <td colspan="15" class="bg-red-50 px-6 py-3">
                  <div class="mb-2 text-xs font-semibold text-red-700">
                    Error Log
                  </div>
                  <table class="w-full text-xs">
                    <thead>
                      <tr class="text-red-600">
                        <th class="px-2 py-1 text-left">File</th>
                        <th class="px-2 py-1 text-left">Line</th>
                        <th class="px-2 py-1 text-left">Class</th>
                        <th class="px-2 py-1 text-left">Method</th>
                        <th class="px-2 py-1 text-left">Message</th>
                        <th class="px-2 py-1 text-left">Root Cause</th>
                        <th class="px-2 py-1 text-left">Stack Trace</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr class="border-t border-red-100">
                        <td class="px-2 py-1">
                          {{ row.errorLog.exceptionFile }}
                        </td>
                        <td class="px-2 py-1">
                          {{ row.errorLog.exceptionLine }}
                        </td>
                        <!-- 例外クラス：クリックでDialog -->
                        <td class="px-2 py-1">
                          <span
                            @click="
                              openDialog(
                                'Exception Class',
                                row.errorLog.exceptionClass,
                              )
                            "
                            class="block max-w-[140px] cursor-pointer truncate font-mono text-blue-500 hover:underline"
                          >
                            {{ row.errorLog.exceptionClass }}
                          </span>
                        </td>
                        <td class="px-2 py-1">
                          {{ row.errorLog.exceptionMethod }}
                        </td>
                        <!-- 例外メッセージ：クリックでDialog -->
                        <td class="px-2 py-1">
                          <span
                            @click="
                              openDialog(
                                'Exception Message',
                                row.errorLog.exceptionMessage,
                              )
                            "
                            class="block max-w-[140px] cursor-pointer truncate text-blue-500 hover:underline"
                          >
                            {{ row.errorLog.exceptionMessage }}
                          </span>
                        </td>
                        <!-- 根本原因：クリックでDialog -->
                        <td class="px-2 py-1">
                          <span
                            @click="
                              openDialog(
                                'Root Cause',
                                row.errorLog.rootCauseMessage,
                              )
                            "
                            class="block max-w-[140px] cursor-pointer truncate text-blue-500 hover:underline"
                          >
                            {{ row.errorLog.rootCauseMessage }}
                          </span>
                        </td>
                        <!-- スタックトレース：クリックでDialog -->
                        <td class="px-2 py-1">
                          <span
                            @click="
                              openDialog(
                                'Stack Trace',
                                row.errorLog.stackTrace,
                                true,
                              )
                            "
                            class="block max-w-[140px] cursor-pointer truncate font-mono text-blue-500 hover:underline"
                          >
                            {{ row.errorLog.stackTrace }}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>

              <!-- 操作ログ展開行 -->
              <tr
                v-if="
                  row.operationLogs?.length > 0 &&
                  expandedRows[row.traceId]?.operation
                "
                :key="row.traceId + '-op'"
              >
                <td colspan="15" class="bg-blue-50 px-6 py-3">
                  <div class="mb-2 text-xs font-semibold text-blue-700">
                    Operation Logs
                  </div>
                  <table class="w-full text-xs">
                    <thead>
                      <tr class="text-blue-600">
                        <th class="px-2 py-1 text-left">Module</th>
                        <th class="px-2 py-1 text-left">Sub Module</th>
                        <th class="px-2 py-1 text-left">Operation Type</th>
                        <th class="px-2 py-1 text-left">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="(op, idx) in row.operationLogs"
                        :key="idx"
                        class="border-t border-blue-100"
                      >
                        <td class="px-2 py-1">{{ op.module }}</td>
                        <td class="px-2 py-1">{{ op.subModule }}</td>
                        <td class="px-2 py-1">{{ op.operationType }}</td>
                        <td class="px-2 py-1">{{ op.description }}</td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <!-- ページネーション -->
      <div
        v-if="total > 0"
        class="flex items-center justify-between border-t px-5 py-3"
      >
        <span class="text-xs text-gray-500">
          Page {{ form.page }} / {{ totalPages() }} &nbsp;·&nbsp;
          {{ total }} records
        </span>
        <div class="flex items-center gap-1">
          <button
            @click="handlePageChange(1)"
            :disabled="form.page === 1"
            class="rounded border px-2 py-1 text-xs hover:bg-gray-100 disabled:opacity-40"
          >
            «
          </button>
          <button
            @click="handlePageChange(form.page - 1)"
            :disabled="form.page === 1"
            class="rounded border px-2 py-1 text-xs hover:bg-gray-100 disabled:opacity-40"
          >
            ‹
          </button>
          <template v-for="p in totalPages()" :key="p">
            <button
              v-if="Math.abs(p - form.page) <= 2"
              @click="handlePageChange(p)"
              :class="
                p === form.page
                  ? 'border-blue-500 bg-blue-500 text-white'
                  : 'hover:bg-gray-100'
              "
              class="rounded border px-2.5 py-1 text-xs"
            >
              {{ p }}
            </button>
          </template>
          <button
            @click="handlePageChange(form.page + 1)"
            :disabled="form.page >= totalPages()"
            class="rounded border px-2 py-1 text-xs hover:bg-gray-100 disabled:opacity-40"
          >
            ›
          </button>
          <button
            @click="handlePageChange(totalPages())"
            :disabled="form.page >= totalPages()"
            class="rounded border px-2 py-1 text-xs hover:bg-gray-100 disabled:opacity-40"
          >
            »
          </button>
        </div>
        <div class="flex items-center gap-2 text-xs text-gray-500">
          Per page
          <select
            v-model="form.size"
            @change="handleSearch"
            class="rounded border px-1 py-0.5 text-xs"
          >
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
        </div>
      </div>
    </div>

    <!-- テキスト全文表示Dialog -->
    <div
      v-if="dialog.visible"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      @click.self="closeDialog"
    >
      <div
        class="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-lg bg-white shadow-xl"
      >
        <!-- Dialogヘッダー -->
        <div class="flex items-center justify-between border-b px-5 py-3">
          <span class="font-semibold text-gray-700">{{ dialog.title }}</span>
          <button
            @click="closeDialog"
            class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            ✕
          </button>
        </div>
        <!-- Dialogコンテンツ -->
        <div class="overflow-auto p-5">
          <pre
            v-if="dialog.isCode"
            class="rounded bg-gray-50 p-3 font-mono text-xs break-all whitespace-pre-wrap text-gray-800"
            >{{ dialog.content }}</pre
          >
          <p v-else class="text-sm break-all text-gray-700">
            {{ dialog.content }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
