// How fast the site opens and how smoothly it moves, measured in Edge.
//   node web/tests/speed.mjs [--url http://127.0.0.1:8793/ahmed-elbaz-portfolio/] [--only load|frames] [--net slow|good] [--on phone|desktop]
// slow: 1.6 Mbit/s and 150 ms, the usual "slow 4G" test. good: 12 Mbit/s and 60 ms. Phones also get a 4x slower processor.
import { createRequire } from 'node:module'
const require = createRequire(new URL('../../docs/qa/package.json', import.meta.url))
const { chromium } = require('playwright')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const base = arg('url', 'http://127.0.0.1:8793/ahmed-elbaz-portfolio/'), only = arg('only'), net = arg('net', 'slow'), screens = { phone: [true], desktop: [false] }[arg('on')] || [true, false]
const NET = { slow: [1.6e6, 7.5e5, 150], good: [12e6, 6e6, 60] }[net]
const site = await (await fetch(base + 'content/site.json')).json()
const project = Object.keys(site.projects).filter(k => !site.projects[k].hidden).sort((a, b) => JSON.stringify(site.projects[b].blocks).length - JSON.stringify(site.projects[a].blocks).length)[0]
const pages = [['home', 'ar/'], ...site.sections.map(s => [s.id, `ar/work/${s.id}/`]), ['project', `ar/projects/${project}/`]]
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }

async function load(name, path, phone) {
  const context = await browser.newContext({ ...(phone ? PHONE : DESK), locale: 'ar-EG' }), page = await context.newPage(), cdp = await context.newCDPSession(page)
  let bytes = 0, files = 0
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: NET[0] / 8, uploadThroughput: NET[1] / 8, latency: NET[2] })
  if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; files++ })
  await page.addInitScript(() => {
    window.seen = { lcp: 0, cls: 0, tbt: 0 }
    new PerformanceObserver(l => { for (const e of l.getEntries()) { seen.lcp = e.startTime; seen.what = (e.element?.className || e.element?.tagName || '') + ' ' + (e.url || '').split('/').pop() } }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) seen.cls += e.value }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver(l => { for (const e of l.getEntries()) seen.tbt += Math.max(0, e.duration - 50) }).observe({ type: 'longtask', buffered: true })
  })
  await page.goto(base + path, { waitUntil: 'load', timeout: 45000 })
  await page.waitForTimeout(2500)
  const r = await page.evaluate(() => ({ ...seen, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, ready: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart }))
  await context.close()
  return { page: name, on: phone ? 'phone' : 'desktop', 'first paint s': +(r.fcp / 1000).toFixed(2), 'main picture s': +(r.lcp / 1000).toFixed(2), what: r.what?.trim().slice(0, 44), shift: +r.cls.toFixed(3), 'blocked ms': Math.round(r.tbt), KB: Math.round(bytes / 1024), files }
}
async function frames(name, path, phone) {
  const context = await browser.newContext({ ...(phone ? PHONE : DESK), locale: 'ar-EG' }), page = await context.newPage(), cdp = await context.newCDPSession(page)
  if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.goto(base + path, { waitUntil: 'load' })
  await page.waitForTimeout(1300)
  const run = scroll => page.evaluate(async scroll => {
    const list = [], H = document.documentElement.scrollHeight - innerHeight, from = scrollY
    let last = 0, start
    await new Promise(done => { const f = now => { start ??= now; if (last) list.push(now - last); last = now; const q = (now - start) / 1900; if (scroll) scrollTo({ top: from + Math.min(H, innerHeight * 4) * Math.min(1, q), behavior: 'instant' }); q < 1 ? requestAnimationFrame(f) : done() }; requestAnimationFrame(f) })
    list.sort((a, b) => a - b)
    return { fps: Math.round(1000 / (list.reduce((a, b) => a + b) / list.length)), slow: +list[Math.floor(list.length * .95)].toFixed(1) }
  }, scroll)
  const still = await run(false), moving = await run(true)
  await context.close()
  return { page: name, on: phone ? 'phone, 4x slower' : 'desktop', 'fps at rest': still.fps, '95% ms': still.slow, 'fps scrolling': moving.fps, '95% ms ': moving.slow }
}
if (only !== 'frames') { const out = []; for (const phone of screens) out.push(...await Promise.all(pages.map(([n, p]) => load(n, p, phone)))); console.table(out) }
if (only !== 'load') { const out = []; for (const phone of screens) for (const [n, p] of pages.slice(0, -1)) out.push(await frames(n, p, phone)); console.table(out) }
await browser.close()
