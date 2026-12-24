// A stand-in for GitHub on this computer. The admin talks to it exactly as it
// talks to the real one, so publishing can be tried and tested with no account:
//   node web/serve.mjs --trial
// What is published here stays in web/local/ and never reaches the live site.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { everything } from './src/render.js'

export const KEY = 'trial-key'
const sha1 = data => createHash('sha1').update(data).digest('hex')
export const shaOf = data => sha1(Buffer.concat([Buffer.from(`blob ${data.length}\0`), data]))

export function trial({ dist, local, key = KEY, fault }) {
  const known = new Map(), blobs = new Map(), trees = new Map(), commits = new Map()
  let head, stamp
  const at = name => join(local, name), list = dir => existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => join(f.parentPath, f.name)) : []
  function name(file) {
    const { size, mtimeMs } = statSync(file), seen = known.get(file)
    if (seen?.size === size && seen.mtimeMs === mtimeMs) return seen.sha
    const sha = shaOf(readFileSync(file))
    known.set(file, { size, mtimeMs, sha })
    blobs.set(sha, file)
    return sha
  }
  const put = data => { const body = Buffer.from(data), sha = shaOf(body); if (!blobs.has(sha)) blobs.set(sha, body); return sha }
  const read = sha => { const b = blobs.get(sha); return typeof b === 'string' ? readFileSync(b) : b }
  const treeOf = map => { const sha = sha1(JSON.stringify([...map].sort())); trees.set(sha, map); return sha }
  function record(commit) { const sha = sha1(JSON.stringify(commit)); commits.set(sha, { sha, ...commit }); return sha }

  // The finished build, plus whatever was published here before.
  function start() {
    const file = join(dist, 'content/site.json'), now = existsSync(file) ? statSync(file).mtimeMs : stamp
    if (stamp === now) return
    stamp = now
    const map = new Map()
    for (const f of list(dist)) map.set(relative(dist, f).replaceAll('\\', '/'), name(f))
    const base = treeOf(map), first = record({ tree: base, parents: [], message: 'The build', at: new Date(now).toISOString() })
    head = first
    if (!local || !existsSync(at('site.json'))) return
    const site = JSON.parse(readFileSync(at('site.json'), 'utf8')), mine = new Map(map)
    site.v = JSON.parse(readFileSync(join(dist, 'content/site.json'), 'utf8')).v
    for (const p of mine.keys()) if (/^(en|ar)\//.test(p)) mine.delete(p)
    for (const [p, words] of Object.entries(everything(site))) mine.set(p, put(words))
    mine.set('content/site.json', put(JSON.stringify(site, null, 1)))
    for (const f of list(at('media'))) mine.set('media/' + relative(at('media'), f), name(f))
    const past = existsSync(at('commits.json')) ? JSON.parse(readFileSync(at('commits.json'), 'utf8')) : []
    for (const c of past) { const old = new Map(mine); old.set('content/site.json', name(at(`versions/${c.site}.json`))); head = record({ tree: treeOf(old), parents: [head], message: c.message, at: c.at }) }
    head = record({ tree: treeOf(mine), parents: [head], message: 'The last trial', at: new Date().toISOString() })
  }
  function remember(commit) {
    const map = trees.get(commit.tree), before = trees.get(commits.get(commit.parents[0]).tree), site = map.get('content/site.json')
    mkdirSync(at('versions'), { recursive: true })
    mkdirSync(at('media'), { recursive: true })
    writeFileSync(at('site.json'), read(site))
    writeFileSync(at(`versions/${site}.json`), read(site))
    for (const [p, sha] of map) if (p.startsWith('media/') && before.get(p) !== sha) writeFileSync(at(p), read(sha))
    const past = existsSync(at('commits.json')) ? JSON.parse(readFileSync(at('commits.json'), 'utf8')) : []
    writeFileSync(at('commits.json'), JSON.stringify([...past, { site, message: commit.message, at: commit.at }].slice(-60), null, 1))
  }

  // One GitHub call: [status, body]. Bodies that are Buffers are raw files.
  function answer(method, path, query, auth, body) {
    start()
    const broken = fault?.(method, path)
    if (broken) return broken
    if (auth !== `Bearer ${key}` && auth !== `Bearer ${key}-read`) return [401, { message: 'Bad credentials' }]
    const ask = `${method} ${path}`
    let m
    if (ask === 'GET ') return [200, { full_name: 'trial', permissions: { push: auth === `Bearer ${key}` } }]
    if (/^GET \/git\/ref\/heads\/\w+$/.test(ask)) return [200, { object: { sha: head } }]
    if ((m = /^GET \/git\/commits\/(\w+)$/.exec(ask)) && commits.has(m[1])) return [200, { tree: { sha: commits.get(m[1]).tree } }]
    if ((m = /^GET \/git\/trees\/(\w+)$/.exec(ask)) && trees.has(m[1])) return [200, { truncated: false, tree: [...trees.get(m[1])].map(([path, sha]) => ({ path, sha, type: 'blob' })) }]
    if (m = /^GET \/contents\/(.+)$/.exec(ask)) {
      const map = trees.get(commits.get(query.get('ref') || head)?.tree), sha = map?.get(decodeURIComponent(m[1]))
      return sha ? [200, read(sha)] : [404, { message: 'Not Found' }]
    }
    if (ask === 'GET /commits') {
      const out = [], path = query.get('path')
      for (let c = commits.get(head); c; c = commits.get(c.parents[0])) if (trees.get(c.tree).get(path) !== trees.get(commits.get(c.parents[0])?.tree)?.get(path)) out.push({ sha: c.sha, commit: { message: c.message, committer: { date: c.at } } })
      return [200, out.slice(0, +query.get('per_page') || 30)]
    }
    if (auth !== `Bearer ${key}`) return [403, { message: 'Resource not accessible by personal access token' }]
    if (ask === 'POST /git/blobs') return [201, { sha: put(Buffer.from(body.content, body.encoding)) }]
    if (ask === 'POST /git/trees') {
      const map = new Map(trees.get(body.base_tree))
      for (const f of body.tree) {
        if (f.sha === null) { if (!map.delete(f.path)) return [422, { message: 'GitRPC::BadObjectState' }]; continue }
        const sha = f.sha || put(f.content)
        if (!blobs.has(sha)) return [422, { message: 'tree.sha is not a blob' }]
        map.set(f.path, sha)
      }
      return [201, { sha: treeOf(map) }]
    }
    if (ask === 'POST /git/commits') return [201, { sha: record({ tree: body.tree, parents: body.parents, message: body.message, at: new Date().toISOString() }) }]
    if (/^PATCH \/git\/refs\/heads\/\w+$/.test(ask)) {
      const commit = commits.get(body.sha)
      if (!commit || (commit.parents[0] !== head && !body.force)) return [422, { message: 'Update is not a fast forward' }]
      head = body.sha
      if (local) remember(commit)
      return [200, { object: { sha: head } }]
    }
    return [404, { message: 'Not Found' }]
  }
  // What the site itself shows: the last published tree.
  const file = path => { start(); const sha = trees.get(commits.get(head).tree).get(path); return sha && (blobs.get(sha) ?? null) }
  return { answer, file, head: () => head, tree: () => trees.get(commits.get(head).tree), read, push: (changes, message = 'From elsewhere') => { start(); const map = new Map(trees.get(commits.get(head).tree)); for (const [p, d] of Object.entries(changes)) map.set(p, put(d)); head = record({ tree: treeOf(map), parents: [head], message, at: new Date().toISOString() }) } }
}
