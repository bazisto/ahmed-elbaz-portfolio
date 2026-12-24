// The site's own repository, through GitHub's Git Data API. A publish is one
// commit: either every page, picture and word of it arrives, or nothing does.
export class Trouble extends Error { constructor(kind, message) { super(message); this.kind = kind } }
const SAY = {
  offline: 'مفيش اتصال بجيت هاب دلوقتي. شيّك على النت وجرّب تاني، تعديلاتك محفوظة.',
  key: 'مفتاح جيت هاب مش شغال: غلط أو مدته خلصت. اعمل مفتاح جديد وادخل بيه.',
  denied: 'المفتاح مالوش صلاحية الكتابة على الموقع. لازم يكون معاه Contents: Read and write على المستودع ده.',
  missing: 'المفتاح مش شايف مستودع الموقع. اتأكد إنك اخترت المستودع الصح وإنت بتعمل المفتاح.',
  moved: 'الموقع اتعدّل من مكان تاني وإنت شغال.',
  big: 'الملف أكبر من اللي جيت هاب بيقبله.',
  busy: 'جيت هاب مشغول شوية. استنى دقيقة وجرّب تاني، تعديلاتك محفوظة.',
}
const trouble = kind => new Trouble(kind, SAY[kind])
const rest = ms => new Promise(done => setTimeout(done, ms))
const hex = data => [...new Uint8Array(data)].map(b => b.toString(16).padStart(2, '0')).join('')

export const base64 = blob => new Promise((done, fail) => {
  const r = new FileReader()
  r.onload = () => done(r.result.slice(r.result.indexOf(',') + 1))
  r.onerror = () => fail(r.error)
  r.readAsDataURL(blob)
})
// The name Git gives a file, so unchanged files are never sent.
export async function shaOf(data) {
  const body = new Uint8Array(await new Blob([data]).arrayBuffer()), head = new TextEncoder().encode(`blob ${body.length}\0`), all = new Uint8Array(head.length + body.length)
  all.set(head)
  all.set(body, head.length)
  return hex(await crypto.subtle.digest('SHA-1', all))
}

export class Repo {
  constructor({ name, branch = 'main', token, api = 'https://api.github.com' }) { Object.assign(this, { branch, token, root: `${api}/repos/${name}` }) }
  async call(method, path, body, accept = 'application/vnd.github+json') {
    for (let turn = 0; ; turn++) {
      let r
      try {
        r = await fetch(this.root + path, { method, cache: 'no-store', headers: { accept, authorization: `Bearer ${this.token}`, 'x-github-api-version': '2022-11-28', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
      } catch { if (turn < 2) { await rest(900 * 2 ** turn); continue } throw trouble('offline') }
      if (r.ok) return accept.includes('raw') ? r.text() : r.json()
      const say = await r.json().catch(() => ({})), slow = r.status === 429 || (r.status === 403 && (r.headers.get('retry-after') || /rate limit|abuse/i.test(say.message || '')))
      if ((slow || r.status >= 500) && turn < 3) { await rest(Math.min(65, +r.headers.get('retry-after') || 2 ** turn * 2) * 1000); continue }
      if (slow || r.status >= 500) throw trouble('busy')
      if (r.status === 401) throw trouble('key')
      if (r.status === 403) throw trouble('denied')
      if (r.status === 404) throw trouble('missing')
      if (r.status === 413 || /too large/i.test(say.message || '')) throw trouble('big')
      if (path.startsWith('/git/refs') && (r.status === 422 || r.status === 409)) throw trouble('moved')
      throw new Trouble('other', `جيت هاب رد برسالة: ${say.message || r.status}`)
    }
  }
  // Can this key write here? Asked at login, so nobody finds out after an hour of work.
  async check() {
    const r = await this.call('GET', '')
    if (!r.permissions?.push) throw trouble('denied')
    return r
  }
  async head() {
    const { object } = await this.call('GET', `/git/ref/heads/${this.branch}`), { tree } = await this.call('GET', `/git/commits/${object.sha}`)
    return { commit: object.sha, tree: tree.sha }
  }
  async files(tree) {
    const { tree: list, truncated } = await this.call('GET', `/git/trees/${tree}?recursive=1`)
    if (truncated) throw new Trouble('other', 'ملفات المستودع أكتر من اللي جيت هاب بيعرضه مرة واحدة.')
    return new Map(list.filter(f => f.type === 'blob').map(f => [f.path, f.sha]))
  }
  read(path, ref) { return this.call('GET', `/contents/${path}?ref=${ref}`, null, 'application/vnd.github.raw+json') }
  async history(path, count = 30) {
    return (await this.call('GET', `/commits?sha=${this.branch}&path=${encodeURIComponent(path)}&per_page=${count}`)).map(c => ({ sha: c.sha, message: c.commit.message.split('\n')[0], at: c.commit.committer.date }))
  }
  // files: path -> words, Blob, or null to remove it.
  async publish(base, files, message, progress = () => {}) {
    const entries = [], entry = (path, rest) => entries.push({ path, mode: '100644', type: 'blob', ...rest })
    const heavy = [...files].filter(([, d]) => d instanceof Blob), steps = heavy.length + 3
    let done = 0
    for (const [path, data] of heavy) {
      entry(path, { sha: (await this.call('POST', '/git/blobs', { content: await base64(data), encoding: 'base64' })).sha })
      progress(++done / steps)
    }
    for (const [path, data] of files) if (!(data instanceof Blob)) entry(path, data === null ? { sha: null } : { content: data })
    // The pages travel in parts, so no single request is large.
    let tree = base.tree, part = [], weight = 0
    const send = async () => { if (part.length) tree = (await this.call('POST', '/git/trees', { base_tree: tree, tree: part })).sha; part = []; weight = 0 }
    for (const one of entries) {
      const size = (one.content?.length || 0) * 2
      if (part.length && (weight + size > 3e6 || part.length > 150)) await send()
      part.push(one)
      weight += size
    }
    await send()
    progress(++done / steps)
    const commit = await this.call('POST', '/git/commits', { message, tree, parents: [base.commit] })
    progress(++done / steps)
    await this.call('PATCH', `/git/refs/heads/${this.branch}`, { sha: commit.sha, force: false })
    progress(1)
    return { commit: commit.sha, tree }
  }
}
