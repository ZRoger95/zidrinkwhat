import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import TodayView from '@/views/TodayView.vue'
import HistoryView from '@/views/HistoryView.vue'
import CollectionView from '@/views/CollectionView.vue'
import SettingsView from '@/views/SettingsView.vue'

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'today', component: TodayView },
  { path: '/history', name: 'history', component: HistoryView },
  { path: '/collection', name: 'collection', component: CollectionView },
  { path: '/settings', name: 'settings', component: SettingsView },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})
