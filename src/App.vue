<script setup lang="ts">
import { useRoute } from 'vue-router'
import { onMounted } from 'vue'
import { useApp } from '@/store/app'

const route = useRoute()
const { init } = useApp()

onMounted(() => {
  void init()
})

const tabs = [
  { name: 'today', label: '今天' },
  { name: 'history', label: '回看' },
  { name: 'collection', label: '图鉴' },
  { name: 'settings', label: '设置' },
] as const
</script>

<template>
  <div class="app-shell">
    <main class="app-main">
      <RouterView />
    </main>
    <nav class="tabbar" aria-label="主导航">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.name"
        :to="tab.name === 'today' ? '/' : `/${tab.name}`"
        custom
        v-slot="{ navigate, isActive }"
      >
        <button
          type="button"
          data-tab
          :aria-current="isActive || route.name === tab.name ? 'page' : undefined"
          @click="navigate"
        >
          {{ tab.label }}
        </button>
      </RouterLink>
    </nav>
  </div>
</template>
