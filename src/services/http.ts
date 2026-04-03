// Axios ベースの HTTP クライアント
// - アクセストークンを自動付与（Authorization: Bearer）
// - 401 応答時に Cookie のリフレッシュトークンで再取得し、元リクエストを 1 回だけ再試行
// - 失敗時はトークンを破棄し、ログイン画面へリダイレクト（redirect クエリ付き）
// - リフレッシュトークンは HttpOnly Cookie で管理（JS からは読み取り不可）
// - ビジネスエラー・ネットワークエラー時は vue-sonner でトースト通知を表示
import { toast } from 'vue-sonner'
import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
  type AxiosRequestHeaders,
  type AxiosResponse,
} from 'axios'
import { z } from 'zod'
import { ResultSchema } from '@/schemas/common'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

// API ベース URL（.env から取得、未設定なら /api）
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api'
// アクセストークンを再発行するエンドポイント（Cookie の refreshToken を使用）
const refreshEndpoint = '/auth/refresh'
// ログアウトエンドポイント
const logoutEndpoint = '/auth/logout'
// CSRF トークン Cookie 名（サーバー側で発行）
const csrfCookieName = 'csrfToken'

// 通常の API 通信用インスタンス
// withCredentials: true で Cookie（csrfToken など）をクロスオリジンリクエストに含める
const http: AxiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
})

// リフレッシュ用に分離したインスタンス（無限ループ防止のため）
// withCredentials: true で Cookie を送信
const refreshClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
})

// アクセストークンの型（リフレッシュトークンは Cookie で管理）
type AccessTokenData = {
  accessToken: string
  expiresIn?: number
}

// アクセストークンを Pinia（優先）→ sessionStorage の順で取得
function getAccessToken(): string | null {
  try {
    const store = useAuthStore?.()
    const t = store?.accessToken
    return t || sessionStorage.getItem('accessToken')
  } catch {
    return sessionStorage.getItem('accessToken')
  }
}

// アクセストークンを Pinia に反映しつつ sessionStorage にも保存
function setAccessToken(payload: AccessTokenData) {
  try {
    const store = useAuthStore?.()
    if (store?.setAccessToken) {
      store.setAccessToken(payload.accessToken)
      return
    }
  } catch {}
  sessionStorage.setItem('accessToken', payload.accessToken)
}

// トークンを完全破棄（サインアウト時や再取得失敗時）
function clearTokens() {
  try {
    const store = useAuthStore?.()
    if (store?.clearTokens) {
      store.clearTokens()
      return
    }
  } catch {}
  sessionStorage.removeItem('accessToken')
}

// 指定 URL がリフレッシュ用かどうかを判定（自己参照を避ける）
function isRefreshRequest(url?: string) {
  return typeof url === 'string' && url.includes(refreshEndpoint)
}

// 指定 URL がログアウト用かどうかを判定
function isLogoutRequest(url?: string) {
  return typeof url === 'string' && url.includes(logoutEndpoint)
}

// リクエストインターセプター：Authorization・CSRF・標準ヘッダーを付与
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken()
    config.headers = (config.headers ?? {}) as AxiosRequestHeaders
    const headers = config.headers as AxiosRequestHeaders
    // リフレッシュ・ログアウトリクエスト以外に Authorization を付与
    if (
      token &&
      !isRefreshRequest(config.url) &&
      !isLogoutRequest(config.url)
    ) {
      ;(headers as Record<string, string>).Authorization = `Bearer ${token}`
    }
    // GET・HEAD・OPTIONS 以外のリクエストに CSRF トークンを付与
    // Spring Security の CookieCsrfTokenRepository が Cookie から読み取った値と照合する
    const method = (config.method ?? 'get').toLowerCase()
    if (!['get', 'head', 'options'].includes(method)) {
      const csrfToken = readCookie(csrfCookieName)
      if (csrfToken) {
        ;(headers as Record<string, string>)['X-CSRF-Token'] = csrfToken
      }
    }
    if (!(headers as Record<string, string>)['Content-Type']) {
      ;(headers as Record<string, string>)['Content-Type'] = 'application/json'
    }
    ;(headers as Record<string, string>)['Accept'] = 'application/json'
    return config
  },
  (error) => Promise.reject(error),
)

// レスポンスから accessToken を取り出すパーサ
function extractAccessToken(data: unknown): AccessTokenData | null {
  if (typeof data !== 'object' || data === null) return null
  const d = data as Record<string, unknown>
  const accessToken = d.accessToken
  if (typeof accessToken !== 'string' || !accessToken) return null
  const expiresIn = typeof d.expiresIn === 'number' ? d.expiresIn : undefined
  return { accessToken, expiresIn }
}

// 同時に複数の 401 が発生してもリフレッシュは 1 回だけ走るようにするためのガード
let refreshPromise: Promise<string | null> | null = null

// Cookie から CSRF トークンを読み取る
function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

// アクセストークンを再取得し、成功したら保存して返す
async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise
  const csrfToken = readCookie(csrfCookieName)
  refreshPromise = refreshClient
    .post(refreshEndpoint, null, {
      headers: { 'X-CSRF-Token': csrfToken ?? '' },
    })
    .then((res) => {
      // Zod の ResultSchema で統一レスポンス形式を検証する
      const parsed = ResultSchema(z.unknown()).safeParse(res.data)
      if (parsed.success) {
        const { code, data } = parsed.data
        // code が 0 または 200 の場合のみ成功とみなす
        const ok = code === 0 || code === 200
        if (!ok) return null
        const tokenData = extractAccessToken(data)
        if (!tokenData) return null
        setAccessToken(tokenData)
        return tokenData.accessToken
      }
      // ResultSchema に一致しない場合、直接 data から accessToken を抽出する（後方互換性）
      const tokenData = extractAccessToken(res.data)
      if (!tokenData) return null
      setAccessToken(tokenData)
      return tokenData.accessToken
    })
    .catch(() => null)
    .finally(() => {
      refreshPromise = null
    })
  return refreshPromise
}

// レスポンスインターセプター：
// - Zod の ResultSchema でビジネスレスポンス形式を検証する
// - ビジネスコード（code）が 200/0 以外の場合、トースト通知を表示してエラーを投げる
// - 401 の場合：一度だけリフレッシュして元リクエストを再試行
// - 再取得できない場合：トークン破棄→ログインへ遷移
// - その他のエラー：トースト通知を表示してエラーを投げる
http.interceptors.response.use(
  (response: AxiosResponse) => {
    // Zod の ResultSchema で統一レスポンス形式を検証する
    const parsed = ResultSchema(z.unknown()).safeParse(response.data)
    if (parsed.success) {
      const { code, message } = parsed.data
      // code が 0 または 200 の場合のみ成功とみなす
      const ok = code === 0 || code === 200
      if (!ok) {
        const errMsg = message ?? 'サービスエラー'
        // ビジネスエラーをトースト通知で表示
        toast.error(errMsg)
        return Promise.reject(new Error(errMsg))
      }
    }
    // ResultSchema に一致しない場合は、そのまま返す（非統一レスポンス形式の API 用）
    return response
  },
  async (error) => {
    const status = error?.response?.status
    if (status === 401) {
      const original = error?.config as
        | (InternalAxiosRequestConfig & { _retry?: boolean })
        | undefined
      if (original && !original._retry && !isRefreshRequest(original.url)) {
        // 二重再試行を避けるためのフラグ
        original._retry = true
        const newAccessToken = await refreshAccessToken()
        if (newAccessToken) {
          original.headers = (original.headers ?? {}) as AxiosRequestHeaders
          ;(original.headers as Record<string, string>).Authorization =
            `Bearer ${newAccessToken}`
          // 更新後に同じリクエストを再実行
          return http(original)
        }
      }
      // リフレッシュ不可：セッション終了として扱う
      clearTokens()
      const current = router?.currentRoute?.value?.fullPath ?? '/'
      if (router) {
        router.replace({ path: '/login', query: { redirect: current } })
      }
    }
    const msg =
      error?.response?.data?.message ?? error?.message ?? 'ネットワークエラー'
    // ネットワークエラーや予期しないエラーをトースト通知で表示
    toast.error(msg)
    return Promise.reject(new Error(msg))
  },
)

// ログアウト関数：サーバーに通知して Cookie を削除
async function logout(): Promise<void> {
  const csrfToken = readCookie(csrfCookieName)
  try {
    await refreshClient.post(logoutEndpoint, null, {
      headers: { 'X-CSRF-Token': csrfToken ?? '' },
    })
  } catch {
    // ログアウト API が失敗してもクライアント側のトークンは削除
  } finally {
    // トークンをクリア（Pinia ストア + sessionStorage）
    clearTokens()
    // ログアウト済みフラグを sessionStorage に書き込む
    // window.location.href でリロードされた後も残り、silentRefresh を抑制する
    sessionStorage.setItem('logged_out', '1')
    // window.location.href による強制リダイレクト：
    // - Vue Router の replace() はコンポーネントを再マウントしないため、
    //   画面が切り替わらない場合がある
    // - 強制リロードにより、メモリ上のすべての状態（Pinia・キャッシュ等）を完全にリセットする
    window.location.href = '/login'
  }
}

// サイレントリフレッシュ：アプリ起動時に呼び出し、
// 既存のリフレッシュトークンでアクセストークンを取得
async function silentRefresh(): Promise<string | null> {
  // 既にアクセストークンがある場合はスキップ
  const existingToken = getAccessToken()
  if (existingToken) {
    return existingToken
  }
  // リフレッシュトークン（Cookie）がある場合のみ試行
  return refreshAccessToken()
}

export default http
export {
  refreshAccessToken,
  logout,
  silentRefresh,
  setAccessToken,
  clearTokens,
}
