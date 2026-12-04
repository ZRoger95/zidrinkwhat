import { openDB, type IDBPDatabase } from 'idb'

let dbp: Promise<IDBPDatabase> | null = null

export function getDb(): Promise<IDBPDatabase> {
  if (!dbp) {
    dbp = openDB('zidrink', 1, {
      upgrade(db) {
        const records = db.createObjectStore('records', { keyPath: 'id' })
        records.createIndex('date', 'date')
        db.createObjectStore('dict')
      },
    })
  }
  return dbp
}

/** 测试用：丢掉单例，让下次 getDb 重新打开 */
export function resetDb(): void {
  dbp = null
}
