<template>
  <div class="container mx-auto p-4">
    <h1 class="mb-4 text-2xl font-bold">API Test Page</h1>

    <div class="mb-4">
      <label for="method" class="block text-sm font-medium text-gray-700"
        >Method</label
      >
      <select
        v-model="selectedMethod"
        id="method"
        class="mt-1 block w-full rounded-md border-gray-300 py-2 pr-10 pl-3 text-base focus:border-indigo-500 focus:ring-indigo-500 focus:outline-none sm:text-sm"
      >
        <option value="GET">GET</option>
        <option value="POST">POST</option>
        <option value="PUT">PUT</option>
        <option value="DELETE">DELETE</option>
      </select>
    </div>

    <div class="mb-4">
      <label for="payload" class="block text-sm font-medium text-gray-700"
        >Payload (JSON for POST/PUT, Query Param for GET/DELETE)</label
      >
      <textarea
        v-model="payload"
        id="payload"
        rows="4"
        class="mt-1 block w-full rounded-md border border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
        placeholder='{"key": "value"} or just "value"'
      ></textarea>
    </div>

    <button
      @click="sendRequest"
      class="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none"
    >
      Send Request
    </button>
    <button
      @click="doLogout"
      class="ml-3 inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:outline-none"
    >
      ログアウト
    </button>

    <div v-if="response" class="mt-8">
      <h2 class="mb-2 text-xl font-bold">Response</h2>
      <pre class="overflow-auto rounded bg-gray-100 p-4">{{
        JSON.stringify(response, null, 2)
      }}</pre>
    </div>

    <div v-if="error" class="mt-8 text-red-600">
      <h2 class="mb-2 text-xl font-bold">Error</h2>
      <pre class="overflow-auto rounded bg-red-50 p-4">{{ error }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import http, { logout } from '@/services/http'

const selectedMethod = ref('GET')
const payload = ref('')
const response = ref<unknown>(null)
const error = ref<string | null>(null)

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'

const sendRequest = async () => {
  response.value = null
  error.value = null

  try {
    let res
    const url = `${apiBaseUrl}/test/${selectedMethod.value.toLowerCase()}`

    // Parse payload if possible
    let data = {}
    let params = {}

    if (selectedMethod.value === 'POST' || selectedMethod.value === 'PUT') {
      try {
        data = payload.value ? JSON.parse(payload.value) : {}
      } catch {
        alert('Invalid JSON payload')
        return
      }
    } else {
      // For GET/DELETE, treat payload as a query param named 'param' or 'id'
      if (payload.value) {
        if (selectedMethod.value === 'DELETE') {
          params = { id: payload.value }
        } else {
          params = { param: payload.value }
        }
      }
    }

    switch (selectedMethod.value) {
      case 'GET':
        res = await http.get(url, { params })
        break
      case 'POST':
        res = await http.post(url, data)
        break
      case 'PUT':
        res = await http.put(url, data)
        break
      case 'DELETE':
        res = await http.delete(url, { params })
        break
    }

    response.value = res?.data
  } catch (err: unknown) {
    const e = err as { response?: { data?: unknown }; message?: string }
    error.value = e.response
      ? JSON.stringify(e.response.data)
      : (e.message ?? '未知エラー')
  }
}
// ログアウトAPIのテスト用ハンドラ
// http.ts の logout() を使用して以下を一括処理する：
// 1. Cookie から csrfToken を読み取り X-CSRF-Token ヘッダーに付与して POST /auth/logout を呼び出す
// 2. Pinia ストアおよび sessionStorage からアクセストークンを削除
// 3. ログインページへリダイレクト
const doLogout = async () => {
  response.value = null
  error.value = null
  try {
    await logout()
    // logout() 内でリダイレクトが行われるため、通常はここには到達しない
    response.value = { message: 'ログアウトしました' }
  } catch (err: unknown) {
    const e = err as { response?: { data?: unknown }; message?: string }
    error.value = e.response
      ? JSON.stringify(e.response.data)
      : (e.message ?? '未知エラー')
  }
}
</script>
