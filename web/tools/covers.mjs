// Draws the covers and share pictures that content/site.json still needs:
//   node web/tools/covers.mjs
// Needs Playwright from docs/qa and the installed Edge. Run it after the import.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from '../build.mjs'

const web = join(dirname(fileURLToPath(import.meta.url)), '..'), port = 8794, address = `http://127.0.0.1:${port}/ahmed-elbaz-portfolio/`
const { chromium } = createRequire(join(web, '../docs/qa/package.json'))('playwright')
const file = join(web, 'content/site.json'), s = JSON.parse(readFileSync(file, 'utf8')), media = join(web, 'media')
for (const x of s.sections) for (const key of ['cover', 'tall']) for (const lang in x[key] || {}) if (x[key][lang].startsWith('drawn-')) { delete s.images[x[key][lang]]; delete x[key][lang] }
s.share = {}
writeFileSync(file, JSON.stringify(s, null, 1))
build()
const server = spawn(process.execPath, [join(web, 'serve.mjs'), '--port', port, '--dir', join('web', 'dist')], { cwd: join(web, '..'), stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'msedge' })
try {
  await new Promise(done => setTimeout(done, 400))
  const page = await browser.newPage()
  await page.goto(address + 'en/about/')
  const save = (name, base64) => { const data = Buffer.from(base64, 'base64'); writeFileSync(join(media, name), data); return data }
  const hash = files => createHash('sha1').update(files.map(f => f[1]).join('')).digest('hex').slice(0, 7)
  await page.evaluate(async () => {
    window.cover = await import(new URL('../../app/cover.js', location.href))
    window.site = await (await fetch(new URL('../../content/site.json', location.href))).json()
    window.loadPicture = async id => { const img = new Image(); img.src = new URL(`../../media/${id}-${window.site.images[id].sizes.at(-1)}.webp`, location.href); await img.decode(); return img }
    window.text = async blob => { const bytes = new Uint8Array(await blob.arrayBuffer()); let t = ''; for (let i = 0; i < bytes.length; i += 32768) t += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(t) }
    await window.cover.ready()
  })
  for (const [k, x] of s.sections.entries()) {
    const shapes = [['wide', 'en'], ['wide', 'ar'], ['tall', 'en'], ['tall', 'ar'], ['share', 'en']].filter(([shape, lang]) => shape !== 'wide' || !x.cover?.[lang])
    const made = await page.evaluate(async ([k, shapes]) => Promise.all((await window.cover.coversOf(window.site, window.site.sections[k], window.loadPicture, shapes)).map(async c => ({ ...c, files: await Promise.all(c.files.map(async ([w, blob]) => [w, await window.text(blob)])) }))), [k, shapes])
    for (const c of made) {
      if (c.shape === 'share') { const name = `share-${x.id}-${hash(c.files)}.jpg`; save(name, c.files[0][1]); s.share[x.id] = name; continue }
      const id = `drawn-${x.id}-${c.shape}-${c.lang}-${hash(c.files)}`, key = c.shape === 'wide' ? 'cover' : 'tall'
      for (const [w, data] of c.files) save(`${id}-${w}.webp`, data)
      s.images[id] = { w: c.w, h: c.h, alt: x.title, sizes: c.files.map(f => f[0]), tone: '#000' }
      ;(x[key] ??= {})[c.lang] = id
    }
  }
  const home = await page.evaluate(async () => { const s = window.site; return window.text(await window.cover.blobOf(window.cover.drawHome({ name: s.site.name.en, role: s.site.role.en, things: await Promise.all(s.sections.map(x => window.loadPicture(x.object))) }), 'image/jpeg', .84)) })
  s.share.home = `share-home-${hash([[0, home]])}.jpg`
  save(s.share.home, home)
  const ids = Object.keys(s.projects)
  for (let i = 0; i < ids.length; i += 8) await Promise.all(ids.slice(i, i + 8).map(async id => {
    const data = await page.evaluate(async c => window.text(await window.cover.blobOf(window.cover.drawWork(await window.loadPicture(c)), 'image/jpeg', .8)), s.projects[id].cover)
    s.share['p-' + id] = `share-p-${id}-${hash([[0, data]])}.jpg`
    save(s.share['p-' + id], data)
  }))
  writeFileSync(file, JSON.stringify(s, null, 1))
  const keep = new Set([...Object.values(s.share), ...Object.entries(s.images).flatMap(([id, i]) => i.sizes.map(w => `${id}-${w}.webp`))])
  for (const name of readdirSync(media)) if (/^(share|drawn)-/.test(name) && !keep.has(name)) unlinkSync(join(media, name))
  console.log(`${Object.keys(s.share).length} share pictures, covers for ${s.sections.length} sections`)
} finally { await browser.close(); server.kill() }
