import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { silentRefresh } from '@/services/http'

const routes = [
  {
    path: '/',
    component: () => import('@/components/HelloWorld.vue'),
    props: { msg: 'Vite + Vue' },
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: { public: true },
  },
  {
    path: '/test',
    name: 'Test',
    component: () => import('@/pages/TestPage.vue'),
  },
  {
    path: '/logs',
    name: 'Logs',
    component: () => import('@/pages/LogsPage.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

/**
 * グローバルナビゲーションガード
 * 認証が必要なページへのアクセスを制御する
 *
 * sessionStorage はブラウザ終了時にクリアされるが、
 * Cookie のリフレッシュトークンで自動的にセッションを復元する
 */
router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()

  // 公開ページの場合はそのまま進む
  if (to.meta.public) {
    // 既にログインしている場合はログインページに遷移させない
    if (to.path === '/login' && authStore.isAuthenticated()) {
      next({ path: '/' })
      return
    }
    // ログインページへのアクセス時、未認証でも Cookie のリフレッシュトークンで復元を試みる
    // ただしログアウト直後（logged_out フラグあり）は復元をスキップしてログイン画面を表示する
    if (to.path === '/login' && !authStore.isAuthenticated()) {
      const justLoggedOut = sessionStorage.getItem('logged_out')
      if (justLoggedOut) {
        // フラグを消費してから次回以降は通常の silentRefresh を許可する
        sessionStorage.removeItem('logged_out')
        next()
        return
      }
      const newToken = await silentRefresh()
      if (newToken) {
        const redirect = (to.query.redirect as string) || '/'
        next({ path: redirect, replace: true })
        return
      }
    }
    next()
    return
  }

  // 認証が必要なページの場合
  if (authStore.isAuthenticated()) {
    next()
    return
  }

  // アクセストークンがない場合、Cookie のリフレッシュトークンで復元を試みる
  const newToken = await silentRefresh()
  if (newToken) {
    next()
  } else {
    next({
      path: '/login',
      query: { redirect: to.fullPath },
    })
  }
})

export default router
