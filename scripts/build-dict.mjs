import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'docs/research/oolong-data.draft.json')
const OUT = path.join(ROOT, 'src/data/dict.json')
const PUBLIC_OUT = path.join(ROOT, 'public/dict.json')

const FAMILY = {
  武夷岩茶: 'wuyi',
  安溪乌龙: 'anxi',
  凤凰单丛: 'dancong',
  台湾乌龙: 'taiwan',
}

const ROAST = {
  不焙火: 'none',
  轻焙火: 'light',
  中轻焙火: 'light',
  中焙火: 'medium',
  中足焙火: 'mediumFull',
  足焙火: 'full',
  随工艺而定: null,
}

const draft = JSON.parse(fs.readFileSync(SRC, 'utf8'))
const byId = new Map(draft.map((e) => [e.id, e]))

const entries = draft
  .filter((e) => e.level > 0)
  .map((e) => {
    const family = FAMILY[e.subcategory]
    if (!family) {
      throw new Error(`未知产区族: ${e.subcategory} (${e.id})`)
    }
    const parts = typeof e.region === 'string' ? e.region.split('-') : []
    // 根节点（乌龙茶）不是可选项，指向它的父级一律视为 null
    const parent = e.parent_id ? byId.get(e.parent_id) : null
    return {
      id: e.id,
      name: e.name,
      aliases: e.aliases ?? [],
      family,
      parentId: parent && parent.level > 0 ? e.parent_id : null,
      region: {
        province: parts[0] ?? '',
        city: parts[1] ?? '',
        county: parts[2] ?? '',
      },
      mountain: e.mountain ?? [],
      aromaType: e.aroma_type ?? null,
      roastLevel: e.roast_level in ROAST ? ROAST[e.roast_level] : null,
      flavorTags: e.flavor_tags ?? [],
      aromaTags: e.aroma_tags ?? [],
      brew: e.brew ?? null,
      notes: e.notes ?? '',
    }
  })

const dict = {
  version: 1,
  updatedAt: new Date().toISOString().slice(0, 10),
  entries,
  redirects: {},
}

fs.writeFileSync(OUT, JSON.stringify(dict, null, 2) + '\n', 'utf8')
// 站点根目录也放一份，供运行时按版本热更新（部署后即生效）
fs.writeFileSync(PUBLIC_OUT, JSON.stringify(dict, null, 2) + '\n', 'utf8')
console.log(`dict.json: ${entries.length} 条 → ${OUT} / public/dict.json`)
