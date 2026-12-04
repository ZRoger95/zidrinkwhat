import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import App from './App.vue'
import { routes } from './router'
import { settle } from '@/test/helpers'

function makeRouter() {
  return createRouter({ history: createMemoryHistory(), routes })
}

describe('App', () => {
  it('四个路由都能解析', () => {
    const names = makeRouter()
      .getRoutes()
      .map((r) => r.name)
    expect(names).toEqual(expect.arrayContaining(['today', 'history', 'collection', 'settings']))
  })

  it('默认进入今天页，底部四个 tab 存在', async () => {
    const router = makeRouter()
    router.push('/')
    await router.isReady()

    const w = mount(App, { global: { plugins: [router] } })
    await settle()

    expect(w.findAll('[data-tab]')).toHaveLength(4)
  })
})

