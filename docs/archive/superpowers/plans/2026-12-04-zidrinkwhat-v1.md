# ZiDrinkWhat v1 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付一个能加到手机桌面的静态站：记录每天喝的茶、按时间回看、看图鉴与徽章，数据全在本机并可导出。

**Architecture:** Vite + Vue 3 + TS 单页应用，四视图（今天 / 回看 / 图鉴 / 设置）。词典是一份静态 JSON（内置兜底 + 同站点 `/dict.json` 覆盖），记录存 IndexedDB。弹层、列表导航、选中、typeahead 这些行为交给 ui-sdk，视觉全部自写 CSS。

**Tech Stack:** Vue 3.5+、TypeScript strict、Vite、vue-router、Vitest + @vue/test-utils、idb、`@ui-sdk/vue` + `@ui-sdk/core`、vite-plugin-pwa

**Spec:** `docs/superpowers/specs/2026-12-04-zidrinkwhat-design.md`

## Global Constraints

- Vue 3.5+ / TypeScript strict / Vite 6+；测试统一用 Vitest
- 行为层只用 ui-sdk（`@ui-sdk/vue`、`@ui-sdk/core`），不引入其他组件库；视觉自写 CSS，不引 Tailwind
- 无后端、无账号、无网络依赖；所有数据在本机 IndexedDB
- 日期只到天（`YYYY-MM-DD`），按本地时区取当天，不做 UTC 换算
- 词典条目 id 写入后不再改动；改名只改 `name` / `aliases`
- 用户不能自建茶；挑不到只记白开水
- 界面文案中文，不出现"推荐""分享"字样
- 每次写入记录必须带 `dictVersion`

## Review Focus

- 词典改版后旧记录仍要显示得出名字（`labelSnapshot` 兜底），不能出现空白或 undefined
- 跨月、跨年的月分组与连续天数要按本地日期算，不能因为时区或字符串比较错位
- 同一个导出文件导两次不能翻倍
- 白开水计入杯数/天数/连续记录，但不计入任何产区、品种、香型覆盖
- 首次打开、离线、词典文件缺失三种情况下首屏都不能白屏

---

### Task 1: 工程骨架与 PWA 壳

**Files:**

- Create: `package.json`、`vite.config.ts`、`vitest.config.ts`、`tsconfig.json`、`index.html`
- Create: `src/main.ts`、`src/App.vue`、`src/router.ts`、`src/styles/tokens.css`
- Create: `public/manifest.webmanifest`、`src/views/TodayView.vue`、`HistoryView.vue`、`CollectionView.vue`、`SettingsView.vue`（本任务只放占位标题）
- Test: `src/App.test.ts`

**Interfaces:**

- Produces: 路由名 `today` / `history` / `collection` / `settings`；`App.vue` 底部固定 tab 栏，`<RouterView />` 在中间

- [ ] **Step 1: 写失败测试**

```ts
// src/App.test.ts
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from './App.vue'
import { routes } from './router'

it('四个路由都能解析', () => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  const names = router.getRoutes().map((r) => r.name)
  expect(names).toEqual(expect.arrayContaining(['today', 'history', 'collection', 'settings']))
})

it('默认进入今天页，底部四个 tab 存在', async () => {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/')
  await router.isReady()
  const w = mount(App, { global: { plugins: [router] } })
  expect(w.findAll('[data-tab]')).toHaveLength(4)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/App.test.ts`
Expected: FAIL，报找不到 `./router` 或 `./App.vue`

- [ ] **Step 3: 搭骨架**

`npm create vite@latest . -- --template vue-ts`，然后装 `vue-router`、`vitest`、`@vue/test-utils`、`jsdom`、`vite-plugin-pwa`、`idb`、`@ui-sdk/vue`、`@ui-sdk/core`。`router.ts` 导出 `routes`，四个路径分别是 `/`、`/history`、`/collection`、`/settings`。`App.vue` 渲染四个 `<button data-tab>` 做底部导航。`vite.config.ts` 里 `VitePWA({ registerType: 'autoUpdate', manifest: false })`，manifest 从 `public/manifest.webmanifest` 读。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/App.test.ts`
Expected: PASS（2 passed）

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "chore: scaffold vue pwa shell with four routes"
```

---

### Task 2: 词典清洗脚本

**Files:**

- Create: `scripts/build-dict.mjs`
- Create: `src/data/types.ts`
- Generate: `src/data/dict.json`
- Test: `src/data/dict.test.ts`

**Interfaces:**

- Produces:

```ts
export type FamilyId = 'wuyi' | 'anxi' | 'dancong' | 'taiwan'
export type RoastLevel = 'none' | 'light' | 'medium' | 'mediumFull' | 'full'
export interface TeaEntry {
  id: string
  name: string
  aliases: string[]
  family: FamilyId
  parentId: string | null
  region: { province: string; city: string; county: string }
  mountain: string[]
  aromaType: string | null
  roastLevel: RoastLevel | null
  flavorTags: string[]
  aromaTags: string[]
  brew: { tempC?: number; vessel?: string } | null
  notes: string
}
export interface Dict {
  version: number
  updatedAt: string
  entries: TeaEntry[]
  redirects: Record<string, string>
}
```

**映射规则（写死在脚本里）**

| 源字段                                                  | 目标                                                                                                                                    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `subcategory` 武夷岩茶 / 安溪乌龙 / 凤凰单丛 / 台湾乌龙 | `family` = `wuyi` / `anxi` / `dancong` / `taiwan`                                                                                       |
| `region` = `福建省-泉州市-安溪县`                       | 按 `-` 拆成 `province` / `city` / `county`，缺项填空串                                                                                  |
| `roast_level`                                           | `不焙火`→`none`，`轻焙火`→`light`，`中轻焙火`→`light`，`中焙火`→`medium`，`中足焙火`→`mediumFull`，`足焙火`→`full`，`随工艺而定`→`null` |
| `level: 0` 的根节点                                     | 丢弃（它只是分类说明，不是可选项）                                                                                                      |
| `level: 1` 的四个族节点                                 | 保留为 `parentId: null` 的条目，双栏左列直接用它们                                                                                      |
| `notes` / `sources`                                     | `notes` 只留字符串，`sources` 不进 dict（体积大，留在 research 文档里）                                                                 |

- [ ] **Step 1: 写失败测试**

```ts
// src/data/dict.test.ts
import dict from './dict.json'
import type { Dict } from './types'

const d = dict as Dict

it('条目不少于 50 条', () => expect(d.entries.length).toBeGreaterThanOrEqual(50))
it('id 全局唯一', () => {
  const ids = d.entries.map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
})
it('family 只有四种', () => {
  const ok = new Set(['wuyi', 'anxi', 'dancong', 'taiwan'])
  d.entries.forEach((e) => expect(ok.has(e.family)).toBe(true))
})
it('产地三级齐全或为空串', () => {
  d.entries.forEach((e) => {
    expect(typeof e.region.province).toBe('string')
    expect(typeof e.region.county).toBe('string')
  })
})
it('带版本号', () => expect(d.version).toBeGreaterThanOrEqual(1))
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/data/dict.test.ts`
Expected: FAIL，`Cannot find module './dict.json'`

- [ ] **Step 3: 写脚本并生成**

`node scripts/build-dict.mjs` 读 `docs/research/oolong-data.draft.json`，按上表映射，`version: 1`，`updatedAt` 取运行当天，`redirects: {}`，写到 `src/data/dict.json`。

- [ ] **Step 4: 跑测试确认通过**

Run: `node scripts/build-dict.mjs && npx vitest run src/data/dict.test.ts`
Expected: PASS（5 passed），`dict.json` 里 56 条变 55 条（丢弃根节点）

- [ ] **Step 5: 提交**

```bash
git add scripts/build-dict.mjs src/data
git commit -m "feat(dict): build dict.json from oolong research draft"
```

---

### Task 3: 词典加载与旧 id 解析

**Files:**

- Create: `src/lib/dict.ts`
- Modify: `src/db/idb.ts`（新建，只开 `dict` 与 `records` 两个 object store）
- Test: `src/lib/dict.test.ts`

**Interfaces:**

- Produces:

```ts
loadDict(opts?: { fetchRemote?: () => Promise<Dict | null>; readCache?: () => Promise<Dict | null>; writeCache?: (d: Dict) => Promise<void> }): Promise<Dict>
resolveTea(dict: Dict, teaId: string): TeaEntry | null   // 跟一层 redirects
labelOf(rec: { teaId?: string; labelSnapshot?: string }, dict: Dict): string
```

- [ ] **Step 1: 写失败测试**

```ts
it('远端版本更新时覆盖缓存', async () => {
  const remote = { ...builtin, version: 9 }
  const d = await loadDict({
    fetchRemote: async () => remote,
    readCache: async () => builtin,
    writeCache: async () => {},
  })
  expect(d.version).toBe(9)
})
it('远端失败时用缓存', async () => {
  const d = await loadDict({
    fetchRemote: async () => null,
    readCache: async () => builtin,
    writeCache: async () => {},
  })
  expect(d.version).toBe(builtin.version)
})
it('缓存也没有时用内置', async () => {
  const d = await loadDict({ fetchRemote: async () => null, readCache: async () => null, writeCache: async () => {} })
  expect(d.entries.length).toBe(dict.entries.length)
})
it('旧 id 通过 redirects 解析到新条目', () => {
  const d = { ...builtin, redirects: { 'old.id': 'oolong.dancong.guihuaxiang' } }
  expect(resolveTea(d, 'old.id')?.id).toBe('oolong.dancong.guihuaxiang')
})
it('teaId 找不到时回落到 labelSnapshot', () => {
  expect(labelOf({ teaId: 'gone', labelSnapshot: '凤凰单丛 · 桂花香' }, builtin)).toBe('凤凰单丛 · 桂花香')
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/lib/dict.test.ts`
Expected: FAIL，`loadDict is not a function`

- [ ] **Step 3: 实现**

`loadDict` 的顺序：读缓存 → 拉 `/dict.json` → 版本比缓存新则写缓存并返回远端，否则返回缓存；任一环节抛错都往下兜，最后返回内置 `dict.json`。`resolveTea` 最多跟一跳 redirects。`labelOf` 优先当前词典里的 `name`，取不到用 `labelSnapshot`，再取不到返回「未知茶」。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/lib/dict.test.ts`
Expected: PASS（5 passed）

- [ ] **Step 5: 提交**

```bash
git add src/lib/dict.ts src/db/idb.ts src/lib/dict.test.ts
git commit -m "feat(dict): load with remote override and redirect resolution"
```

---

### Task 4: 记录仓储

**Files:**

- Create: `src/db/records.ts`
- Test: `src/db/records.test.ts`（用 `fake-indexeddb`）

**Interfaces:**

- Produces:

```ts
putRecord(r: TeaRecord): Promise<void>
listAll(): Promise<TeaRecord[]>              // 按 date 倒序，同日按 createdAt 升序
listByDate(date: string): Promise<TeaRecord[]>
deleteRecord(id: string): Promise<void>
importRecords(payload: unknown): Promise<{ added: number; updated: number }>
```

`TeaRecord` 定义在 `src/data/types.ts`，字段照 spec 4.2，去掉 `aromaId`（香型来自词典条目，不在记录上覆盖）。

- [ ] **Step 1: 写失败测试**

```ts
it('导入同一个文件两次不翻倍', async () => {
  const payload = { records: [recA, recB] }
  await importRecords(payload)
  const r2 = await importRecords(payload)
  expect(r2.added).toBe(0)
  expect((await listAll()).length).toBe(2)
})
it('同 id 取 createdAt 较新的一条', async () => {
  await putRecord({ ...recA, createdAt: 1, note: '旧' })
  const r = await importRecords({ records: [{ ...recA, createdAt: 2, note: '新' }] })
  expect(r.updated).toBe(1)
  expect((await listAll())[0].note).toBe('新')
})
it('按日期倒序列出，同日按录入顺序', async () => {
  await putRecord({ ...recA, date: '2026-12-03' })
  await putRecord({ ...recB, date: '2026-12-04', createdAt: 2 })
  await putRecord({ ...recC, date: '2026-12-04', createdAt: 1 })
  expect((await listAll()).map((r) => r.id)).toEqual([recC.id, recB.id, recA.id])
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/db/records.test.ts`
Expected: FAIL，找不到 `./records`

- [ ] **Step 3: 实现**

`idb` 打开 `zidrink` 库，`records` store 用 `keyPath: 'id'`，建 `date` 索引。`importRecords` 接受 `{ records: TeaRecord[] }` 或裸数组，逐条按 id 比对 `createdAt`，只增不删。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/db/records.test.ts`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```bash
git add src/db
git commit -m "feat(db): record store with idempotent import"
```

---

### Task 5: 覆盖统计与徽章

**Files:**

- Create: `src/lib/stats.ts`、`src/lib/badges.ts`
- Test: `src/lib/stats.test.ts`、`src/lib/badges.test.ts`

**Interfaces:**

- Produces:

```ts
computeCoverage(records: TeaRecord[], dict: Dict): { cups: number; days: number; families: string[]; counties: string[]; aromas: string[] }
computeStreak(records: TeaRecord[]): number          // 以今天为终点往前数
computeBadges(records: TeaRecord[], dict: Dict): Badge[]
export interface Badge { id: string; name: string; hint: string; earned: boolean; progress: { have: number; need: number }; evidenceIds: string[] }
```

- [ ] **Step 1: 写失败测试**

```ts
it('白开水计入杯数和天数，不计入覆盖', () => {
  const r = computeCoverage([teaRec, waterRec], builtin)
  expect(r.cups).toBe(2)
  expect(r.days).toBe(2)
  expect(r.families).toEqual(['dancong'])
  expect(r.aromas).toEqual(['桂花香型'])
})
it('连续天数按本地日期算', () => {
  expect(computeStreak([d('2026-12-04'), d('2026-12-03'), d('2026-12-01')], '2026-12-04')).toBe(2)
})
it('今天没记则连续为 0', () => {
  expect(computeStreak([d('2026-12-03')], '2026-12-04')).toBe(0)
})
it('「四山」需要四个 family 各一杯', () => {
  const b = computeBadges([wuyiRec, anxiRec, dancongRec], builtin).find((x) => x.id === 'four-mountains')!
  expect(b.earned).toBe(false)
  expect(b.progress).toEqual({ have: 3, need: 4 })
})
it('徽章能给出凭据记录 id', () => {
  const b = computeBadges([dancongRec], builtin).find((x) => x.id === 'first-cup')!
  expect(b.evidenceIds).toEqual([dancongRec.id])
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/lib/stats.test.ts src/lib/badges.test.ts`
Expected: FAIL，找不到模块

- [ ] **Step 3: 实现**

`computeCoverage` 跳过 `kind === 'water'` 再算集合。`computeStreak(records, today?)` 第二参数默认为本地当天，便于测试。徽章先做五个：`first-cup`（1 杯）、`four-mountains`（4 个 family）、`ten-aromas`（10 个香型）、`seven-days`（连续 7 天）、`water-first`（第一次白开水）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/lib/stats.test.ts src/lib/badges.test.ts`
Expected: PASS（5 passed）

- [ ] **Step 5: 提交**

```bash
git add src/lib/stats.ts src/lib/badges.ts src/lib/*.test.ts
git commit -m "feat(stats): coverage, streak and badges"
```

---

### Task 6: 别名词典搜索

**Files:**

- Create: `src/lib/search.ts`
- Test: `src/lib/search.test.ts`

**Interfaces:**

- Produces:

```ts
buildIndex(entries: TeaEntry[]): SearchItem[]     // SearchItem = { id, haystack, entry }
search(index: SearchItem[], q: string, limit = 20): TeaEntry[]
```

- [ ] **Step 1: 写失败测试**

```ts
it('用别名能搜到正名', () => {
  const hits = search(buildIndex(builtin.entries), '鸭屎香')
  expect(hits[0].name).toBe('银花香')
})
it('用产区族名能搜到该族条目', () => {
  expect(search(buildIndex(builtin.entries), '单丛').length).toBeGreaterThan(5)
})
it('大小写与前后空格不影响结果', () => {
  expect(search(buildIndex(builtin.entries), '  GABa ').length).toBe(1)
})
it('搜不到时返回空数组', () => {
  expect(search(buildIndex(builtin.entries), '咖啡')).toEqual([])
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/lib/search.test.ts`
Expected: FAIL，找不到模块

- [ ] **Step 3: 实现**

`haystack` = `name + aliases.join(' ') + familyLabel + province + city + county`，转小写。`search` 先做子串匹配，命中正名的排在前，再按 haystack 长度短的优先。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/lib/search.test.ts`
Expected: PASS（4 passed）

- [ ] **Step 5: 提交**

```bash
git add src/lib/search.ts src/lib/search.test.ts
git commit -m "feat(search): alias-aware local index"
```

---

### Task 7: 今天页与上一款提问

**Files:**

- Create: `src/components/RecordCard.vue`、`src/components/LastTeaPrompt.vue`
- Modify: `src/views/TodayView.vue`
- Test: `src/views/TodayView.test.ts`

**Interfaces:**

- Consumes: `listByDate`、`putRecord`、`deleteRecord`（Task 4）、`labelOf`（Task 3）
- Produces: 事件 `pick-tea`（打开选茶）、`confirm-last`（沿用上一款）；RecordCard 事件 `edit` / `delete` / `claim`

- [ ] **Step 1: 写失败测试**

```ts
it('当天没有记录时显示上一款的显式提问，不预填', async () => {
  const w = mount(TodayView, { props: { date: '2026-12-04' }, global: { plugins: [router] } })
  await flushPromises()
  expect(w.text()).toContain('还是')
  expect(w.text()).toContain('是，就它')
})
it('点「是，就它」写入一条与上一款相同的记录，香型焙火沿用', async () => {
  await w.find('[data-act="confirm-last"]').trigger('click')
  await flushPromises()
  const all = await listByDate('2026-12-04')
  expect(all).toHaveLength(1)
  expect(all[0].teaId).toBe(lastRec.teaId)
})
it('当天已有记录时仍显示「记一杯」按钮', async () => {
  await putRecord({ ...recA, date: '2026-12-04' })
  const w2 = mount(TodayView, { props: { date: '2026-12-04' } })
  await flushPromises()
  expect(w2.find('[data-act="new-cup"]').exists()).toBe(true)
})
it('删除需要二次确认', async () => {
  const w3 = mount(RecordCard, { props: { record: recA } })
  await w3.find('[data-act="delete"]').trigger('click')
  expect(w3.emitted('delete')).toBeFalsy()
  await w3.find('[data-act="delete-confirm"]').trigger('click')
  expect(w3.emitted('delete')).toHaveLength(1)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/views/TodayView.test.ts`
Expected: FAIL，组件不存在

- [ ] **Step 3: 实现**

日期条支持前后翻日（`date` prop 受控）。有上一款时渲染 `LastTeaPrompt`：显示上一款的 `labelOf` + 焙火，两个按钮「是，就它」「换一款」。点前者直接用上一款的 `teaId`/`roastLevel`/`mountain` 新建一条今天的记录，`flavorTags` 留空。白开水记录在卡片上给一个「这不是水」入口，触发 `claim`。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/views/TodayView.test.ts`
Expected: PASS（4 passed）

- [ ] **Step 5: 提交**

```bash
git add src/views/TodayView.vue src/components src/views/TodayView.test.ts
git commit -m "feat(today): date strip, explicit last-tea prompt, record actions"
```

---

### Task 8: 双栏选茶与确认卡片

**Files:**

- Create: `src/components/TeaPicker.vue`、`src/components/TeaConfirmSheet.vue`、`src/components/FlavorTags.vue`
- Test: `src/components/TeaPicker.test.ts`

**Interfaces:**

- Consumes: `buildIndex` / `search`（Task 6）、`resolveTea` / `labelOf`（Task 3）
- Produces: `TeaPicker` 事件 `select(entry: TeaEntry)`、`water()`；`TeaConfirmSheet` props `{ entry, draft }`，事件 `save(record)` / `cancel`

**ui-sdk 用法约束**：右列用 `createListbox` + `createSelection` + `createTypeahead` 组合，弹层用 `createPopup`。搭之前先读 `node_modules/@ui-sdk/vue/docs/llms.txt`，按本地文档的 API 写，不要凭记忆调用。

- [ ] **Step 1: 写失败测试**

```ts
it('左列固定四个产区族', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  expect(w.findAll('[data-family]')).toHaveLength(4)
})
it('选中族后右列只显示该族条目，且卡片两行（名字 + 香型）', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  await w.find('[data-family="dancong"]').trigger('click')
  const cards = w.findAll('[data-entry]')
  expect(cards.length).toBe(16)
  expect(cards[0].text()).toMatch(/香型|品种香|焙/)
})
it('单丛按香型分组出现小标题', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  await w.find('[data-family="dancong"]').trigger('click')
  expect(w.findAll('[data-group-label]').length).toBeGreaterThan(1)
})
it('铁观音的第三层在原地展开，不跳页', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  await w.find('[data-family="anxi"]').trigger('click')
  await w.find('[data-entry="oolong.anxi.tieguanyin"]').trigger('click')
  expect(w.findAll('[data-entry="oolong.anxi.tieguanyin.qingxiang"]')).toHaveLength(1)
})
it('搜索别名直接给出确认卡', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  await w.find('[data-search]').setValue('鸭屎香')
  await w.find('[data-hit="oolong.dancong.yinhuaxiang"]').trigger('click')
  expect(w.emitted('select')![0][0].name).toBe('银花香')
})
it('底部有记白开水的入口', async () => {
  const w = mount(TeaPicker, { props: { dict: builtin } })
  await w.find('[data-act="water"]').trigger('click')
  expect(w.emitted('water')).toHaveLength(1)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/components/TeaPicker.test.ts`
Expected: FAIL，组件不存在

- [ ] **Step 3: 实现**

左列 `family` 四个按钮，宽度固定不滚动；右列按 `family` 过滤，`parentId === null` 的条目先显示，有子条目的在原地展开子项。单丛按 `aromaType` 归到「花香 / 果香 / 蜜香 / 其他」四组加小标题。卡片两行：第一行 `name`，第二行 `aromaType ?? 别名首项`。确认卡片的选填项要在视觉上明显弱于必填项。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/components/TeaPicker.test.ts`
Expected: PASS（6 passed）

- [ ] **Step 5: 提交**

```bash
git add src/components
git commit -m "feat(picker): two-column family/entry picker on ui-sdk behaviors"
```

---

### Task 9: 回看页

**Files:**

- Modify: `src/views/HistoryView.vue`
- Test: `src/views/HistoryView.test.ts`

**Interfaces:**

- Consumes: `listAll`（Task 4）、`labelOf`（Task 3）
- Produces: `groupByMonth(records): Array<{ key: '2026-12', items: TeaRecord[] }>`

- [ ] **Step 1: 写失败测试**

```ts
it('按月分组，跨年时 key 带年份', () => {
  const g = groupByMonth([r('2026-12-04'), r('2026-12-01'), r('2025-12-31')])
  expect(g.map((x) => x.key)).toEqual(['2026-12', '2025-12'])
})
it('月内按日期倒序', () => {
  const g = groupByMonth([r('2026-12-01'), r('2026-12-04')])
  expect(g[0].items[0].date).toBe('2026-12-04')
})
it('每条显示香型与风味标签', async () => {
  const w = mount(HistoryView)
  await flushPromises()
  expect(w.text()).toContain('桂花香型')
  expect(w.text()).toContain('回甘')
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/views/HistoryView.test.ts`
Expected: FAIL，`groupByMonth is not a function`

- [ ] **Step 3: 实现**

月分组用 `date.slice(0, 7)` 做 key。聚合视图用三个 tab（产区族 / 品种 / 香型），每个 tab 是一张按计数排序的列表。日期字号小于茶名。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/views/HistoryView.test.ts`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```bash
git add src/views/HistoryView.vue src/views/HistoryView.test.ts
git commit -m "feat(history): month grouping and aggregate views"
```

---

### Task 10: 图鉴页

**Files:**

- Modify: `src/views/CollectionView.vue`
- Create: `src/components/BadgeItem.vue`
- Test: `src/views/CollectionView.test.ts`

**Interfaces:**

- Consumes: `computeCoverage` / `computeBadges`（Task 5）

- [ ] **Step 1: 写失败测试**

```ts
it('未获得的徽章显示还差多少', async () => {
  const w = mount(CollectionView)
  await flushPromises()
  expect(w.text()).toMatch(/再喝\s*\d/)
})
it('点开徽章能看到凭据记录', async () => {
  const w = mount(BadgeItem, { props: { badge: earnedBadge } })
  await w.find('[data-act="expand"]').trigger('click')
  expect(w.findAll('[data-evidence]').length).toBeGreaterThan(0)
})
it('香型覆盖区分已喝与未喝', async () => {
  const w = mount(CollectionView)
  await flushPromises()
  expect(w.findAll('[data-aroma="unearned"]').length).toBeGreaterThan(0)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/views/CollectionView.test.ts`
Expected: FAIL，组件不存在

- [ ] **Step 3: 实现**

三段：产区覆盖（4 个族 + 已喝过的县，点亮的县列出）、香型覆盖（全部香型两态）、徽章墙（两列网格，未获得显示进度线索）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/views/CollectionView.test.ts`
Expected: PASS（3 passed）

- [ ] **Step 5: 提交**

```bash
git add src/views/CollectionView.vue src/components/BadgeItem.vue src/views/CollectionView.test.ts
git commit -m "feat(collection): coverage grid and badge wall"
```

---

### Task 11: 设置页（导出与导入）

**Files:**

- Modify: `src/views/SettingsView.vue`
- Create: `src/lib/exportImport.ts`
- Test: `src/lib/exportImport.test.ts`、`src/views/SettingsView.test.ts`

**Interfaces:**

- Produces:

```ts
buildExport(records: TeaRecord[], dictVersion: number): { formatVersion: 1; exportedAt: string; dictVersion: number; records: TeaRecord[] }
parseImport(text: string): { ok: true; payload: { records: TeaRecord[] } } | { ok: false; reason: string }
```

- [ ] **Step 1: 写失败测试**

```ts
it('导出的文件能被自己解析回来', () => {
  const file = buildExport([recA], 1)
  const r = parseImport(JSON.stringify(file))
  expect(r.ok).toBe(true)
  if (r.ok) expect(r.payload.records).toHaveLength(1)
})
it('坏 JSON 给出原因，不抛异常', () => {
  expect(parseImport('{oops')).toEqual({ ok: false, reason: expect.stringContaining('JSON') })
})
it('缺 records 字段被拒绝', () => {
  expect(parseImport('{"foo":1}').ok).toBe(false)
})
it('导入前显示新增/更新条数', async () => {
  const w = mount(SettingsView)
  await flushPromises()
  await w.find('[data-import-input]').setValue('...')
  expect(w.text()).toMatch(/新增\s*\d+\s*条/)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/lib/exportImport.test.ts src/views/SettingsView.test.ts`
Expected: FAIL，模块不存在

- [ ] **Step 3: 实现**

导出用 `Blob` + `URL.createObjectURL` 触发下载，文件名 `zidrinkwhat-YYYY-MM-DD.json`。导入先 `parseImport`，再调 `importRecords`，把 `{ added, updated }` 显示出来。设置页还要显示词典版本、总杯数、记录天数。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/lib/exportImport.test.ts src/views/SettingsView.test.ts`
Expected: PASS（4 passed）

- [ ] **Step 5: 提交**

```bash
git add src/lib/exportImport.ts src/views/SettingsView.vue src/lib/exportImport.test.ts src/views/SettingsView.test.ts
git commit -m "feat(settings): export and idempotent import"
```

---

### Task 12: 白开水认领、离线与验收

**Files:**

- Modify: `src/components/RecordCard.vue`、`src/views/TodayView.vue`、`src/lib/dict.ts`
- Create: `docs/acceptance.md`
- Test: `src/components/RecordCard.claim.test.ts`

**Interfaces:**

- Consumes: `putRecord`（Task 4）、`TeaPicker`（Task 8）
- Produces: `claim(recordId: string, entry: TeaEntry): Promise<void>` —— `kind` 改 `tea`，补 `teaId`/`labelSnapshot`/`dictVersion`，保留 `createdAt` 与 `date`

- [ ] **Step 1: 写失败测试**

```ts
it('认领后 kind 变 tea，createdAt 与 date 不变', async () => {
  await putRecord({ ...waterRec, createdAt: 111, date: '2026-12-01' })
  await claim(waterRec.id, entryGuihua)
  const r = (await listAll())[0]
  expect(r.kind).toBe('tea')
  expect(r.teaId).toBe('oolong.dancong.guihuaxiang')
  expect(r.createdAt).toBe(111)
  expect(r.date).toBe('2026-12-01')
})
it('认领后 dictVersion 取当前词典版本', async () => {
  await putRecord({ ...waterRec, dictVersion: 0 })
  await claim(waterRec.id, entryGuihua)
  expect((await listAll())[0].dictVersion).toBe(builtin.version)
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/components/RecordCard.claim.test.ts`
Expected: FAIL，`claim is not a function`

- [ ] **Step 3: 实现并写验收清单**

`docs/acceptance.md` 用可勾选清单覆盖 spec 第 12 节的 5 条，每条写明在 iOS Safari 上怎么点、看到什么算通过，包括：飞行模式下新增一杯、导出再导入、词典版本改成 2 后重启看旧记录名、连续 7 天回看分组。

- [ ] **Step 4: 跑全量测试与构建**

Run: `npx vitest run && npm run build && npx vite preview --port 4173`
Expected: 全部 PASS；`dist/` 生成；`/dict.json` 能返回 200；DevTools 里 SW 已注册

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "feat: claim water records, acceptance checklist, offline build"
```

---

## Self-Review

- **Spec 覆盖**：§4.1 词典 → Task 2；§4.2 记录 → Task 4；§4.3 口径 → Task 5；§4.4 徽章 → Task 5/10；§5.1 → Task 7；§5.2 → Task 9；§5.3/8.5 → Task 8；§5.4 → Task 10；§5.5/§6 → Task 11；§7 PWA → Task 1/12；§11 验收 → Task 12 的 `docs/acceptance.md`。无遗漏。
- **类型一致**：`TeaRecord` 在 Task 4 定义、Task 5/7/9/11 复用；`Dict` / `TeaEntry` 在 Task 2 定义、Task 3 之后全部复用；`Badge` 在 Task 5 定义、Task 10 消费。
- **Review Focus 落点**：词典改版 → Task 3 的 labelOf 测试；跨月跨年 → Task 9 的 groupByMonth 测试；重复导入 → Task 4 的幂等测试；白开水口径 → Task 5 的 coverage 测试；离线首屏 → Task 12 的 preview 验证。
- **说明**：记录上不放 `aromaId`（香型由所选条目自带），比 spec 4.2 少一个字段，避免同一支茶出现两个互相矛盾的香型。
