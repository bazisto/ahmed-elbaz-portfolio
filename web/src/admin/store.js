// Drafts stay on this device until they are published: the content as one record,
// and every new picture or film as its own.
const open = () => new Promise((done, fail) => {
  const r = indexedDB.open('baz-admin', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('draft'); r.result.createObjectStore('media') }
  r.onsuccess = () => done(r.result)
  r.onerror = () => fail(r.error)
})
let db
async function run(name, mode, work) {
  db ??= open()
  const t = (await db).transaction(name, mode), out = work(t.objectStore(name))
  return new Promise((done, fail) => { t.oncomplete = () => done(out?.result); t.onerror = t.onabort = () => fail(t.error) })
}
export const load = () => run('draft', 'readonly', s => s.get('now'))
export const save = draft => run('draft', 'readwrite', s => s.put(draft, 'now'))
export const keep = (name, blob) => run('media', 'readwrite', s => s.put(blob, name))
export async function media() {
  const [names, blobs] = await Promise.all([run('media', 'readonly', s => s.getAllKeys()), run('media', 'readonly', s => s.getAll())])
  return new Map(names.map((n, i) => [n, blobs[i]]))
}
export async function clear() { await run('draft', 'readwrite', s => s.clear()); await run('media', 'readwrite', s => s.clear()) }
