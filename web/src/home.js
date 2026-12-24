// Home stage. The four covers are real links; scroll moves them from a row, to a
// fan, to one large cover beside its title. Everything is a pure function of the
// scroll position, so stopping stops the scene and scrolling back reverses it.
import { renderer, wheel, flight, ease, clamp } from './paper.js'

const T0 = 1.6, STEP = .6
const { sin, cos, PI: pi } = Math
const mix = (a, b, t) => a + (b - a) * t

export function mountStage(stage, { rtl, paused, onPause }) {
  const root = document.documentElement
  if (!root.classList.contains('moves')) return
  const run = stage.parentElement, sheets = [...stage.querySelectorAll('.sheet')], index = stage.querySelector('.index'), entries = [...index.children]
  const who = stage.querySelector('.who'), pause = stage.querySelector('[data-pause]'), n = sheets.length, last = n - 1, TOTAL = T0 + last * STEP + .4
  const dir = rtl ? -1 : 1
  let W, H, L, pocket, t = 0, clock = 0, before, frame = 0, press = 0, wind = 0, drift = 0, look = 0, aim = 0, current = -2, hits = [], still = false, alive = true

  // ---- where the four sheets lie ------------------------------------------------
  function wide() {
    const AR = 16 / 9, g = Math.max(W * .044, 24), top = 72, words = clamp(W * .24, 230, 390), sw = clamp(W * .086, 92, 160), sh = sw / AR
    const slot = g + words + 34, BW = Math.max(200, Math.min(W - slot - sw - g - 44, (H - top - 84) * AR)), BH = BW / AR
    const X = (x, w) => rtl ? W - x - w : x, R = r => r * dir, c = (n - 1) / 2
    const cw = Math.min(W * .148, H * .28, (W - 2 * g) / (n * 1.08)), start = (W - cw * (1 + (n - 1) * 1.08)) / 2, base = H * .85 - cw / AR / 2
    const fw = clamp(W * .21, 180, 360), spread = Math.min(W - 2 * g, fw * (.9 * n - .1)), gapY = Math.min(sh * 1.16, (H - top - 40) / n)
    const area = W - slot - sw - g - 44
    return {
      AR, BW, BH,
      A: i => ({ x: X(start + i * cw * 1.08, cw), y: base + Math.abs(i - c) * 3, s: cw / BW, r: R((i - c) * 1.5) }),
      B: i => ({ x: X(W / 2 - spread / 2 + i * (spread - fw) / Math.max(1, n - 1), fw), y: H * .5 - fw / AR / 2 + (i - c) ** 2 * 13, s: fw / BW, r: R((i - c) * 6) }),
      C: i => ({ x: X(W - g - sw - (i % 2) * 8, sw), y: top + (H - top) / 2 - (gapY * (n - 1) + sh) / 2 + i * gapY, s: sw / BW, r: R(i % 2 ? 2 : -2) }),
      S: { x: X(slot + (area - BW) / 2, BW), y: top + (H - top) / 2 - BH / 2, s: 1, r: 0 },
    }
  }
  function tall() {
    const AR = 4 / 5, BH = Math.min(H * .545, W * .84 / AR), BW = BH * AR, c = (n - 1) / 2
    const cell = Math.min((W - 24) / n, H * .118), row = cell * .84, fan = Math.min(W * .4, H * .26 * AR), y0 = Math.max(56, H * .078)
    const at = (cx, cy, w, r) => ({ x: (rtl ? W - cx : cx) - w / 2, y: cy - w / AR / 2, s: w / BW, r: r * dir })
    stage.style.setProperty('--words', Math.round(y0 + BH + H * .016) + 'px')
    return {
      AR, BW, BH,
      A: i => at(W / 2 + (i - c) * cell, H - row / AR / 2 - H * .036, row, (i - c) * 1.4),
      B: i => at(W / 2 + (i - c) * Math.min(W * .19, fan * .62), H * .5 + ((i - c) ** 2 - 1) * .018 * H, fan, (i - c) * 7),
      C: i => at(W / 2 + (i - c) * cell, H - row / AR / 2 - H * .02, row, i % 2 ? -1.5 : 1.5),
      S: { x: (W - BW) / 2, y: y0, s: 1, r: 0 },
    }
  }
  function blend(a, b, x, y, z) {
    const s = mix(a.s, b.s, z), w = L.BW, h = L.BH
    return { x: mix(a.x + a.s * w / 2, b.x + b.s * w / 2, x) - s * w / 2, y: mix(a.y + a.s * h / 2, b.y + b.s * h / 2, y) - s * h / 2, s, r: mix(a.r, b.r, z) }
  }
  function pose(i) {
    const A = L.A(i), B = L.B(i), C = L.C(i), S = L.S
    if (t <= 1) {
      const q = ease(t), p = blend(A, B, q, q, q)
      p.y += sin(t * pi) * sin(t * 4 + i * .9) * Math.min(33, H * .03)
      return { ...p, z: i + 1 }
    }
    if (t < T0) {
      const q = (t - 1) / (T0 - 1)
      return i === 0 ? { ...blend(B, S, ease((q - .2) / .8), ease(q), ease((q - .34) / .66)), z: 9 } : { ...blend(B, C, ease((q - .1) / .9), ease(q / .68), ease(q / .6)), z: i + 1 }
    }
    const away = i - clamp((t - T0) / STEP, 0, last), far = Math.abs(away)
    if (far >= 1) return { ...C, z: 12 }
    const q = ease(far), swing = sin(pi * q), p = blend(S, C, pocket ? ease((q - .3) / .7) : q, pocket ? ease((q - .3) / .7) : q, 1 - (1 - q) ** 1.6)
    if (pocket) { p.x += Math.sign(away) * dir * swing * swing * W * .2; p.r += Math.sign(away) * dir * swing * 7 }
    else p.y += Math.sign(away) * swing * swing * L.BH * .3
    return { ...p, z: 6 + Math.round(4 * q) }
  }

  // ---- pictures ------------------------------------------------------------------------
  const canvas = document.createElement('canvas')
  canvas.className = 'paper'
  canvas.setAttribute('aria-hidden', 'true')
  who.after(canvas)
  const fields = sheets.map(s => { const f = document.createElement('div'); f.className = 'field'; f.style.background = getComputedStyle(s).getPropertyValue('--d'); f.setAttribute('aria-hidden', 'true'); stage.prepend(f); return f })
  fields.forEach((f, i) => { f.style.zIndex = 1; stage.insertBefore(f, i ? fields[i - 1].nextSibling : stage.firstChild) })
  const header = document.querySelector('.top')
  let gpu = renderer(canvas), prints = [], loading = false
  const faces = sheets.map(s => s.querySelector('img'))
  // Prints arrive after the covers, a few at a time.
  function gather() {
    if (loading) return
    loading = true
    const list = JSON.parse(stage.dataset.prints), keep = innerWidth < 700 ? list.filter((_, i) => i % 7 !== 5 && i % 7 !== 2) : list
    let next = 0
    const slots = Array(keep.length)
    const pull = () => {
      const k = next++
      if (k >= keep.length || !alive) return
      const img = new Image()
      img.decoding = 'async'
      img.onload = img.onerror = () => { if (img.naturalWidth) { slots[k] = { ...keep[k], img }; prints = slots.filter(Boolean); wake() } pull() }
      img.src = keep[k].s
    }
    for (let i = 0; i < 4; i++) pull()
  }
  const ready = () => gpu && faces.every(f => f && gpu.texture(f))
  function prepare() {
    // One upload a frame keeps the opening smooth.
    const face = faces.find(f => f?.complete && f.naturalWidth && !gpu.texture(f))
    if (face) { gpu.upload(face, pocket ? 900 : 1360); return true }
    const print = prints.find(p => !gpu.texture(p.img))
    if (print) { gpu.upload(print.img, 420); return true }
    return faces.some(f => f && !f.complete)
  }

  // ---- drawing -------------------------------------------------------------------------
  const target = () => clamp((scrollY - run.offsetTop) / Math.max(1, run.offsetHeight - H), 0, 1) * TOTAL
  function show(k) {
    if (k === current) return
    current = k
    entries.forEach((li, i) => { li.toggleAttribute('data-on', i === k); li.firstElementChild.setAttribute('aria-current', i === k ? 'true' : 'false') })
  }
  function paint(now) {
    frame = 0
    if (!alive || document.hidden) return
    const dt = clamp((now - (before || now)) / 1000, .001, .05), goal = target(), old = t
    before = now
    t = Math.abs(goal - t) < .0006 || still ? goal : mix(t, goal, 1 - Math.exp(-dt * 15))
    still = false
    press = clamp(press + (t - old) * 5.5, -1, 1) * Math.exp(-dt * 8.4)
    wind += (press - wind) * (1 - Math.exp(-dt * 13))
    drift += (wind - drift) * (1 - Math.exp(-dt * 7))
    look += (aim - look) * (1 - Math.exp(-dt * 9))
    const turning = t < .46 && !paused()
    if (turning) clock += dt * (1 - ease(t / .46))

    const poses = sheets.map((_, i) => pose(i)), breath = 1 - ease(t / .42)
    sheets.forEach((s, i) => { const p = poses[i]; s.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px) rotate(${p.r.toFixed(3)}deg) scale(${p.s.toFixed(5)})`; s.style.zIndex = p.z })
    const fade = ease(t / .5)
    who.style.opacity = 1 - fade
    who.style.translate = `0 ${-28 * fade}px`
    who.style.visibility = fade > .99 ? 'hidden' : ''
    stage.style.setProperty('--open', 1 - ease(t / .4))
    // One full colour per section, pushed up by the scroll like the next sheet of a stack.
    const step = (t - T0) / STEP
    fields.forEach((f, k) => { const p = k ? ease(step - k + 1) : ease((t - 1.02) / .56); f.style.transform = `translateY(${((1 - p) * 100).toFixed(3)}%)`; f.style.visibility = p > 0 && step - k < 1 ? 'visible' : 'hidden' })
    const ground = ease((t - 1.02) / .56)
    stage.style.setProperty('--calm', 1 - ground)
    header.style.translate = `0 ${Math.min(0, run.offsetTop + run.offsetHeight - H - scrollY)}px`
    const off = step > 0 && step < last ? Math.abs(step - Math.round(step)) : 0
    const words = ease((t - (pocket ? 1.42 : 1.24)) / .3) * (pocket ? 1 - ease((off - .1) / .26) : 1)
    index.style.opacity = words
    index.style.visibility = words < .02 ? 'hidden' : 'visible'
    pause.hidden = t > .3
    show(t < T0 - STEP / 2 ? 0 : clamp(Math.round((t - T0) / STEP), 0, last))
    stage.classList.add('placed')

    let more = false
    if (gpu) {
      more = prepare()
      if (ready()) {
        gpu.clear(W, H)
        hits = []
        const list = prints.filter(p => gpu.texture(p.img))
        for (const s of [...wheel(t, W, H, pocket, list, clock, look), ...flight(t, W, H, pocket, list, rtl)]) {
          s.tex = gpu.texture(s.p.img)
          s.gust += wind * .5
          gpu.draw(s)
          hits.push(s)
        }
        const strength = clamp(Math.abs(wind) * 1.68, 0, 1), fan = sin(pi * clamp(t / 1.56, 0, 1))
        poses.map((p, i) => ({ p, i })).sort((a, b) => a.p.z - b.p.z).forEach(({ p, i }) => {
          const w = L.BW * p.s, h = L.BH * p.s, r = p.r * pi / 180, wave = 4.5 * t + i * .86 + drift * 1.8 + look + breath * clock * 1.5
          gpu.draw({
            tex: gpu.texture(faces[i]), x: p.x + cos(r) * w / 2 - sin(r) * h / 2, y: p.y + sin(r) * w / 2 + cos(r) * h / 2, w, h, roll: r, yaw: fan * sin(wave) * .24 + look * .094, pitch: -.18 * fan + .061 * wind,
            curve: (.055 * fan + .012 * (1 - p.s)) * sin(wave) + .05 * wind, gust: (wind * 1.02 + drift * .33) * (.82 + .15 * cos(i)) + .19 * fan + .14 * look + .13 * breath,
            phase: wave, twist: .16 * drift + .12 * fan * cos(wave), sheen: .54 + sin(wave * .83), energy: .18 * fan + .84 * strength + .22 * Math.abs(look), edge: .36 * (1 - ground) + .02,
          })
        })
        stage.classList.add('printed')
      }
    }
    const moving = Math.abs(goal - t) > .0006 || Math.abs(wind) + Math.abs(drift) + Math.abs(press) + Math.abs(look - aim) > .006
    if (moving || turning || more) wake(); else before = 0
  }
  function wake() { if (alive && !frame) frame = requestAnimationFrame(paint) }
  function layout() {
    pocket = innerWidth <= innerHeight
    W = stage.clientWidth
    H = stage.clientHeight
    run.style.setProperty('--run', pocket ? 1 + (TOTAL - .2) * .98 : 1 + (TOTAL - .2) * .86)
    L = pocket ? tall() : wide()
    sheets.forEach(s => { s.style.width = L.BW + 'px'; s.style.height = L.BH + 'px' })
    still = true
    wake()
  }

  // ---- hands --------------------------------------------------------------------------------
  const spot = k => run.offsetTop + (T0 + k * STEP) / TOTAL * (run.offsetHeight - H)
  const goTo = k => scrollTo({ top: spot(k), behavior: 'smooth' })
  const stop = new AbortController(), on = { signal: stop.signal }
  entries.forEach((li, k) => {
    li.firstElementChild.addEventListener('click', () => current === k && t > T0 - .1 ? li.querySelector('a').click() : goTo(k), on)
    li.addEventListener('focusin', e => { if (e.target.matches(':focus-visible') && current !== k) goTo(k) }, on)
  })
  sheets.forEach((s, k) => {
    // A small docked cover first comes forward; the large one opens its section.
    s.addEventListener('click', e => { if (t > T0 - .2 && current !== k) { e.preventDefault(); e.stopImmediatePropagation(); goTo(k) } }, on)
    s.addEventListener('focus', () => { if (s.matches(':focus-visible') && t > .2 && current !== k) goTo(k) }, on)
  })
  const under = e => {
    if (!gpu || !hits.length || e.target.closest('a,button')) return
    const r = stage.getBoundingClientRect(), found = gpu.hit(hits, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
    stage.dataset.print = found?.p.k ?? ''
    still = true
    paint(performance.now())
    return found
  }
  // A real link does the opening, so the page treats it like any other project.
  stage.addEventListener('click', e => {
    const print = under(e)
    if (!print) return
    const a = document.createElement('a')
    a.href = print.p.h
    a.hidden = true
    document.body.append(a)
    a.click()
    a.remove()
  }, on)
  let asked = 0
  stage.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    aim = t < .2 ? (e.clientX / innerWidth - .5) * 2 : 0
    if (e.timeStamp - asked > 90) { asked = e.timeStamp; stage.classList.toggle('over', !!under(e)) }
    wake()
  }, on)
  stage.addEventListener('pointerleave', () => { aim = 0; wake() }, on)
  addEventListener('scroll', wake, { passive: true, signal: stop.signal })
  document.addEventListener('visibilitychange', () => { before = 0; wake() }, on)
  onPause(wake)
  const size = new ResizeObserver(layout)
  size.observe(stage)
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gpu = null; hits = []; stage.classList.remove('printed') }, on)
  canvas.addEventListener('webglcontextrestored', () => { gpu = renderer(canvas); wake() }, on)
  faces.forEach(f => f?.addEventListener('load', wake, on))
  layout()
  if (gpu) setTimeout(gather, 120)
  return () => { alive = false; stop.abort(); size.disconnect(); cancelAnimationFrame(frame); gpu?.dispose(); canvas.remove(); fields.forEach(f => f.remove()) }
}
