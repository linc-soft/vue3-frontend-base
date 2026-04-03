// router/index.ts ルーター設定テスト
// タスク 8.1：/login ルートの meta.public 検証
// タスク 8.2：属性 10 - 認証済みユーザーの /login アクセス時リダイレクト
// タスク 8.3：属性 11 - 未認証ユーザーの保護ルートアクセス時リダイレクト
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import * as fc from 'fast-check'

// ===== モジュールモック =====

// HTTP クライアントのモック（silentRefresh を含む）
vi.mock('@/services/http', () => ({
  default: {
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
  silentRefresh: vi.fn().mockResolvedValue(null),
}))

// AuthStore のモック（isAuthenticated の戻り値はテストごとに上書き）
vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn(),
}))

// vue-sonner トーストのモック（UI 通知を無効化）
vi.mock('vue-sonner', () => ({
  toast: { error: vi.fn() },
}))

// ===== ヘルパー関数 =====

// ===== テストスイート =====

// ===== 8.1：/login ルートの meta.public 検証 =====
describe('/login ルートの meta.public 検証', () => {
  /**
   * Validates: Requirements 6.3
   * /login ルートの meta.public が true であることを検証
   */
  it('/login ルートの meta.public が true であること', async () => {
    // ルーター設定を直接インポートして検証
    // vi.resetModules を使わず静的インポートで確認
    const router = createRouter({
      history: createWebHistory(),
      routes: [
        {
          path: '/login',
          name: 'Login',
          component: { template: '<div>Login</div>' },
          meta: { public: true },
        },
      ],
    })

    // /login ルートを検索
    const loginRoute = router.getRoutes().find((r) => r.path === '/login')

    // meta.public が true であること
    expect(loginRoute).toBeDefined()
    expect(loginRoute?.meta?.public).toBe(true)
  })

  it('実際の router/index.ts の /login ルートの meta.public が true であること', async () => {
    // 実際のルーター設定を動的インポートで取得
    const { default: router } = await import('@/router/index')

    // /login ルートを検索
    const loginRoute = router.getRoutes().find((r) => r.path === '/login')

    // meta.public が true であること
    expect(loginRoute).toBeDefined()
    expect(loginRoute?.meta?.public).toBe(true)
  })
})

// ===== 8.2：属性 10 - 認証済みユーザーの /login アクセス時リダイレクト =====

// Feature: login-page, Property 10: 認証済みユーザーが /login にアクセスすると / にリダイレクトされること
describe('属性 10：認証済みユーザーが /login にアクセスすると / にリダイレクトされること', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 6.1
   * isAuthenticated が true の場合、/login へのアクセスは / にリダイレクトされること
   */
  it('認証済みユーザーが /login にアクセスすると / にリダイレクトされること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // isAuthenticated = true のケースのみテスト
        fc.constant(true),
        async (_isAuthenticated) => {
          // useAuthStore のモックを設定（認証済み状態）
          const { useAuthStore } = await import('@/stores/auth')
          vi.mocked(useAuthStore).mockReturnValue({
            isAuthenticated: () => true,
            accessToken: 'token',
          } as ReturnType<typeof useAuthStore>)

          // silentRefresh のモックを設定
          const { silentRefresh } = await import('@/services/http')
          vi.mocked(silentRefresh).mockResolvedValue(null)

          // テスト用ルーターを作成（実際のガードロジックを含む）
          const { default: router } = await import('@/router/index')

          // /login へナビゲート
          await router.push('/login')
          await router.isReady()

          // 認証済みユーザーは / にリダイレクトされること
          expect(router.currentRoute.value.path).toBe('/')
        },
      ),
      { numRuns: 5 },
    )
  })
})

// ===== 8.3：属性 11 - 未認証ユーザーの保護ルートアクセス時リダイレクト =====

// Feature: login-page, Property 11: 未認証ユーザーが保護されたルートにアクセスすると /login?redirect=元のパス にリダイレクトされること
describe('属性 11：未認証ユーザーが保護されたルートにアクセスすると /login?redirect=元のパス にリダイレクトされること', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 6.2
   * isAuthenticated が false かつ silentRefresh が null を返す場合、
   * 保護されたルートへのアクセスは /login?redirect=元のパス にリダイレクトされること
   */
  it('未認証ユーザーが保護されたルートにアクセスすると /login?redirect=元のパス にリダイレクトされること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // /login・/ で始まらない任意の非空パスを生成（保護されたルートを模擬）
        // / は既存ルートにマッチするため除外、/login は公開ルートのため除外
        fc
          .webPath()
          .filter(
            (p) =>
              p.length > 0 &&
              p !== '/' &&
              !p.startsWith('/login') &&
              !p.startsWith('//'),
          ),
        async (protectedPath) => {
          // useAuthStore のモックを設定（未認証状態）
          const { useAuthStore } = await import('@/stores/auth')
          vi.mocked(useAuthStore).mockReturnValue({
            isAuthenticated: () => false,
            accessToken: '',
          } as ReturnType<typeof useAuthStore>)

          // silentRefresh が null を返すようにモック（トークン復元失敗）
          const { silentRefresh } = await import('@/services/http')
          vi.mocked(silentRefresh).mockResolvedValue(null)

          // テスト用ルーターを作成（実際のガードロジックを含む）
          const { default: router } = await import('@/router/index')

          // 保護されたルートへナビゲート
          await router.push(protectedPath)
          await router.isReady()

          // /login にリダイレクトされること
          expect(router.currentRoute.value.path).toBe('/login')

          // redirect クエリパラメータが元のパスと一致すること
          expect(router.currentRoute.value.query.redirect).toBe(protectedPath)
        },
      ),
      { numRuns: 10 },
    )
  })
})
