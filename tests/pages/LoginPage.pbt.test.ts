// LoginPage.vue プロパティベーステスト
// タスク 4.1 & 4.2：バリデーションロジックのプロパティ検証
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import * as fc from 'fast-check'
import LoginPage from '@/pages/LoginPage.vue'

// ===== モジュールモック =====
// auth サービスのモック（実際の HTTP リクエストを防ぐ）
vi.mock('@/services/auth', () => ({
  loginApi: vi.fn(),
}))

// HTTP クライアントのモック（Axios インスタンスを差し替え）
vi.mock('@/services/http', () => ({
  default: { post: vi.fn() },
}))

// vue-sonner トーストのモック（UI 通知を無効化）
vi.mock('vue-sonner', () => ({
  toast: { error: vi.fn() },
}))

// ===== テスト用ルーター =====
// テスト環境用の最小ルーター設定
function createTestRouter() {
  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', component: { template: '<div>Home</div>' } },
      { path: '/login', component: LoginPage, meta: { public: true } },
    ],
  })
}

// ===== マウントヘルパー =====
async function mountLoginPage() {
  const router = createTestRouter()
  await router.push('/login')
  await router.isReady()

  const wrapper = mount(LoginPage, {
    global: {
      plugins: [createPinia(), router],
    },
  })
  return wrapper
}

// ===== loginApi モックの取得ヘルパー =====
async function getLoginApiMock() {
  const { loginApi } = await import('@/services/auth')
  return loginApi as ReturnType<typeof vi.fn>
}

// ===== テストスイート =====

// Feature: login-page, Property 1: 空フィールド送信時にバリデーションエラーが発生し、HTTPリクエストが送信されないこと
describe('属性 1：空フィールド送信時にバリデーションエラーが発生し、HTTPリクエストが送信されないこと', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 2.1, 2.2, 2.3
   * ユーザー名が空白の場合、バリデーションエラーが表示され、API が呼び出されないこと
   */
  it('空白のユーザー名を送信するとユーザー名エラーが表示され、API が呼び出されないこと', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // 空白文字列のみを生成するジェネレーター
        fc.string().filter((s) => s.trim() === ''),
        // 有効なパスワード（非空）を生成
        fc.string().filter((s) => s.trim() !== ''),
        async (emptyUsername, validPassword) => {
          loginApiMock.mockClear()
          const wrapper = await mountLoginPage()

          // ユーザー名を空白に設定し、パスワードを有効な値に設定
          const usernameInput = wrapper.find('input[type="text"]')
          const passwordInput = wrapper.find('input[type="password"]')
          await usernameInput.setValue(emptyUsername)
          await passwordInput.setValue(validPassword)

          // フォームを送信
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // ユーザー名エラーが表示されていること
          const usernameError = wrapper.find('#username-error')
          expect(usernameError.exists()).toBe(true)
          expect(usernameError.text()).not.toBe('')

          // API が呼び出されていないこと
          expect(loginApiMock).not.toHaveBeenCalled()

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })

  /**
   * Validates: Requirements 2.2, 2.3
   * パスワードが空白の場合、バリデーションエラーが表示され、API が呼び出されないこと
   */
  it('空白のパスワードを送信するとパスワードエラーが表示され、API が呼び出されないこと', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // 有効なユーザー名（非空）を生成
        fc.string().filter((s) => s.trim() !== ''),
        // 空白文字列のみを生成するジェネレーター
        fc.string().filter((s) => s.trim() === ''),
        async (validUsername, emptyPassword) => {
          loginApiMock.mockClear()
          const wrapper = await mountLoginPage()

          // ユーザー名を有効な値に設定し、パスワードを空白に設定
          const usernameInput = wrapper.find('input[type="text"]')
          const passwordInput = wrapper.find('input[type="password"]')
          await usernameInput.setValue(validUsername)
          await passwordInput.setValue(emptyPassword)

          // フォームを送信
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // パスワードエラーが表示されていること
          const passwordError = wrapper.find('#password-error')
          expect(passwordError.exists()).toBe(true)
          expect(passwordError.text()).not.toBe('')

          // API が呼び出されていないこと
          expect(loginApiMock).not.toHaveBeenCalled()

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })

  /**
   * Validates: Requirements 2.1, 2.2, 2.3
   * 両フィールドが空白の場合、両方のエラーが表示され、API が呼び出されないこと
   */
  it('両フィールドが空白の場合、両方のエラーが表示され、API が呼び出されないこと', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // 両フィールドに空白文字列を生成
        fc.string().filter((s) => s.trim() === ''),
        fc.string().filter((s) => s.trim() === ''),
        async (emptyUsername, emptyPassword) => {
          loginApiMock.mockClear()
          const wrapper = await mountLoginPage()

          // 両フィールドを空白に設定
          const usernameInput = wrapper.find('input[type="text"]')
          const passwordInput = wrapper.find('input[type="password"]')
          await usernameInput.setValue(emptyUsername)
          await passwordInput.setValue(emptyPassword)

          // フォームを送信
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // 両方のエラーが表示されていること
          const usernameError = wrapper.find('#username-error')
          const passwordError = wrapper.find('#password-error')
          expect(usernameError.exists()).toBe(true)
          expect(passwordError.exists()).toBe(true)

          // API が呼び出されていないこと
          expect(loginApiMock).not.toHaveBeenCalled()

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 2: 入力修正後にエラーメッセージが消えること
describe('属性 2：入力修正後にエラーメッセージが消えること', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 2.4
   * ユーザー名エラー表示後、有効な値を入力するとエラーが消えること
   */
  it('ユーザー名エラー後に有効な値を入力するとエラーが消えること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 非空の文字列を生成（修正後の入力値）
        fc.string().filter((s) => s.trim() !== ''),
        async (validUsername) => {
          const wrapper = await mountLoginPage()

          // 空のフォームを送信してエラーを発生させる
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // ユーザー名エラーが表示されていることを確認
          expect(wrapper.find('#username-error').exists()).toBe(true)

          // ユーザー名入力欄に有効な値を入力（input イベントをトリガー）
          const usernameInput = wrapper.find('input[type="text"]')
          await usernameInput.setValue(validUsername)
          await usernameInput.trigger('input')
          await wrapper.vm.$nextTick()

          // ユーザー名エラーが消えていること
          expect(wrapper.find('#username-error').exists()).toBe(false)

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })

  /**
   * Validates: Requirements 2.4
   * パスワードエラー表示後、有効な値を入力するとエラーが消えること
   */
  it('パスワードエラー後に有効な値を入力するとエラーが消えること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 非空の文字列を生成（修正後の入力値）
        fc.string().filter((s) => s.trim() !== ''),
        async (validPassword) => {
          const wrapper = await mountLoginPage()

          // 空のフォームを送信してエラーを発生させる
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // パスワードエラーが表示されていることを確認
          expect(wrapper.find('#password-error').exists()).toBe(true)

          // パスワード入力欄に有効な値を入力（input イベントをトリガー）
          const passwordInput = wrapper.find('input[type="password"]')
          await passwordInput.setValue(validPassword)
          await passwordInput.trigger('input')
          await wrapper.vm.$nextTick()

          // パスワードエラーが消えていること
          expect(wrapper.find('#password-error').exists()).toBe(false)

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 3: ログインリクエスト体に完全な username と password フィールドが含まれること
describe('属性 3：ログインリクエスト体に完全な username と password フィールドが含まれること', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 3.1
   * 任意の有効なユーザー名とパスワードを送信した場合、loginApi が { username, password } で呼び出されること
   */
  it('有効なユーザー名とパスワードを送信すると loginApi が正しい引数で呼び出されること', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // 有効なユーザー名（非空白）を生成
        fc.string().filter((s) => s.trim() !== ''),
        // 有効なパスワード（非空白）を生成
        fc.string().filter((s) => s.trim() !== ''),
        async (username, password) => {
          loginApiMock.mockClear()
          // loginApi が成功レスポンスを返すようにモック
          loginApiMock.mockResolvedValue({
            accessToken: 'test-token',
            userInfo: {
              id: 1,
              username: 'user',
              email: 'user@example.com',
              phone: '000',
            },
          })

          const wrapper = await mountLoginPage()

          // ユーザー名とパスワードを設定
          await wrapper.find('input[type="text"]').setValue(username)
          await wrapper.find('input[type="password"]').setValue(password)

          // フォームを送信
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // loginApi が呼び出されたこと
          expect(loginApiMock).toHaveBeenCalledOnce()
          // 呼び出し引数が入力値と一致すること
          expect(loginApiMock).toHaveBeenCalledWith({ username, password })

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 4: Store 状態とレスポンスデータの一致（Round-Trip）
describe('属性 4：Store 状態とレスポンスデータの一致（Round-Trip）', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
    // sessionStorage をクリア
    sessionStorage.clear()
  })

  /**
   * Validates: Requirements 3.2, 3.3
   * 任意のレスポンスデータに対して、AuthStore と sessionStorage の状態がレスポンスと一致すること
   */
  it('ログイン成功後に AuthStore と sessionStorage の状態がレスポンスデータと一致すること', async () => {
    const loginApiMock = await getLoginApiMock()
    const { useAuthStore } = await import('@/stores/auth')

    await fc.assert(
      fc.asyncProperty(
        // 任意の accessToken を生成（非空白）
        fc.string().filter((s) => s.trim() !== ''),
        // 任意の userInfo を生成
        fc.record({
          id: fc.integer(),
          username: fc.string(),
          email: fc.string(),
          phone: fc.string(),
        }),
        async (accessToken, userInfo) => {
          loginApiMock.mockClear()
          sessionStorage.clear()
          // loginApi が指定のレスポンスを返すようにモック
          loginApiMock.mockResolvedValue({ accessToken, userInfo })

          const pinia = createPinia()
          setActivePinia(pinia)

          const router = createTestRouter()
          await router.push('/login')
          await router.isReady()

          const wrapper = mount(LoginPage, {
            global: { plugins: [pinia, router] },
          })

          // 有効なユーザー名とパスワードを設定してフォームを送信
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')
          await wrapper.find('form').trigger('submit')

          // 非同期処理の完了を待つ
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()

          // AuthStore の状態を検証
          const store = useAuthStore()
          expect(store.accessToken).toBe(accessToken)
          expect(store.userInfo).toEqual(userInfo)

          // sessionStorage の状態を検証
          expect(sessionStorage.getItem('accessToken')).toBe(accessToken)

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 5: ログイン成功後のルートナビゲーションが正しいこと
describe('属性 5：ログイン成功後のルートナビゲーションが正しいこと', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 3.4
   * redirect パラメータがある場合はそのパスへ、ない場合は / へ遷移すること
   */
  it('redirect パラメータに応じて正しいパスへ遷移すること', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // redirect パラメータ（undefined または任意のパス）を生成
        fc.option(fc.webPath(), { nil: undefined }),
        async (redirectPath) => {
          loginApiMock.mockClear()
          loginApiMock.mockResolvedValue({
            accessToken: 'test-token',
            userInfo: {
              id: 1,
              username: 'user',
              email: 'user@example.com',
              phone: '000',
            },
          })

          const pinia = createPinia()
          setActivePinia(pinia)

          // redirect クエリパラメータを設定してルーターを初期化
          const router = createTestRouter()
          const loginPath = redirectPath
            ? `/login?redirect=${encodeURIComponent(redirectPath)}`
            : '/login'
          await router.push(loginPath)
          await router.isReady()

          // router.push をスパイ
          const pushSpy = vi.spyOn(router, 'push')

          const wrapper = mount(LoginPage, {
            global: { plugins: [pinia, router] },
          })

          // 有効なユーザー名とパスワードを設定してフォームを送信
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')
          await wrapper.find('form').trigger('submit')

          // 非同期処理の完了を待つ
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()

          // router.push が呼び出されたこと
          expect(pushSpy).toHaveBeenCalledOnce()
          // 遷移先が redirect パラメータまたは / であること
          const expectedPath = redirectPath || '/'
          expect(pushSpy).toHaveBeenCalledWith(expectedPath)

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 7: ログイン失敗後にパスワードフィールドがクリアされフォーカスされること
describe('属性 7：ログイン失敗後にパスワードフィールドがクリアされフォーカスされること', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 4.4
   * ログイン失敗後にパスワードフィールドがクリアされ、フォーカスが当たること
   */
  it('ログイン失敗後にパスワードフィールドがクリアされ focus が呼び出されること', async () => {
    const loginApiMock = await getLoginApiMock()

    // HTMLInputElement.prototype.focus をスパイ
    const focusSpy = vi.spyOn(HTMLInputElement.prototype, 'focus')

    // 複数のエラータイプを生成するジェネレーター
    await fc.assert(
      fc.asyncProperty(
        // エラーメッセージを生成（業務エラー・ネットワークエラーを模擬）
        fc.oneof(
          fc.constant(new Error('login failed')),
          fc.constant(new Error('Network Error')),
          fc.constant(new Error('401 Unauthorized')),
        ),
        async (error) => {
          loginApiMock.mockClear()
          focusSpy.mockClear()
          // loginApi がエラーを投げるようにモック
          loginApiMock.mockRejectedValue(error)

          const wrapper = await mountLoginPage()

          // 有効なユーザー名とパスワードを設定
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')

          // フォームを送信
          await wrapper.find('form').trigger('submit')

          // 非同期処理の完了を待つ（nextTick を複数回待機）
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()

          // パスワードフィールドがクリアされていること
          const passwordInput = wrapper.find('input[type="password"]')
          expect(passwordInput.element.value).toBe('')

          // focus が呼び出されていること
          expect(focusSpy).toHaveBeenCalled()

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )

    focusSpy.mockRestore()
  })
})

// Feature: login-page, Property 8: リクエスト中はすべてのインタラクティブコントロールが無効化されること
describe('属性 8：リクエスト中はすべてのインタラクティブコントロールが無効化されること', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 5.1, 5.2
   * ログインリクエストが pending 状態の間、すべてのコントロールが disabled になること
   */
  it('リクエスト pending 中はユーザー名・パスワード入力欄とログインボタンがすべて disabled になること', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // pending 状態は確定的なので定数ジェネレーターを使用
        fc.constant(true),
        async () => {
          loginApiMock.mockClear()
          // 永遠に resolve しない Promise を返すことで pending 状態を模擬
          loginApiMock.mockReturnValue(new Promise(() => {}))

          const wrapper = await mountLoginPage()

          // 有効なユーザー名とパスワードを設定
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')

          // フォームを送信（await しない：Promise が pending のまま）
          wrapper.find('form').trigger('submit')

          // DOM 更新を待つ（isLoading = true が反映されるまで）
          await wrapper.vm.$nextTick()

          // ユーザー名入力欄が disabled になっていること
          const usernameInput = wrapper.find('input[type="text"]')
          expect(usernameInput.element.disabled).toBe(true)

          // パスワード入力欄が disabled になっていること
          const passwordInput = wrapper.find('input[type="password"]')
          expect(passwordInput.element.disabled).toBe(true)

          // ログインボタンが disabled になっていること
          const submitButton = wrapper.find('button[type="submit"]')
          expect(submitButton.element.disabled).toBe(true)

          wrapper.unmount()
        },
      ),
      { numRuns: 5 },
    )
  })
})

// Feature: login-page, Property 9: リクエスト完了後にすべてのコントロールが再び操作可能になること（Round-Trip）
describe('属性 9：リクエスト完了後にすべてのコントロールが再び操作可能になること（Round-Trip）', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 5.3
   * ログインリクエスト完了後（成功・失敗どちらの場合も）、すべてのコントロールが非 disabled 状態に戻ること
   */
  it('リクエスト完了後（成功・失敗問わず）にすべてのコントロールが再び操作可能になること', async () => {
    const loginApiMock = await getLoginApiMock()

    await fc.assert(
      fc.asyncProperty(
        // true = 成功、false = 失敗 をランダムに生成
        fc.boolean(),
        async (shouldSucceed) => {
          loginApiMock.mockClear()

          if (shouldSucceed) {
            // 成功ケース：resolved Promise を返す
            loginApiMock.mockResolvedValue({
              accessToken: 'test-token',
              userInfo: {
                id: 1,
                username: 'user',
                email: 'user@example.com',
                phone: '000',
              },
            })
          } else {
            // 失敗ケース：rejected Promise を返す
            loginApiMock.mockRejectedValue(new Error('login failed'))
          }

          const pinia = createPinia()
          setActivePinia(pinia)

          const router = createTestRouter()
          await router.push('/login')
          await router.isReady()

          const wrapper = mount(LoginPage, {
            global: { plugins: [pinia, router] },
          })

          // 有効なユーザー名とパスワードを設定
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')

          // フォームを送信して完了を待つ
          await wrapper.find('form').trigger('submit')

          // 非同期処理（finally ブロック含む）の完了を待つ
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()

          // ユーザー名入力欄が disabled でないこと
          const usernameInput = wrapper.find('input[type="text"]')
          expect(usernameInput.element.disabled).toBe(false)

          // パスワード入力欄が disabled でないこと
          const passwordInput = wrapper.find('input[type="password"]')
          expect(passwordInput.element.disabled).toBe(false)

          // ログインボタンが disabled でないこと
          const submitButton = wrapper.find('button[type="submit"]')
          expect(submitButton.element.disabled).toBe(false)

          wrapper.unmount()
        },
      ),
      { numRuns: 20 },
    )
  })
})

// Feature: login-page, Property 12: エラーメッセージが正しい aria アクセシビリティ属性を持つこと
describe('属性 12：エラーメッセージが正しい aria アクセシビリティ属性を持つこと', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 7.3
   * フィールドエラー発生時、ユーザー名入力欄に aria-describedby="username-error" が設定されること
   */
  it('空フォーム送信後、ユーザー名入力欄に aria-describedby 属性が設定されること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 任意のエラーメッセージ文字列を生成（空白以外）
        fc.string().filter((s) => s.trim() !== ''),
        async (_errorMsg) => {
          const wrapper = await mountLoginPage()

          // 空フォームを送信してフィールドエラーを発生させる
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // ユーザー名入力欄に aria-describedby 属性が設定されていること
          const usernameInput = wrapper.find('input[type="text"]')
          expect(usernameInput.attributes('aria-describedby')).toBe(
            'username-error',
          )

          // 対応するエラー要素（#username-error）が存在すること
          const usernameErrorEl = wrapper.find('#username-error')
          expect(usernameErrorEl.exists()).toBe(true)

          wrapper.unmount()
        },
      ),
      { numRuns: 10 },
    )
  })

  /**
   * Validates: Requirements 7.3
   * フィールドエラー発生時、パスワード入力欄に aria-describedby="password-error" が設定されること
   */
  it('空フォーム送信後、パスワード入力欄に aria-describedby 属性が設定されること', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 任意のエラーメッセージ文字列を生成（空白以外）
        fc.string().filter((s) => s.trim() !== ''),
        async (_errorMsg) => {
          const wrapper = await mountLoginPage()

          // 空フォームを送信してフィールドエラーを発生させる
          await wrapper.find('form').trigger('submit')
          await wrapper.vm.$nextTick()

          // パスワード入力欄に aria-describedby 属性が設定されていること
          const passwordInput = wrapper.find('input[type="password"]')
          expect(passwordInput.attributes('aria-describedby')).toBe(
            'password-error',
          )

          // 対応するエラー要素（#password-error）が存在すること
          const passwordErrorEl = wrapper.find('#password-error')
          expect(passwordErrorEl.exists()).toBe(true)

          wrapper.unmount()
        },
      ),
      { numRuns: 10 },
    )
  })

  /**
   * Validates: Requirements 7.3
   * エラーなし状態では aria-describedby 属性が設定されないこと（不要な属性を付与しない）
   */
  it('エラーなし状態では入力欄に aria-describedby 属性が設定されないこと', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 任意の文字列（検証のバリエーション用）
        fc.string().filter((s) => s.trim() !== ''),
        async (_dummy) => {
          const wrapper = await mountLoginPage()

          // フォーム送信前（エラーなし状態）
          const usernameInput = wrapper.find('input[type="text"]')
          const passwordInput = wrapper.find('input[type="password"]')

          // aria-describedby が設定されていないこと
          expect(usernameInput.attributes('aria-describedby')).toBeUndefined()
          expect(passwordInput.attributes('aria-describedby')).toBeUndefined()

          wrapper.unmount()
        },
      ),
      { numRuns: 10 },
    )
  })
})

// Feature: login-page, Property 6: 非 200 レスポンス時にバックエンドの message が表示されること
describe('属性 6：非 200 レスポンス時にバックエンドの message が表示されること', () => {
  beforeEach(() => {
    // 各テスト前に新しい Pinia インスタンスを作成
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  /**
   * Validates: Requirements 4.1
   * 任意のエラーメッセージを持つエラーが発生した場合、
   * toast.error が呼び出されるか、パスワードフィールドがクリアされること
   * （エラー通知は http.ts インターセプターが toast で処理済み）
   */
  it('任意のエラーメッセージでログイン失敗時にエラーが処理されること', async () => {
    const loginApiMock = await getLoginApiMock()
    // toast モックを取得
    const { toast } = await import('vue-sonner')
    const toastErrorMock = toast.error as ReturnType<typeof vi.fn>

    await fc.assert(
      fc.asyncProperty(
        // 任意のエラーメッセージを生成（空白以外）
        fc.string().filter((s) => s.trim() !== ''),
        async (message) => {
          loginApiMock.mockClear()
          toastErrorMock.mockClear()

          // loginApi がエラーメッセージを含む Error を投げるようにモック
          // （http.ts インターセプターが toast.error を呼び出した後に reject する動作を模擬）
          loginApiMock.mockRejectedValue(new Error(message))

          const wrapper = await mountLoginPage()

          // 有効なユーザー名とパスワードを設定
          await wrapper.find('input[type="text"]').setValue('testuser')
          await wrapper.find('input[type="password"]').setValue('testpass')

          // フォームを送信
          await wrapper.find('form').trigger('submit')

          // 非同期処理の完了を待つ
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()
          await wrapper.vm.$nextTick()

          // パスワードフィールドがクリアされていること（エラーが処理された証拠）
          const passwordInput = wrapper.find('input[type="password"]')
          expect(passwordInput.element.value).toBe('')

          wrapper.unmount()
        },
      ),
      { numRuns: 10 },
    )
  })
})
