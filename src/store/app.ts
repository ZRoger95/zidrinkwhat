import { ref } from 'vue'
import type { Dict, TeaRecord } from '@/data/types'
import { builtinDict, loadDict } from '@/lib/dict'
import { listAll } from '@/db/records'

const dict = ref<Dict>(builtinDict())
const records = ref<TeaRecord[]>([])
const ready = ref(false)
let dictLoaded = false

export function useApp() {
  async function init(): Promise<void> {
    if (!dictLoaded) {
      dict.value = await loadDict()
      dictLoaded = true
    }
    await refresh()
    ready.value = true
  }

  async function refresh(): Promise<void> {
    records.value = await listAll()
  }

  return { dict, records, ready, init, refresh }
}
