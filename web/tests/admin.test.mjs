// The admin without a browser: the locked key, one commit per publish, and what
// happens when something goes wrong. GitHub is the stand-in in web/trial.mjs.
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { everything } from '../src/render.js'
import { shaOf as gitSha, trial } from '../trial.mjs'
import { fixture, mediaOf } from './fixture.mjs'

// The few browser parts these modules expect.
const kept = new Map()
globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) }
globalThis.location = new URL('https://example.test/site/admin/')
globalThis.FileReader = class { async readAsDataURL(blob) { this.result = 'data:;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64'); this.onload() } }
const vault = await import('../src/admin/vault.js'), { Repo, shaOf } = await import('../src/admin/github.js'), { changesOf, problemsOf } = await import('../src/admin/publish.js')

const dir = mkdtempSync(join(tmpdir(), 'baz-test-'))
after(() => rmSync(dir, { recursive: true, force: true }))
const site = fixture(), write = (path, data) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), data) }
for (const [path, text] of Object.entries(everything(site))) write(path, text)
for (const name of mediaOf(site)) write('media/' + name, 'old ' + name)
write('content/site.json', JSON.stringify(site, null, 1))

// A key made for this test only.
const KEY = 'test-' + Math.random().toString(36).slice(2)
function github({ key = KEY, fault, token = key } = {}) {
  const hub = trial({ dist: dir, key, fault }), calls = []
  globalThis.fetch = async (url, { method, headers, body }) => {
    const u = new URL(url), path = u.pathname.replace('/repos/someone/site', '')
    calls.push(`${method} ${path}`)
    const [status, say] = hub.answer(method, path, u.searchParams, headers.authorization, body && JSON.parse(body))
    return new Response(Buffer.isBuffer(say) ? say : JSON.stringify(say), { status })
  }
  return { hub, calls, repo: new Repo({ name: 'someone/site', token, api: 'https://api.example.test' }) }
}
const fails = kind => e => { assert.equal(e.kind, kind); assert.match(e.message, /[؀-ۿ]/); return true }

test('the key is locked with the password and never kept in plain words', async () => {
  const secret = 'not-a-real-key-' + Math.random(), password = 'كلمة سر للتجربة'
  assert.equal(await vault.unlock(password), null)
  await vault.lock(secret, password, { repo: 'someone/site' })
  assert.ok(![...kept.values()].some(v => v.includes(secret) || v.includes(password)))
  assert.equal(vault.known().repo, 'someone/site')
  assert.equal(await vault.unlock('another password'), null)
  assert.equal(await vault.unlock(password), secret)
  const first = kept.get('baz.admin')
  await vault.lock(secret, password)
  assert.notEqual(first, kept.get('baz.admin'), 'locked differently every time')
  vault.forget()
  assert.equal(vault.known(), null)
})

test('files get the name Git would give them', async () => {
  for (const data of ['', 'hello', 'كلام عربي']) assert.equal(await shaOf(data), gitSha(Buffer.from(data)))
  assert.equal(await shaOf('hello'), 'b6fc4c620b67d95f953a5c1c1230aaab5db5a1b0')
})

test('a wrong key, a missing repository and a read-only key say what is wrong', async () => {
  await assert.rejects(github({ token: 'wrong' }).repo.check(), fails('key'))
  await assert.rejects(github({ token: KEY + '-read' }).repo.check(), fails('denied'))
  await assert.rejects(github({ fault: () => [404, { message: 'Not Found' }] }).repo.check(), fails('missing'))
  assert.ok((await github().repo.check()).permissions.push)
})

test('a publish is one commit with only the files that changed', async () => {
  const { hub, repo, calls } = github(), base = await repo.head(), before = await repo.files(base.tree)
  const done = await repo.publish(base, new Map([['en/index.html', 'new words'], ['media/new.webp', new Blob(['picture'])], ['en/work/second/index.html', null]]), 'Test')
  assert.equal(hub.head(), done.commit)
  assert.equal(calls.filter(c => c === 'POST /git/blobs').length, 1)
  assert.equal(calls.filter(c => c === 'POST /git/commits').length, 1)
  assert.equal(calls.at(-1), 'PATCH /git/refs/heads/main')
  const now = await repo.files(done.tree), different = [...new Set([...before.keys(), ...now.keys()])].filter(p => before.get(p) !== now.get(p)).sort()
  assert.deepEqual(different, ['en/index.html', 'en/work/second/index.html', 'media/new.webp'])
  assert.equal(hub.file('en/index.html').toString(), 'new words')
  assert.equal(hub.file('media/new.webp').toString(), 'picture')
  assert.ok(!hub.file('en/work/second/index.html'))
})

test('many pages travel in parts and still arrive as one commit', async () => {
  const { hub, repo, calls } = github(), base = await repo.head(), files = new Map(Array.from({ length: 400 }, (_, i) => [`en/many/${i}/index.html`, `page ${i}`]))
  await repo.publish(base, files, 'Many')
  assert.ok(calls.filter(c => c === 'POST /git/trees').length > 2)
  assert.equal(calls.filter(c => c === 'POST /git/commits').length, 1)
  for (const [path, words] of files) assert.equal(hub.file(path).toString(), words)
})

test('a publish from another device is never overwritten silently', async () => {
  const { hub, repo } = github(), base = await repo.head()
  hub.push({ 'en/index.html': 'the other device' })
  await assert.rejects(repo.publish(base, new Map([['en/index.html', 'mine']]), 'Late'), fails('moved'))
  assert.equal(hub.file('en/index.html').toString(), 'the other device')
})

test('nothing changes on the site when a publish breaks half way', async () => {
  let armed = true
  const { hub, repo } = github({ fault: (method, path) => armed && path === '/git/commits' && method === 'POST' ? [403, { message: 'Resource not accessible' }] : null }), base = await repo.head()
  await assert.rejects(repo.publish(base, new Map([['en/index.html', 'half']]), 'Broken'), fails('denied'))
  assert.equal(hub.head(), base.commit)
  armed = false
  await repo.publish(base, new Map([['en/index.html', 'whole']]), 'Again')
  assert.equal(hub.file('en/index.html').toString(), 'whole')
})

test('a short failure on GitHub’s side is tried again', { timeout: 20000 }, async () => {
  let turns = 0
  const { repo } = github({ fault: (method, path) => path.startsWith('/git/ref') && turns++ < 1 ? [502, {}] : null })
  assert.ok((await repo.head()).commit)
  assert.equal(turns, 2)
})

test('earlier versions can be listed and read', async () => {
  const { hub, repo } = github()
  hub.push({ 'content/site.json': '{"version":2}' }, 'Site: second (admin)')
  const list = await repo.history('content/site.json')
  assert.equal(list[0].message, 'Site: second (admin)')
  assert.equal(JSON.parse(await repo.read('content/site.json', list[0].sha)).version, 2)
  assert.equal(JSON.parse(await repo.read('content/site.json', list.at(-1).sha)).version, 1)
})

test('the publish window lists every kind of change', () => {
  const now = structuredClone(site), said = () => changesOf(site, now).map(c => c.text).join('\n')
  assert.equal(said(), '')
  now.projects.alpha.title.ar = 'اسم جديد'
  assert.match(said(), /اسم جديد: اتعدّل/)
  now.projects.beta.hidden = true
  assert.match(said(), /مشروع Beta: اتخفى/)
  delete now.projects.gamma
  assert.match(said(), /اتمسح: مشروع HIDDENPROJECT/)
  now.projects.delta = structuredClone(site.projects.beta)
  assert.match(said(), /مشروع جديد/)
  now.sections.reverse(); now.home.wheel.pop(); now.contact.line.en = 'x'; now.about.text.en = 'x'; now.words.menu = { ar: 'x' }; now.films.one.len = 1; now.images['pic-1'].alt.en = 'x'
  for (const word of [/ترتيب الأقسام/, /خلفية الرئيسية/, /التواصل/, /نبذة/, /كلمات الواجهة/, /فيلم الفيلم الأول/, /وصف صورة واحدة/]) assert.match(said(), word)
  for (const c of changesOf(site, now)) assert.ok(c.path, c.text)
})

test('a publish that would break a page is stopped with the reason', () => {
  assert.deepEqual(problemsOf(site), [])
  const wrong = change => { const s = structuredClone(site); change(s); return problemsOf(s).map(p => p.text).join('\n') }
  assert.match(wrong(s => { s.projects.alpha.title = { en: '', ar: ' ' } }), /من غير اسم/)
  assert.match(wrong(s => { s.projects.alpha.cover = 'gone' }), /من غير غلاف/)
  assert.match(wrong(s => { s.sections[0].object = 'gone' }), /من غير مجسم/)
  assert.match(wrong(s => { s.sections[0].accent = 'red' }), /لون قسم/)
  assert.match(wrong(s => { delete s.projects.beta }), /اتمسح/)
  assert.match(wrong(s => { s.site.email = 'nothing' }), /الإيميل/)
  assert.match(wrong(s => { s.site.whatsapp = '+20 1' }), /الواتساب/)
  assert.match(wrong(s => { s.films.link.url = 'javascript:alert(1)' }), /لينك فيلم/)
  assert.match(wrong(s => { s.site.links[0].url = 'javascript:alert(1)' }), /لينك Network/)
})
