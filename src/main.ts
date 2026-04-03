import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import router from '@/router'

const app = createApp(App)
const pinia = createPinia()
// ストアの永続化を全体で有効化
pinia.use(piniaPluginPersistedstate)

app.use(pinia).use(router)

// セッション復元はルートガード（router/index.ts）で行う
// ここでは即座にアプリをマウント
app.mount('#app')
