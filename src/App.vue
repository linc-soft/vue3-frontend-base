<script setup lang="ts">
// アプリケーションのルートコンポーネント
// - Toaster を全画面に配置し、どのページからでもトースト通知を表示できるようにする
import 'vue-sonner/style.css'
import { Toaster } from 'vue-sonner'
</script>

<template>
  <!-- アプリ全体のルーティングビュー -->
  <router-view />
  <!-- トースト通知コンテナ（画面右上に表示） -->
  <Toaster position="top-center" rich-colors />
</template>

<style scoped></style>
