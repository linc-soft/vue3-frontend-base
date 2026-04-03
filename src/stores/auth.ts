import { defineStore } from 'pinia'
import type { UserInfo } from '@/schemas/auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    // セッション復元：sessionStorage から初期値を読み込む
    // リフレッシュトークンは HttpOnly Cookie で管理（JS からは読み取り不可）
    // ブラウザ再起動時は Cookie のリフレッシュトークンで自動復元
    accessToken:
      (typeof window !== 'undefined' &&
        sessionStorage.getItem('accessToken')) ||
      '',
    // ユーザー情報：Zod スキーマから派生した UserInfo 型を使用
    userInfo: null as UserInfo | null,
  }),
  actions: {
    // アクセストークンを設定
    setAccessToken(token: string) {
      this.accessToken = token
      sessionStorage.setItem('accessToken', token)
    },
    // ユーザー情報を設定
    setUserInfo(userInfo: UserInfo) {
      this.userInfo = userInfo
    },
    // トークンとユーザー情報をクリア
    clearTokens() {
      this.accessToken = ''
      this.userInfo = null
      sessionStorage.removeItem('accessToken')
    },
    // ログイン状態を確認
    isAuthenticated() {
      return !!this.accessToken
    },
  },
  // このストアは手動で sessionStorage を扱うため、プラグインの永続化設定は使用しない
})
