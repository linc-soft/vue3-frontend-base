<script setup lang="ts">
// ログインページコンポーネント
// - ユーザー認証フォームを提供する
// - Zod スキーマによるフォームバリデーション
// - バックエンド POST /api/auth/login を呼び出してログイン処理を行う
import { ref, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { loginApi } from '@/services/auth'
import { LoginFormSchema } from '@/schemas/auth'
import { flattenError } from 'zod'

// 認証ストアのインスタンスを取得
const authStore = useAuthStore()
// ルーターインスタンスを取得（ページ遷移に使用）
const router = useRouter()
// 現在のルート情報を取得（redirect クエリパラメータの読み取りに使用）
const route = useRoute()

// ===== 響応式状態 =====
// ユーザー名入力値
const username = ref<string>('')
// パスワード入力値
const password = ref<string>('')
// ログインリクエスト処理中フラグ
const isLoading = ref<boolean>(false)
// サーバーサイド・ネットワークエラーメッセージ
const serverError = ref<string>('')
// ユーザー名フィールドのバリデーションエラー
const usernameError = ref<string>('')
// パスワードフィールドのバリデーションエラー
const passwordError = ref<string>('')

// ===== テンプレート参照 =====
// ユーザー名入力要素への参照（自動フォーカスに使用）
const usernameInputRef = ref<HTMLInputElement | null>(null)
// パスワード入力要素への参照（ログイン失敗後の再フォーカスに使用）
const passwordInputRef = ref<HTMLInputElement | null>(null)

// ===== ライフサイクル =====
// マウント後にユーザー名入力欄へ自動フォーカス
onMounted(() => {
  usernameInputRef.value?.focus()
})

// ===== メソッド =====

/**
 * フォームバリデーション（Zod スキーマを使用）
 * 各フィールドの入力値を検証し、エラーメッセージを設定する
 * @returns バリデーション通過の場合 true、失敗の場合 false
 */
function validate(): boolean {
  // Zod の safeParse を使用してフィールドエラーを取得
  const result = LoginFormSchema.safeParse({
    username: username.value,
    password: password.value,
  })
  if (!result.success) {
    const { fieldErrors } = flattenError(result.error)
    usernameError.value = fieldErrors.username?.[0] ?? ''
    passwordError.value = fieldErrors.password?.[0] ?? ''
    return false
  }
  // バリデーション成功時はエラーをクリア
  usernameError.value = ''
  passwordError.value = ''
  return true
}

/**
 * フィールドエラーをクリアする
 * ユーザーが入力を修正した際に対応フィールドのエラーを消去する
 * @param field クリア対象のフィールド名
 */
function clearFieldError(field: 'username' | 'password'): void {
  // 対応フィールドのエラーメッセージをクリア
  if (field === 'username') {
    usernameError.value = ''
  } else {
    passwordError.value = ''
  }
}

/**
 * フォーム送信ハンドラー
 * バリデーション → ログイン API 呼び出し → 成功/失敗処理を行う
 */
async function handleSubmit(): Promise<void> {
  // サーバーエラーをリセット
  serverError.value = ''
  // バリデーション失敗時は処理を中断
  if (!validate()) return

  // ローディング状態を開始（全コントロールを無効化）
  isLoading.value = true
  try {
    // ログイン API を呼び出す
    const data = await loginApi({
      username: username.value,
      password: password.value,
    })
    // 認証情報をストアに保存
    authStore.setAccessToken(data.accessToken)
    authStore.setUserInfo(data.userInfo)
    // redirect パラメータがあればそのパスへ、なければホームへ遷移
    // 空文字列の場合もホームへ遷移する（セキュリティ上の考慮）
    const redirect = route.query.redirect as string | undefined
    router.push(redirect || '/')
  } catch {
    // エラー処理：パスワードをクリアして再フォーカス
    // （エラートーストは http.ts のインターセプターが表示済み）
    password.value = ''
    await nextTick()
    passwordInputRef.value?.focus()
  } finally {
    // ローディング状態を終了（全コントロールを再有効化）
    isLoading.value = false
  }
}
</script>

<template>
  <!-- ログインページ：画面全体を縦横中央に配置 -->
  <div class="flex min-h-screen items-center justify-center bg-gray-50 px-4">
    <!-- ログインカード：角丸・シャドウ付きのカードレイアウト -->
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
      <!-- ページタイトル -->
      <h1 class="mb-8 text-center text-2xl font-bold text-gray-800">登录</h1>

      <!-- ログインフォーム（語義的 HTML 要素を使用） -->
      <form @submit.prevent="handleSubmit" novalidate>
        <!-- ===== ユーザー名フィールド ===== -->
        <div class="mb-5">
          <!-- ユーザー名ラベル（可視ラベルを提供） -->
          <label
            for="username-input"
            class="mb-1 block text-sm font-medium text-gray-700"
          >
            ユーザー名
          </label>
          <!-- ユーザー名入力欄 -->
          <!-- aria-describedby でエラー要素と関連付け -->
          <input
            id="username-input"
            ref="usernameInputRef"
            v-model="username"
            type="text"
            placeholder="ユーザー名を入力してください"
            :disabled="isLoading"
            :aria-describedby="usernameError ? 'username-error' : undefined"
            :aria-invalid="usernameError ? 'true' : undefined"
            class="w-full rounded-lg border px-4 py-2.5 text-gray-800 placeholder-gray-400 transition-colors duration-200"
            :class="[
              usernameError
                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200',
              'focus:ring-2 focus:outline-none',
              isLoading ? 'cursor-not-allowed bg-gray-100' : 'bg-white',
            ]"
            @input="clearFieldError('username')"
          />
          <!-- ユーザー名バリデーションエラー（aria-describedby で関連付け） -->
          <p
            v-if="usernameError"
            id="username-error"
            class="mt-1.5 text-sm text-red-600"
            role="alert"
          >
            {{ usernameError }}
          </p>
        </div>

        <!-- ===== パスワードフィールド ===== -->
        <div class="mb-5">
          <!-- パスワードラベル（可視ラベルを提供） -->
          <label
            for="password-input"
            class="mb-1 block text-sm font-medium text-gray-700"
          >
            パスワード
          </label>
          <!-- パスワード入力欄（type="password" で入力内容を隠す） -->
          <!-- aria-describedby でエラー要素と関連付け -->
          <input
            id="password-input"
            ref="passwordInputRef"
            v-model="password"
            type="password"
            placeholder="パスワードを入力してください"
            :disabled="isLoading"
            :aria-describedby="passwordError ? 'password-error' : undefined"
            :aria-invalid="passwordError ? 'true' : undefined"
            class="w-full rounded-lg border px-4 py-2.5 text-gray-800 placeholder-gray-400 transition-colors duration-200"
            :class="[
              passwordError
                ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200',
              'focus:ring-2 focus:outline-none',
              isLoading ? 'cursor-not-allowed bg-gray-100' : 'bg-white',
            ]"
            @input="clearFieldError('password')"
            @keydown.enter="handleSubmit"
          />
          <!-- パスワードバリデーションエラー（aria-describedby で関連付け） -->
          <p
            v-if="passwordError"
            id="password-error"
            class="mt-1.5 text-sm text-red-600"
            role="alert"
          >
            {{ passwordError }}
          </p>
        </div>

        <!-- ===== サーバーエラー表示エリア ===== -->
        <!-- aria-live="polite" でスクリーンリーダーに通知 -->
        <div
          v-if="serverError"
          aria-live="polite"
          class="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3"
        >
          <p class="text-sm text-red-600">{{ serverError }}</p>
        </div>

        <!-- ===== ログインボタン ===== -->
        <button
          type="submit"
          :disabled="isLoading"
          class="w-full rounded-lg px-4 py-2.5 font-semibold text-white transition-all duration-200 focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:outline-none"
          :class="[
            isLoading
              ? 'cursor-not-allowed bg-blue-400'
              : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800',
          ]"
        >
          <!-- ローディング中はスピナーとテキストを表示 -->
          <span v-if="isLoading" class="flex items-center justify-center gap-2">
            <svg
              class="h-4 w-4 animate-spin text-white"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              />
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            ログイン中...
          </span>
          <!-- 通常時のボタンテキスト -->
          <span v-else>ログイン</span>
        </button>
      </form>
    </div>
  </div>
</template>
