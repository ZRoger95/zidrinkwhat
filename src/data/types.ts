export type FamilyId = 'wuyi' | 'anxi' | 'dancong' | 'taiwan'

export type RoastLevel = 'none' | 'light' | 'medium' | 'mediumFull' | 'full'

export interface Region {
  province: string
  city: string
  county: string
}

export interface TeaEntry {
  id: string
  name: string
  aliases: string[]
  family: FamilyId
  parentId: string | null
  region: Region
  mountain: string[]
  aromaType: string | null
  roastLevel: RoastLevel | null
  flavorTags: string[]
  aromaTags: string[]
  brew: { water_temp_c?: string; vessel?: string[]; ratio?: string; notes?: string } | null
  notes: string
}

export interface Dict {
  version: number
  updatedAt: string
  entries: TeaEntry[]
  redirects: Record<string, string>
}

export interface TeaRecord {
  id: string
  kind: 'tea' | 'water'
  date: string
  createdAt: number
  teaId?: string
  labelSnapshot?: string
  roastLevel?: RoastLevel
  mountain?: string
  flavorTags: string[]
  note?: string
  dictVersion: number
}

export const FAMILY_LABEL: Record<FamilyId, string> = {
  wuyi: '武夷岩茶',
  anxi: '安溪乌龙',
  dancong: '凤凰单丛',
  taiwan: '台湾乌龙',
}

export const ROAST_LABEL: Record<RoastLevel, string> = {
  none: '无焙火',
  light: '轻焙',
  medium: '中焙',
  mediumFull: '中足焙',
  full: '足焙',
}

export const FLAVOR_TAGS = [
  '苦',
  '涩',
  '甜',
  '回甘',
  '生津',
  '水路细',
  '水路粗',
  '喉韵',
  '岩韵',
  '火味',
  '青味',
  '厚',
  '薄',
  '顺',
] as const
