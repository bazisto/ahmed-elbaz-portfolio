// node --test "web/tests/*.test.mjs"
// Rules every page must keep. They run on a neutral site, and on the real
// content too when it is on this computer.
import assert from 'node:assert/strict'
import { existsSync, openSync, readFileSync, readSync, closeSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { home } from '../build.mjs'
import { LANGS, WORDS, everything, pages, render, rows, twoLines } from '../src/render.js'
import { fixture, mediaOf } from './fixture.mjs'

const place = pathToFileURL(home + '/'), real = new URL('content/site.json', place), sites = [['a neutral site', fixture()]]
if (existsSync(real)) sites.push(['the real content', JSON.parse(readFileSync(real, 'utf8'))])
const all = (text, re) => [...text.matchAll(re)].map(m => m[1])
const plain = html => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ')
const get = (s, path) => path.split('.').reduce((o, k) => o?.[k], s)

for (const [name, s] of sites) {
  const out = everything(s), list = pages(s), media = mediaOf(s), home = new URL(s.site.url).pathname
  const at = path => path.endsWith('.html') ? path : path + 'index.html'

  test(`${name}: both languages have the same pages`, () => {
    const of = lang => list.filter(p => p.path.startsWith(lang + '/')).map(p => p.path.slice(3))
    assert.deepEqual(of('en'), of('ar'))
    assert.ok(out['index.html'] && out['404.html'] && out['sitemap.xml'])
    assert.equal(all(out['sitemap.xml'], /<loc>([^<]+)</g).length, of('en').length * 2)
  })

  test(`${name}: every page is whole`, () => {
    for (const p of list) {
      const html = out[at(p.path)], where = p.path || 'root'
      assert.match(html, new RegExp(`<html[^>]* lang="${p.lang}"[^>]*>`), where)
      assert.match(html, p.lang === 'ar' ? /<html[^>]* dir="rtl"/ : /<html(?![^>]*dir="rtl")/, where)
      assert.equal(all(html, /(<h1[ >])/g).length, 1, where + ' has one h1')
      assert.ok(all(html, /<title>([^<]+)<\/title>/g)[0]?.length > 3, where)
      assert.doesNotMatch(plain(html), /undefined|\bnull\b|NaN|\[object/, where)
      assert.doesNotMatch(html, /="(undefined|null|NaN)|\[object/, where)
      const ids = all(html, / id="([^"]+)"/g)
      assert.equal(new Set(ids).size, ids.length, where + ' has no id twice')
      if (p.kind !== 'lost') for (const l of LANGS) assert.match(html, new RegExp(`hreflang="${l}" href="${s.site.url.replace(/[.]/g, '\\.')}`), where)
    }
  })

  test(`${name}: every link and picture leads somewhere`, () => {
    const ids = Object.fromEntries(Object.entries(out).map(([k, html]) => [k, new Set(all(html, / id="([^"]+)"/g))]))
    for (const p of list) {
      const html = out[at(p.path)], here = new URL(home + p.path, 'https://x.test')
      // The old site's anchors, which the root page sends on.
      const old = p.root ? Object.values(JSON.parse(html.match(/ data-root="([^"]+)"/)[1].replaceAll('&quot;', '"'))).flatMap(to => LANGS.map(l => `${l}/${to}`)) : []
      if (p.root) assert.ok(old.length > 30)
      for (const href of [...old, ...all(html, /<a [^>]*href="([^"]+)"/g)]) {
        if (/^(https?|mailto|tel):/.test(href)) continue
        const url = new URL(href.replaceAll('&amp;', '&'), here), path = url.pathname.slice(home.length)
        assert.ok(url.pathname.startsWith(home), `${p.path}: ${href} stays inside`)
        if (path.startsWith('admin/')) continue
        if (path.startsWith('media/')) { assert.ok(media.has(path.slice(6)), `${p.path}: ${href}`); continue }
        const file = path.endsWith('/') || !path ? path + 'index.html' : path
        assert.ok(out[file], `${p.path}: ${href} opens a page`)
        if (url.hash) assert.ok(ids[file].has(decodeURIComponent(url.hash.slice(1))), `${p.path}: ${href} finds its place`)
      }
      const files = [...all(html, /(?:src|poster|data-film|data-loop)="[^"]*media\/([^"]+)"/g), ...all(html, /srcset="([^"]+)"/g).flatMap(v => v.split(', ').map(x => x.split(' ')[0].split('media/')[1]))]
      for (const f of files) assert.ok(media.has(f), `${p.path}: ${f} exists`)
      for (const tag of html.match(/<img [^>]+>/g) || []) { assert.match(tag, / alt="/, p.path); assert.match(tag, / width="\d+"[^>]* height="\d+"/, p.path) }
      for (const b of html.match(/<button[\s\S]*?<\/button>/g) || []) assert.ok(/aria-label="[^"]+"/.test(b) || plain(b).trim(), p.path + ': every button has a name')
    }
  })

  test(`${name}: marks for the editor only when editing, and each finds its data`, () => {
    for (const p of list) {
      assert.doesNotMatch(out[at(p.path)], / data-[et]="/, p.path)
      if (p.kind === 'lost' || p.root) continue
      const html = render(s, p, { edit: true })
      for (const path of all(html, / data-[et]="([^"]+)"/g)) assert.ok(get(s, path) !== undefined || path.startsWith('words.') || /\.(title|line|text|sub|hero)$/.test(path), `${p.path}: ${path}`)
    }
  })
}

test('hidden parts are on no page', () => {
  const out = everything(fixture())
  for (const [path, html] of Object.entries(out)) assert.doesNotMatch(html, /HIDDEN|gamma|third/, path)
})
test('words from the owner can never become code', () => {
  const s = fixture(), bad = '"><script>alert(1)</script><img src=x onerror=alert(2)>\'', evil = { en: bad, ar: bad }
  s.site.name = evil; s.contact.title = evil; s.projects.alpha.title = evil; s.projects.alpha.blocks[1].images[0].title = evil; s.sections[0].title = evil; s.images['pic-1'].alt = evil; s.about.text = evil; s.words.menu = evil; s.site.links[0].name = bad
  for (const [path, html] of Object.entries(everything(s))) { assert.doesNotMatch(html, /<script>alert|<img src=x/, path); if (path.endsWith('.html')) assert.equal(html.match(/<script/g).length, everything(fixture())[path].match(/<script/g).length, path) }
})
test('an empty site still opens', () => {
  const s = fixture()
  s.projects = {}; s.films = {}; s.home.wheel = []; s.site.links = []; s.about.jobs = []; s.about.tools = []
  for (const x of s.sections) x.branches = []
  for (const html of Object.values(everything(s))) assert.doesNotMatch(plain(html), /undefined|NaN/)
  s.sections = []
  assert.ok(everything(s)['en/index.html'])
})
test('an older site without newer parts still opens', () => {
  const s = fixture()
  delete s.share; delete s.words; delete s.v; delete s.projects.beta.facts; delete s.sections[0].tall; delete s.projects.alpha.blocks[8].items
  s.projects.alpha.cover = 'gone'; s.projects.alpha.blocks[1].images[1].i = 'gone'; s.projects.alpha.blocks[10].films.push('gone')
  for (const [path, html] of Object.entries(everything(s))) assert.doesNotMatch(plain(html), /undefined|NaN/, path)
})
test('rows keep the order and lose nothing', () => {
  for (let n = 0; n < 30; n++) {
    const items = Array.from({ length: n }, (_, i) => ({ i, r: [.5625, .8, 1, 1.78, 3.2][(i * 7 + n) % 5], lead: i % 11 === 10 })), out = rows(items, x => x.r)
    assert.deepEqual(out.flat().map(x => x.i), items.map(x => x.i))
    for (const row of out) { assert.ok(row.length && row.length <= 5); if (row.some(x => x.lead)) assert.equal(row.length, 1) }
  }
  assert.deepEqual(twoLines('Brand Design'), ['Brand', 'Design'])
  assert.deepEqual(twoLines('One'), ['One'])
})
test('every interface word is there in both languages', () => { for (const [k, v] of Object.entries(WORDS)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[1], k) } })

if (sites[1]) test('the real content: files are ready for the web', () => {
  const s = sites[1][1], own = s.site.phone.replace(/\D/g, '')
  let total = 0
  for (const f of mediaOf(s)) {
    const file = new URL('media/' + f, place), { size } = statSync(file)
    total += size
    assert.ok(size < 100 * 2 ** 20, f + ' is under GitHub’s limit for one file')
    if (!f.endsWith('.mp4')) { assert.ok(size < 900 * 1024, `${f} is ${size >> 10} KB`); continue }
    // The index comes first, so a film starts before it is fully loaded.
    const head = Buffer.alloc(4096), fd = openSync(file); readSync(fd, head, 0, 4096, 0); closeSync(fd)
    assert.ok(head.includes('moov'), f + ' starts at once')
  }
  assert.ok(total < 900 * 2 ** 20, 'the whole site is under GitHub Pages’ limit')
  for (const [id, i] of Object.entries(s.images)) assert.ok(i.alt.en && i.alt.ar, id + ' has words for both languages')
  // No phone number but the owner's own.
  const numbers = JSON.stringify(s).match(/(?:\+?\d[\s-]?){10,14}/g) || []
  for (const n of numbers) { const d = n.replace(/\D/g, ''); if (/^(20|0)?1[0125]\d{8}$/.test(d) || /^(966|0)?5\d{8}$/.test(d)) assert.ok(own.endsWith(d.slice(-9)), 'a number that is not his: ' + n) }
})
