// What a page does after it is drawn. Every page works without this file; it
// adds the menu, the viewer, the presentation, films, and the movement between pages.
const root = document.documentElement, body = document.body, main = document.querySelector('main')
const $ = (q, from = document) => from.querySelector(q), $$ = (q, from = document) => [...from.querySelectorAll(q)]
const words = JSON.parse(body.dataset.words || '{}'), rtl = root.dir === 'rtl', dir = rtl ? -1 : 1
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, light = navigator.connection?.saveData
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const keep = {
  get(k, box = 'sessionStorage') { try { return window[box].getItem(k) } catch { return null } },
  set(k, v, box = 'sessionStorage') { try { window[box].setItem(k, v) } catch { /* private mode */ } },
}
const ICON = name => ({
  prev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', next: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  close: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
})[name]
const editing = root.hasAttribute('data-editing')
if (!editing) keep.set('portfolio-lang', root.lang, 'localStorage')

// ---- one pause for everything that moves by itself ----------------------------------------
let paused = keep.get('baz.pause') === '1'
const onPause = []
const pauseButtons = $$('[data-pause]')
function showPause() {
  root.classList.toggle('still-page', paused)
  for (const b of pauseButtons) { b.setAttribute('aria-pressed', paused); b.setAttribute('aria-label', paused ? b.dataset.on : b.dataset.off) }
}
pauseButtons.forEach(b => b.addEventListener('click', () => { paused = !paused; keep.set('baz.pause', paused ? '1' : '0'); showPause(); onPause.forEach(f => f()) }))
showPause()

// ---- dialogs keep the page behind them exactly where it was ----------------------------------
function lock(on) {
  const gap = innerWidth - root.clientWidth
  root.style.overflow = on ? 'hidden' : ''
  body.style.paddingInlineEnd = on && gap ? gap + 'px' : ''
}
const menu = $('#menu')
$$('[data-menu]').forEach(b => b.addEventListener('click', () => { lock(true); menu.showModal() }))
menu?.addEventListener('close', () => lock(false))
menu?.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) menu.close()
  const b = e.target.closest('[aria-controls]')
  if (!b) return
  const open = b.getAttribute('aria-expanded') !== 'true'
  $$('[aria-controls]', menu).forEach(x => { const on = x === b && open; x.setAttribute('aria-expanded', on); $('#' + x.getAttribute('aria-controls')).hidden = !on })
})

// One menu button at a time: the slim bar shows it once the header is gone.
const top = $('.top')
if (top && $('.local')) new IntersectionObserver(([e]) => root.classList.toggle('past', !e.isIntersecting)).observe(top)

// ---- moving between pages ----------------------------------------------------------------------
const warmed = new Set()
function warm(a) {
  const url = a.href.split('#')[0]
  if (light || editing || warmed.has(url) || url === location.href.split('#')[0] || a.origin !== location.origin) return
  warmed.add(url)
  fetch(url, { priority: 'low' }).catch(() => warmed.delete(url))
}
for (const type of ['pointerenter', 'focusin', 'touchstart']) document.addEventListener(type, e => { const a = e.target.closest?.('a[href]'); if (a && !a.target && !a.dataset.zoom) warm(a) }, { capture: true, passive: true })

let curtains
const scenes = () => import('./scenes.js')
document.addEventListener('click', async e => {
  const a = e.target.closest('a[href]')
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || editing) return
  const url = new URL(a.href)
  if (url.origin !== location.origin) return
  if (a.dataset.work) { keep.set('baz.work', a.dataset.work); window.bazCard = $('.face', a) || $('img', a) }
  if (a.classList.contains('lang')) return carry(a, e)
  const same = url.pathname === location.pathname
  if (same || !a.dataset.go || calm) return
  e.preventDefault()
  if (window.bazCurtain) return
  window.bazCurtain = true
  try {
    const { curtain } = await (curtains ??= scenes())
    const c = curtain(a.dataset.go, false, e.clientX ? [e.clientX, e.clientY] : undefined)
    window.bazCurtain = c.canvas
    await c.done
    keep.set('baz.enter', a.dataset.go)
  } catch { /* the page still opens */ }
  location.href = a.href
})
if ($('[data-go]') && !calm && !editing) (window.requestIdleCallback || setTimeout)(() => { curtains ??= scenes() })
// Coming Back can restore a page that was left behind a closed curtain.
addEventListener('pageshow', e => { if (e.persisted) { window.bazCurtain?.remove?.(); window.bazCurtain = null; window.bazCard = null; paused = keep.get('baz.pause') === '1'; showPause(); onPause.forEach(f => f()) } })

// The other language opens at the same place.
function carry(a, e) {
  e.preventDefault()
  const parts = $$('.branch,.block'), at = parts.findLastIndex(p => p.getBoundingClientRect().top < innerHeight * .4)
  const span = root.scrollHeight - innerHeight
  keep.set('baz.place', JSON.stringify(at < 0 ? { f: span > 0 ? scrollY / span : 0 } : { at, d: Math.round(parts[at].getBoundingClientRect().top) }))
  location.href = a.href
}
const place = !editing && keep.get('baz.place')
if (place) {
  try {
    sessionStorage.removeItem('baz.place')
    const p = JSON.parse(place), part = $$('.branch,.block')[p.at]
    scrollTo({ top: part ? part.getBoundingClientRect().top + scrollY - p.d : p.f * (root.scrollHeight - innerHeight), behavior: 'instant' })
  } catch { /* start at the top */ }
}

// ---- entrance and living background --------------------------------------------------------------------
const section = $('.section'), enter = root.dataset.enter
async function arrive() {
  if (enter) {
    try {
      const { curtain } = await (curtains ??= scenes()), c = curtain(enter, true)
      root.removeAttribute('data-enter')
      $('.cover')?.classList.add('enter')
      await c.done
    } catch { root.removeAttribute('data-enter') }
  } else if (section && !calm && scrollY < 80 && !document.prerendering) $('.cover').classList.add('enter')
}
arrive()
if (section) scenes().then(({ living }) => {
  const s = getComputedStyle(root)
  living($('.living'), section.dataset.scene, { accent: s.getPropertyValue('--a').trim(), deep: s.getPropertyValue('--d').trim(), paused: () => paused, onPause: f => onPause.push(f), still: calm || light, level: +(root.dataset.effects ?? 1) })
})
const stage = $('.stage')
if (stage && root.classList.contains('moves')) import('./home.js').then(({ mountStage }) => mountStage(stage, { rtl, paused: () => paused, onPause: f => onPause.push(f) }))

// ---- the branch you are in ---------------------------------------------------------------------------------
const chips = $$('.chips a')
if (chips.length) {
  const parts = chips.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))), bar = $('.chips')
  let on = null
  const mark = () => {
    const line = innerHeight * .38, i = parts.findLastIndex(p => p && p.getBoundingClientRect().top < line)
    if (i === on) return
    on = i
    chips.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
    const a = chips[Math.max(0, i)], r = a.getBoundingClientRect(), b = bar.getBoundingClientRect()
    if (bar.scrollWidth > bar.clientWidth) bar.scrollBy({ left: r.left + r.width / 2 - b.left - b.width / 2, behavior: calm ? 'instant' : 'smooth' })
  }
  addEventListener('scroll', mark, { passive: true })
  mark()
  chips.forEach((a, k) => a.addEventListener('click', e => {
    if (editing || !parts[k]) return
    e.preventDefault()
    history.replaceState(history.state, '', a.hash)
    parts[k].scrollIntoView({ behavior: calm ? 'instant' : 'smooth' })
    const h = $('h2', parts[k])
    h.tabIndex = -1
    h.focus({ preventScroll: true })
  }))
}

// ---- films: one at a time, nothing loads before it is asked for --------------------------------------------------
document.addEventListener('click', e => {
  const b = e.target.closest('.film .play')
  if (!b || editing) return
  const box = b.closest('.film')
  let player
  if (box.dataset.embed) {
    player = document.createElement('iframe')
    Object.assign(player, { src: box.dataset.embed, allow: 'autoplay; fullscreen; picture-in-picture', allowFullscreen: true, title: b.getAttribute('aria-label') })
  } else {
    player = document.createElement('video')
    Object.assign(player, { src: box.dataset.film, controls: true, playsInline: true, autoplay: true, preload: 'auto' })
    player.setAttribute('aria-label', b.getAttribute('aria-label'))
  }
  box.classList.add('on')
  box.append(player)
  player.focus?.({ preventScroll: true })
  player.play?.().catch(() => {})
})
document.addEventListener('play', e => { for (const v of $$('video')) if (v !== e.target && !v.muted) v.pause() }, true)
// Film cards move silently, one at a time: the one under the mouse, or the one nearest the
// middle once the page stands still. Several at once cost half the frames while scrolling.
const loops = $$('[data-loop]')
if (loops.length && !calm && !light) {
  let current, hovered, wait
  const inView = n => { const r = n.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0); return seen > r.height * .55 ? Math.abs((r.top + r.bottom - innerHeight) / 2) + Math.abs((r.left + r.right - innerWidth) / 2) * .2 : Infinity }
  function play(card) {
    if (current && current !== card) { const old = $('video', current); old.pause(); old.classList.remove('on') }
    current = card
    if (!card) return
    let v = $('video', card)
    if (!v) {
      v = Object.assign(document.createElement('video'), { src: card.dataset.loop, muted: true, loop: true, playsInline: true, preload: 'auto' })
      v.setAttribute('aria-hidden', 'true')
      v.tabIndex = -1
      v.addEventListener('playing', () => { if (current === card) v.classList.add('on') })
      card.insertBefore(v, $('.badge', card))
    }
    if (v.paused) v.play().catch(() => {}); else v.classList.add('on')
  }
  function pick() {
    if (paused || document.hidden) return play()
    if (hovered && inView(hovered) < Infinity) return play(hovered)
    const [near, card] = loops.map(n => [inView(n), n]).reduce((a, b) => b[0] < a[0] ? b : a)
    play(near < Infinity ? card : undefined)
  }
  const later = () => { clearTimeout(wait); wait = setTimeout(pick, 180) }
  addEventListener('scroll', () => { if (current && inView(current) === Infinity) play(); later() }, { passive: true })
  document.addEventListener('visibilitychange', pick)
  for (const n of loops) {
    const card = n.closest('a') || n
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = n; pick() } })
    card.addEventListener('pointerleave', () => { hovered = null; later() })
  }
  onPause.push(pick)
  later()
}

// ---- before and after: follows the scroll until a hand takes over ---------------------------------------------------
const pairs = $$('.compare-face')
if (pairs.length) {
  const held = new WeakSet()
  const set = (f, x) => { f.style.setProperty('--x', x + '%'); $('input', f).value = x }
  pairs.forEach(f => $('input', f).addEventListener('input', e => { held.add(f); f.style.setProperty('--x', e.target.value + '%') }))
  const follow = () => { for (const f of pairs) if (!held.has(f)) { const r = f.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) set(f, clamp(100 - (innerHeight * .8 - r.top) / (innerHeight * .62) * 50, 50, 100).toFixed(1)) } }
  if (!calm) { addEventListener('scroll', follow, { passive: true }); follow() }
}

// ---- small things ------------------------------------------------------------------------------------------------------------
$$('.strip').forEach(strip => {
  const track = $('.track', strip), [back, on] = $$('button', strip)
  const sync = () => { const x = Math.abs(track.scrollLeft), end = track.scrollWidth - track.clientWidth; back.disabled = x < 4; on.disabled = x > end - 4; strip.classList.toggle('still', end < 4) }
  $$('button', strip).forEach(b => b.addEventListener('click', () => track.scrollBy({ left: b.dataset.step * dir * Math.max(track.firstElementChild.offsetWidth + 16, track.clientWidth * .62), behavior: calm ? 'instant' : 'smooth' })))
  track.addEventListener('scroll', sync, { passive: true })
  new ResizeObserver(sync).observe(track)
})
function tell(text) {
  $('.told')?.remove()
  const p = Object.assign(document.createElement('p'), { className: 'told', textContent: text })
  p.setAttribute('role', 'status')
  ;($('dialog[open]') || body).append(p)
  setTimeout(() => p.remove(), 1600)
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hex]')
  if (b && !editing) navigator.clipboard?.writeText(b.dataset.hex).then(() => tell(`${words.copied} ${b.dataset.hex}`), () => {})
})

// ---- viewer and presentation -----------------------------------------------------------------------------------------------------
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null && k !== '')); return n }
const copyOf = (img, sizes = '100vw') => { const c = img.cloneNode(); c.sizes = sizes; c.loading = 'lazy'; c.decoding = 'async'; c.removeAttribute('fetchpriority'); c.style.viewTransitionName = c.style.background = ''; return c }
const spoken = fig => { const c = fig && $('figcaption', fig); return c ? [...c.children].map(n => n.textContent.trim()).filter(Boolean).join(': ') || c.textContent.trim() : '' }
const caption = fig => { const c = fig && $('figcaption', fig); return c ? [...c.childNodes].map(n => n.cloneNode(true)) : [] }
let deck, reel, count, slides = [], now = 0, opener

function buildDeck() {
  const go = (name, step, label) => { const b = make('button', { type: 'button', className: 'round', innerHTML: ICON(name) }); b.setAttribute('aria-label', label); b.dataset.turn = step; return b }
  count = make('output')
  const shut = make('button', { type: 'button', className: 'round', innerHTML: ICON('close') })
  shut.setAttribute('aria-label', words.close)
  shut.dataset.shut = ''
  reel = make('div', { className: 'reel', tabIndex: -1 })
  deck = make('dialog', { className: 'deck' }, make('div', { className: 'deck-bar' }, count, go(rtl ? 'next' : 'prev', -1, words.previous), go(rtl ? 'prev' : 'next', 1, words.forward), shut), reel)
  body.append(deck)
  deck.addEventListener('click', e => {
    if (e.target.closest('[data-shut]')) return shutDeck()
    const turn = e.target.closest('[data-turn]')
    if (turn) return turn.ariaDisabled === 'true' ? null : show(now + +turn.dataset.turn)
    const one = e.target.closest('.slide.one')
    if (one) zoom(one, e)
  })
  // On the document, so the keys work wherever the focus is.
  document.addEventListener('keydown', e => {
    if (!deck.open || e.target.matches?.('video,iframe')) return
    const step = { ArrowRight: dir, ArrowLeft: -dir, PageDown: 1, PageUp: -1, ' ': 1 }[e.key]
    if (step && !(e.key === ' ' && e.target.matches('button'))) { e.preventDefault(); show(now + step) }
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(e.key === 'Home' ? 0 : slides.length - 1) }
  })
  deck.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    $$('video,iframe', deck).forEach(v => v.remove())
    reel.replaceChildren()
    lock(false)
    if (history.state?.deck) history.back()
    opener?.focus({ preventScroll: true })
  })
  // Follow the slide under the thumb.
  let wait
  reel.addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { if (!deck.open) return; const k = clamp(Math.round(Math.abs(reel.scrollLeft) / reel.clientWidth), 0, slides.length - 1); if (k !== now) mark(k) }, 60) }, { passive: true })
  new ResizeObserver(() => { if (deck.open) reel.scrollTo({ left: now * reel.clientWidth * dir, behavior: 'instant' }) }).observe(reel)
}
addEventListener('popstate', () => { if (deck?.open) deck.close() })
const shutDeck = () => deck.close()
function mark(k) {
  slides[now]?.classList.remove('near')
  $$('video', slides[now] || deck).forEach(v => v.pause())
  now = k
  const text = slides[k].dataset.say || ''
  count.replaceChildren(make('bdi', { dir: 'ltr', textContent: `${k + 1} / ${slides.length}` }), make('span', { textContent: text }))
  // A button at the end of the row stays focusable, so the focus is never lost.
  $$('[data-turn]', deck).forEach(b => { b.ariaDisabled = String(k + +b.dataset.turn < 0 || k + +b.dataset.turn > slides.length - 1) })
  for (const s of slides.slice(Math.max(0, k - 1), k + 3)) $$('img[loading=lazy]', s).forEach(i => { i.loading = 'eager' })
}
function show(k, instant) {
  k = clamp(k, 0, slides.length - 1)
  mark(k)
  reel.scrollTo({ left: k * reel.clientWidth * dir, behavior: instant || calm ? 'instant' : 'smooth' })
}
function openDeck(list, k, from) {
  if (!deck) buildDeck()
  opener = from
  slides = list
  reel.replaceChildren(...list)
  lock(true)
  deck.showModal()
  reel.focus({ preventScroll: true })
  history.pushState({ deck: 1 }, '')
  show(k, true)
}
function zoom(slide, e) {
  const img = $('img', slide), box = img.getBoundingClientRect()
  if (slide.classList.toggle('near')) {
    const W = +img.getAttribute('width'), H = +img.getAttribute('height'), dense = Math.min(devicePixelRatio, 2)
    // Twice what is on screen, but never far past the pixels the picture has.
    const seen = Math.min(box.width, box.height * W / H), big = Math.min(Math.max(seen * 2, W / dense), Math.max(W * 1.3, seen * 1.6)), k = big / Math.max(1, seen), r = { left: box.left + (box.width - seen) / 2, top: box.top + (box.height - seen * H / W) / 2 }
    img.sizes = Math.round(big) + 'px'
    img.style.width = big + 'px'
    slide.scrollLeft = rtl ? -(big - slide.clientWidth) + (e.clientX - r.left) * k - slide.clientWidth / 2 : (e.clientX - r.left) * k - slide.clientWidth / 2
    slide.scrollTop = (e.clientY - r.top) * k - slide.clientHeight / 2
  } else { img.style.width = ''; img.sizes = '100vw' }
}
const oneSlide = link => { const img = $('img', link), fig = link.closest('figure'), s = make('div', { className: 'slide one' }, copyOf(img)); s.dataset.say = spoken(fig) || img.alt; return s }
document.addEventListener('click', e => {
  const a = e.target.closest('[data-zoom]')
  if (!a || editing || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
  e.preventDefault()
  const all = $$('[data-zoom]', main)
  openDeck(all.map(oneSlide), all.indexOf(a), a)
})

// A project as a presentation: the same words and pictures, one thought a slide.
function presentation() {
  const list = [], add = (cls, say, ...kids) => { const s = make('div', { className: 'slide ' + cls }, ...kids); s.dataset.say = say || ''; list.push(s); return s }
  const text = q => $(q)?.textContent.trim() || '', name = text('.intro h1'), upright = innerWidth < innerHeight, room = innerWidth / Math.max(1, innerHeight - 90)
  const words2 = (h, p, big) => make('div', {}, make('h2', { className: big ? '' : 'small', textContent: h }), p ? make('p', { textContent: p }) : '')
  const filmCopy = f => { const c = f.cloneNode(true); c.classList.remove('on'); $$('video,iframe', c).forEach(v => v.remove()); $$('img', c).forEach(i => { i.sizes = '100vw' }); return c }
  const hero = $('.hero')
  add('title over', name, make('div', {}, make('h2', { textContent: name }), make('p', { textContent: text('.intro .lead') })), $('.film', hero) ? filmCopy($('.film', hero)) : copyOf($('img', hero)))
  for (const b of $$('.block')) {
    const h = $('.block-head h2', b)?.textContent.trim() || '', p = $('.block-head p', b)?.textContent.trim() || '', notes = $('.notes', b)
    if (p || (notes && !$('.swatches', b))) add('words', h, make('h2', { className: p && p.length > 180 ? 'small' : '', textContent: h }), p ? make('p', { textContent: p }) : '', notes ? notes.cloneNode(true) : '')
    if ($('.swatches', b)) { add('paint', h, $('.swatches', b).cloneNode(true)); if (notes) add('words', h, make('h2', { className: 'small', textContent: h }), notes.cloneNode(true)) }
    if ($('.steps', b)) for (const li of $$('.steps li', b)) add('title over', $('h3', li).textContent, words2($('h3', li).textContent, $('p', li).textContent), copyOf($('img', li)))
    if ($('.compare', b)) { const [after, before] = $$('.compare-face img', b); add('set', h, ...[[before, words.sketch], [after, words.final]].map(([i, w]) => make('figure', {}, copyOf(i, '50vw'), make('figcaption', { textContent: w })))) }
    let set = [], sum = 0
    const flush = () => { if (set.length) add('set', set.length === 1 ? $('figcaption b', set[0])?.textContent.trim() || $('img', set[0]).alt : h, ...set.map(f => make('figure', {}, copyOf($('img', f), Math.round(100 / set.length) + 'vw'), $('figcaption', f) ? make('figcaption', {}, ...caption(f)) : ''))); set = []; sum = 0 }
    for (const f of $$('.gallery figure,.track figure,.marks figure', b)) {
      const r = +($('img', f).getAttribute('width')) / +($('img', f).getAttribute('height'))
      if (set.length && (upright || sum + r > room || set.length > 4)) flush()
      set.push(f); sum += r
    }
    flush()
    for (const f of $$('.films .film', b)) add('', h, filmCopy(f))
  }
  return list
}
$$('[data-present]').forEach(b => b.addEventListener('click', async () => {
  if (editing) return
  // A dialog itself cannot go full screen, so the page does, before the dialog opens.
  if (innerWidth > 799 && root.requestFullscreen) { try { await root.requestFullscreen() } catch { /* a normal window is fine */ } }
  openDeck(presentation(), 0, b)
}))
