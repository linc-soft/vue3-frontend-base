/**
 * ESLint 設定ファイル
 * Vue 3 + TypeScript + Prettier のためのリント設定を行う
 *
 * @module eslint.config
 * @see https://eslint.org/docs/latest/use/configure/configuration-files-new
 */
import pluginVue from 'eslint-plugin-vue'
import vueTsConfig from '@vue/eslint-config-typescript'
import skipFormatting from '@vue/eslint-config-prettier'

export default [
  // 無視するファイルを指定
  {
    ignores: ['**/dist/**', '**/node_modules/**', '**/public/**'],
  },

  // Vue と TypeScript の推奨設定を適用
  ...pluginVue.configs['flat/essential'],
  ...vueTsConfig(),

  // カスタムルール
  {
    rules: {
      // 単語コンポーネント名を許可（例：Index.vue）
      'vue/multi-word-component-names': 'off',
      // 本番環境では console を警告、開発環境では無効化
      'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',
      // 本番環境では debugger をエラー、開発環境では無効化
      'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
      // _ プレフィックス付きの変数は意図的に未使用とみなし、警告を無視
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // 最後に配置必須：Prettier と競合するルールを無効化
  skipFormatting,
]
