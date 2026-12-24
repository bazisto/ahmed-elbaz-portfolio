// Uses the site the way people do, in Edge. Projects are found in content/site.json, so nothing here names one.
//   node web/tests/browser.mjs [--url http://127.0.0.1:8793/ahmed-elbaz-portfolio/] [--only viewer,menu]
// The local site needs: node web/serve.mjs --trial. On the published address only the login page of the admin is opened.
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { everything, pages } from '../src/render.js'
import { mediaOf } from './fixture.mjs'

const { chromium } = createRequire(new URL('../../docs/qa/package.json', import.meta.url))('playwright')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const base = arg('url', 'http://127.0.0.1:8793/ahmed-elbaz-portfolio/'), local = new URL(base).hostname === '127.0.0.1', only = arg('only')?.split(',')
const site = await (await fetch(base + 'content/site.json')).json(), shown = site.sections.filter(s => !s.hidden)
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const rest = ms => new Promise(done => setTimeout(done, ms))
// The first project with a block like this one.
const has = test => Object.keys(site.projects).find(id => !site.projects[id].hidden && site.projects[id].blocks.some(b => !b.hidden && test(b)))

const wrong = new Map()
async function open(path, { phone, size = [1440, 900], job, ...more } = {}) {
  const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: size[0], height: size[1] }, deviceScaleFactor: phone ? 2 : 1, isMobile: !!phone, hasTouch: !!phone, locale: 'en-US', ...more }), page = await context.newPage()
  page.setDefaultTimeout(9000)
  const note = text => wrong.set(job, [...(wrong.get(job) || []), `${path}: ${text}`])
  page.on('pageerror', e => note(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/404 \(Not Found\)/.test(m.text())) note(m.text().slice(0, 200)) })
  page.on('response', r => { if (r.status() >= 400 && !page.expected?.(r.url())) note(`${r.status()} ${r.url().slice(base.length)}`) })
  if (path !== null) { await page.goto(base + path, { waitUntil: 'load' }); await rest(700) }
  return page
}
const top = page => page.evaluate(() => Math.round(scrollY))

const jobs = {
  async 'every page, desktop, English'(job) { await walk(job, 'en', false) },
  async 'every page, phone, Arabic'(job) { await walk(job, 'ar', true) },
  async 'every page, tablet and lying phone'(job) { await Promise.all([walk(job, 'ar', false, [820, 1180]), walk(job, 'en', false, [844, 390])]) },
  async 'every media file answers'() {
    const list = [...mediaOf(site)], bad = []
    await Promise.all(Array.from({ length: 24 }, async () => { while (list.length) { const f = list.pop(), r = await fetch(base + 'media/' + f, { method: 'HEAD' }).catch(() => ({ status: 0 })); if (r.status !== 200) bad.push(f) } }))
    assert.deepEqual(bad, [])
  },
  async 'the published pages are the ones the content makes'() {
    const list = Object.entries(everything(site)), bad = []
    await Promise.all(Array.from({ length: 12 }, async () => { while (list.length) { const [path, text] = list.pop(), got = await (await fetch(base + path, { cache: 'no-store' })).text(); if (got !== text) bad.push(path) } }))
    assert.deepEqual(bad, [])
  },
  async home(job) {
    const page = await open('ar/', { job })
    assert.equal(await page.locator('.stage canvas').count(), 1, 'the paper stage runs')
    const pause = page.locator('.home [data-pause]').first()
    await pause.click()
    assert.equal(await pause.getAttribute('aria-pressed'), 'true')
    await pause.click()
    // Scrolling brings every section to the front, and what is drawn is what opens.
    const found = new Set(), long = await page.evaluate(() => document.querySelector('.run').offsetHeight)
    for (let y = 0; y < long && found.size < shown.length; y += 150) {
      await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y)
      await rest(130)
      const id = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('a[href*="/work/"]')?.getAttribute('href').split('/').at(-2))
      if (id) found.add(id)
    }
    assert.deepEqual([...found].sort(), shown.map(s => s.id).sort())
  },
  async 'every section has its own entrance'(job) {
    await Promise.all(shown.map(async s => {
      const page = await open('en/about/', { job })
      await page.locator(`.tabs a[href*="/work/${s.id}/"]`).click({ noWaitAfter: true })
      await page.waitForURL(`**/work/${s.id}/`)
      await page.waitForFunction(() => !document.querySelector('.curtain')).catch(() => assert.fail('the curtain stays'))
      assert.equal(await page.evaluate(() => document.documentElement.dataset.enter), undefined)
      assert.ok(await page.evaluate(() => { const c = document.querySelector('canvas.living, .living canvas, .living'); return c && c.getBoundingClientRect().width > 100 }), 'its background is there')
      await page.goBack(); await rest(500)
      assert.ok(page.url().endsWith('/en/about/'))
    }))
  },
  async 'a project and back to the same place'(job) {
    const page = await open(`en/work/${shown[0].id}/`, { job }), card = page.locator('.card').nth(2)
    await card.scrollIntoViewIfNeeded(); await rest(500)
    const y = await top(page)
    await card.click({ noWaitAfter: true }); await page.waitForURL('**/projects/**'); await rest(700)
    await page.goBack(); await rest(900)
    const now = await top(page)
    assert.ok(Math.abs(now - y) < 8, `the list was at ${y} and is at ${now}`)
  },
  async 'next and previous project'(job) {
    const page = await open(`ar/projects/${has(b => b.t === 'gallery')}/`, { job }), first = page.url(), h = () => page.locator('h1').innerText(), name = await h()
    const next = page.locator('.local-go a').last()
    await next.click(); await page.waitForURL(u => u.href !== first); await rest(400)
    assert.notEqual(await h(), name)
    await page.locator('.local-go a').first().click(); await page.waitForURL(first); await rest(300)
    assert.equal(await h(), name)
  },
  async viewer(job) {
    for (const phone of [false, true]) {
      const page = await open(`ar/projects/${has(b => b.t === 'gallery' && b.look === 'rows' && b.images.length > 3)}/`, { job, phone }), pic = page.locator('.gallery [data-zoom]').nth(1)
      await pic.scrollIntoViewIfNeeded(); await rest(500)
      const y = await top(page)
      // However long the owner's description is, the picture and the buttons stay on the screen.
      await page.evaluate(() => document.querySelectorAll('.gallery figure').forEach(f => { f.querySelector('figcaption')?.remove(); f.querySelector('img').alt = 'وصف طويل للصورة '.repeat(14) }))
      await pic.click(); await rest(600)
      const out = await page.evaluate(() => [...document.querySelectorAll('.deck-bar button')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 0 || r.width < 44 }).map(b => b.ariaLabel))
      assert.deepEqual(out, [], 'the viewer buttons are on the screen')
      const src = () => page.evaluate(() => { const d = document.querySelector('dialog[open]'), n = [...d.querySelectorAll('img')].find(i => { const r = i.getBoundingClientRect(); return r.left >= -2 && r.right <= innerWidth + 2 && r.width > 50 }); return n?.src })
      const one = await src()
      assert.ok(one, 'the picture is shown whole')
      await page.keyboard.press('ArrowLeft'); await rest(700)
      assert.notEqual(await src(), one, 'the next picture comes')
      await page.keyboard.press('Escape'); await rest(500)
      assert.equal(await page.locator('dialog[open]').count(), 0)
      assert.ok(Math.abs(await top(page) - y) < 3, 'the page did not move')
      assert.ok(await page.evaluate(() => document.activeElement.dataset.zoom !== undefined), 'focus is back on the picture')
      await page.context().close()
    }
  },
  async presentation(job) {
    const page = await open(`en/projects/${has(b => b.t === 'gallery')}/`, { job })
    await page.locator('[data-present]').click(); await rest(900)
    const at = () => page.locator('.deck output').innerText(), one = await at()
    await page.keyboard.press('ArrowRight'); await rest(600)
    assert.notEqual(await at(), one)
    await page.keyboard.press('End'); await rest(600)
    await page.evaluate(() => document.exitFullscreen?.().catch(() => {})); await rest(300)
    if (await page.locator('.deck[open]').count()) await page.keyboard.press('Escape')
    await rest(500)
    assert.equal(await page.locator('.deck[open]').count(), 0)
  },
  async 'films play one at a time'(job) {
    const id = has(b => b.t === 'film' && b.films.filter(f => site.films[f]?.src).length > 1), page = await open(`en/projects/${id}/`, { job }), plays = page.locator('.film .play')
    for (const n of [0, 1]) { await plays.nth(n).scrollIntoViewIfNeeded(); await plays.nth(n).click(); await rest(1300) }
    const state = await page.evaluate(() => [...document.querySelectorAll('.film video')].map(v => [v.paused, v.currentTime > .2, v.error?.message]))
    assert.deepEqual(state, [[true, true, undefined], [false, true, undefined]])
  },
  async 'strips and before-and-after'(job) {
    for (const lang of ['en', 'ar']) {
      const page = await open(`${lang}/projects/${has(b => b.look === 'carousel' && b.images.length > 4)}/`, { job }), strip = page.locator('.strip').first()
      await strip.scrollIntoViewIfNeeded(); await rest(400)
      const left = () => strip.locator('.track').evaluate(n => Math.abs(n.scrollLeft)), from = await left()
      await strip.locator('[data-step="1"]').click(); await rest(900)
      assert.ok(await left() > from + 50, lang)
      await page.context().close()
    }
    const same = has(b => b.t === 'compare' && Math.abs(site.images[b.before].w / site.images[b.before].h / (site.images[b.after].w / site.images[b.after].h) - 1) < .025)
    if (!same) return
    const page = await open(`en/projects/${same}/`, { job }), face = page.locator('.compare-face').first()
    await face.scrollIntoViewIfNeeded(); await rest(400)
    const x = () => face.evaluate(n => parseFloat(n.style.getPropertyValue('--x'))), before = await x()
    await face.locator('input').focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight')
    assert.notEqual(await x(), before)
  },
  async 'the other language opens at the same place'(job) {
    const page = await open(`en/work/${shown[0].id}/`, { job })
    await page.evaluate(() => document.querySelectorAll('.branch')[2].scrollIntoView({ behavior: 'instant' })); await rest(400)
    await page.evaluate(() => document.querySelector('.menu .lang').click()); await page.waitForURL('**/ar/**'); await rest(900)
    assert.ok(await page.evaluate(() => Math.abs(document.querySelectorAll('.branch')[2].getBoundingClientRect().top) < innerHeight * .5))
  },
  async 'the menu on a phone'(job) {
    const page = await open('ar/', { job, phone: true })
    await page.locator('.top .menu-button').tap(); await rest(500)
    assert.ok(await page.evaluate(() => document.querySelector('#menu').contains(document.activeElement)))
    for (const n of await page.locator('#menu a:visible, #menu button:visible').all()) { const r = await n.boundingBox(); assert.ok(r.height >= 43.5, 'easy to touch: ' + await n.innerText()) }
    await page.keyboard.press('Escape'); await rest(300)
    assert.ok(await page.evaluate(() => document.activeElement.matches('[data-menu]')), 'focus is back')
    await page.locator('.top .menu-button').tap(); await rest(400); await page.locator('.fold button').first().tap(); await rest(300)
    await page.locator('.fold ul:not([hidden]) a').nth(1).tap(); await page.waitForURL('**/work/**'); await rest(1800)
    const id = shown[0].branches.filter(b => !b.hidden)[1].id, y = await page.evaluate(id => document.getElementById(id).getBoundingClientRect().top, id)
    assert.ok(y > -20 && y < 300, 'opens at the branch')
  },
  async 'addresses of the old site'(job) {
    for (const [path, locale, to] of [['', 'en-US', 'en/'], ['', 'ar-EG', 'ar/'], ['#contact', 'ar', 'ar/'], ['#about', 'en', 'en/about/'], ['#visual-identity', 'ar-EG', 'ar/'], ['#logo-plan', 'en-US', 'en/']]) {
      const page = await open(path, { job, locale })
      assert.ok(page.url().slice(base.length).startsWith(to) || (!path && to === 'en/' && page.url() === base), `${path || '/'} ${locale} opens ${page.url()}`)
      await page.context().close()
    }
    const page = await open(null, { job }); page.expected = () => true
    assert.equal((await page.goto(base + 'nothing/here/')).status(), 404)
    assert.ok(await page.locator('main a').first().isVisible())
  },
  async 'reduced motion and no script'(job) {
    for (const path of ['en/', `ar/work/${shown.at(-1).id}/`]) {
      const page = await open(path, { job, reducedMotion: 'reduce' })
      assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0)
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('main a[href]')].filter(a => a.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length) >= shown.length)
      const plain = await open(path, { job, javaScriptEnabled: false })
      for (const a of await plain.locator('main a').all()) if (await a.isVisible()) { assert.ok((await a.getAttribute('href')).length); break }
      assert.ok(await plain.locator('h1').isVisible())
    }
  },
  async 'only the keyboard'(job) {
    const page = await open(`ar/work/${shown[0].id}/`, { job })
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press('Tab'); await rest(50)
      const [name, ring, seen] = await page.evaluate(() => { const n = document.activeElement, r = n.getBoundingClientRect(), s = getComputedStyle(n); return [(n.getAttribute('aria-label') || n.textContent).trim().slice(0, 30), s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, r.bottom > 0 && r.top < innerHeight] })
      assert.ok(ring && seen, `${i}: ${name}`)
    }
  },
  async 'the admin'(job) {
    const page = await open('admin/', { job })
    assert.ok(await page.locator('.gate input[type=password]').first().isVisible())
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /noindex/)
    if (!local) return
    await page.locator('#pass').fill('try-' + randomBytes(6).toString('hex')); await page.locator('.gate button[type=submit]').click()
    await page.locator('#stage iframe').first().waitFor({ timeout: 15000 }); await rest(1200)
    assert.equal(await page.locator('#map .set').count(), site.sections.length)
    // Typing on the page changes the draft, not the site.
    await page.locator('#map .way', { hasText: 'التواصل' }).click(); await rest(500)
    const field = page.locator('#fields [data-path="contact.title"][data-lang=ar]'), words = await field.inputValue()
    await field.fill('للتجربة'); await rest(900)
    assert.match(await page.locator('#publish').innerText(), /1/)
    await page.locator('#undo').click(); await rest(500)
    assert.equal(await field.inputValue(), words)
  },
}
async function walk(job, lang, phone, size) {
  const list = pages(site).filter(p => p.path.startsWith(lang + '/')), bad = []
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await open(null, { job, phone, size })
    for (let p; p = list.shift();) {
      await page.goto(base + p.path, { waitUntil: 'load' }); await rest(150)
      const r = await page.evaluate(async () => {
        const wide = document.documentElement.scrollWidth - innerWidth, h = document.querySelector('h1').getBoundingClientRect()
        const broken = [...document.images].filter(i => i.complete && !i.naturalWidth && i.src).map(i => i.src.split('/').pop())
        // Past every screen once. A picture the fast pass skipped is brought to the middle, and there it has to load.
        const pass = ms => new Promise(done => setTimeout(done, ms)), late = []
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await pass(45) }
        for (const i of document.images) {
          const r = i.getBoundingClientRect()
          if (i.naturalWidth || r.right < 0 || r.left > innerWidth || i.closest('dialog') || !i.checkVisibility()) continue
          i.scrollIntoView({ block: 'center', behavior: 'instant' })
          for (let n = 0; n < 50 && !i.naturalWidth; n++) await pass(100)
          if (!i.naturalWidth) late.push(i.closest('[class]')?.className + ' ' + i.getAttribute('src').split('/').pop())
        }
        const small = matchMedia('(pointer: coarse)').matches ? [...document.querySelectorAll('header a, header button, .local a, .local button, .foot .button, .strip-go button')].filter(n => n.checkVisibility() && n.getBoundingClientRect().height < 43.5).map(n => n.textContent.trim().slice(0, 20)) : []
        return { wide, h1: h.width > 40 && h.height > 10, broken, late, small }
      })
      if (r.wide > 1) bad.push(`${p.path} is ${r.wide} px too wide`)
      if (!r.h1) bad.push(p.path + ' has no visible title')
      if (r.broken.length) bad.push(`${p.path} misses ${r.broken}`)
      if (r.late.length) bad.push(`${p.path} never loads ${r.late}`)
      if (r.small.length) bad.push(`${p.path} small to touch: ${r.small}`)
    }
    await page.context().close()
  }))
  assert.deepEqual(bad, [])
}

const names = Object.keys(jobs).filter(n => !only || only.some(o => n.includes(o))), started = Date.now(), queue = [...names], results = []
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let name; name = queue.shift();) {
    const from = Date.now()
    let fault = ''
    try { await jobs[name](name) } catch (e) { fault = e.message.split('\n').slice(0, 14).join('\n    ') }
    if (wrong.get(name)) fault += `\n    ${[...new Set(wrong.get(name))].slice(0, 6).join('\n    ')}`
    results.push([name, fault])
    console.log(`${fault ? '✖' : '✔'} ${name} (${((Date.now() - from) / 1000).toFixed(1)} s)${fault ? '\n    ' + fault : ''}`)
  }
}))
await browser.close()
const failed = results.filter(r => r[1]).length
console.log(`${results.length - failed} of ${results.length} passed in ${Math.round((Date.now() - started) / 1000)} s`)
process.exitCode = failed ? 1 : 0
