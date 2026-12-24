// The real page, beside the fields. Clicking a part opens its fields, clicking
// words types over them, and dropping a picture on a picture replaces it.
import { render } from '../render.js'
import { HOME, S, change, get, on, pairAt, putWord, tell } from './state.js'
import { $, $$, el } from './ui.js'

const SIZES = { desk: [1440, 900], tablet: [820, 1180], phone: [390, 844] }
let holder, frame, turn = 0, timer, typing = null, waiting = false, scale = 1, want = null
export const doc = () => frame?.contentDocument

export function pageOf(view = S.view, lang = S.lang) {
  const { kind, id } = view
  return { lang, kind, id, path: { home: `${lang}/`, about: `${lang}/about/`, section: `${lang}/work/${id}/`, project: `${lang}/projects/${id}/` }[kind] }
}
export const htmlOf = (page, edit) => render(S.site, page, { edit, file: name => S.urls.get(name) }).replace('<head>', `<head><base href="${HOME}${page.path}">`)

export function mountFrame(box) {
  holder = box
  new ResizeObserver(fit).observe(box)
  fit()
}
export function fit() {
  if (!holder) return
  const room = holder.getBoundingClientRect()
  if (!room.width) return
  // On a phone the page simply fills the room it has: it is the phone's own size already.
  const own = innerWidth < 900, [w, h] = own ? [room.width, room.height] : SIZES[S.size], whole = own || S.size !== 'desk' || S.view.kind === 'home'
  // The home scene is composed for a whole screen; other pages use all the height there is.
  scale = Math.min(1, room.width / w, whole ? room.height / h : 1)
  const tall = whole ? h : Math.max(h * .7, room.height / scale)
  Object.assign(holder.firstElementChild.style, { width: w + 'px', height: tall + 'px', transform: `scale(${scale})`, marginInlineStart: Math.max(0, (room.width - w * scale) / 2) + 'px' })
  bar()
}
// Changes arrive in bursts, so the page is drawn again when the hand rests.
export function later(ms = 260) { clearTimeout(timer); timer = setTimeout(draw, ms) }
export async function draw({ top } = {}) {
  clearTimeout(timer)
  if (typing) { waiting = true; return }
  waiting = false
  // The page on show may just have been deleted.
  if (S.view.kind === 'project' && !S.site.projects[S.view.id] || S.view.kind === 'section' && !S.site.sections.some(s => s.id === S.view.id)) S.view = { kind: 'home' }
  const mine = ++turn, page = pageOf(), y = top ?? (frame?.dataset.page === page.path ? frame.contentWindow.scrollY : 0)
  fit()
  const next = el('iframe', { class: 'page', title: 'معاينة الصفحة', tabindex: S.mode === 'edit' ? '-1' : null, srcdoc: htmlOf(page, S.mode === 'edit') })
  next.dataset.page = page.path
  next.style.opacity = 0
  holder.firstElementChild.append(next)
  await Promise.race([new Promise(r => next.addEventListener('load', r, { once: true })), new Promise(r => setTimeout(r, 3500))])
  if (mine !== turn) return next.remove()
  wire(next)
  next.contentWindow.scrollTo({ top: y, behavior: 'instant' })
  frame?.remove()
  frame = next
  next.style.opacity = 1
  if (want) { reveal(want); want = null }
  mark()
  tell('drawn')
}

function wire(f) {
  const d = f.contentDocument, w = f.contentWindow
  if (S.mode !== 'edit') {
    // Walking through the draft: links open the draft's own pages.
    d.addEventListener('click', e => {
      const a = e.target.closest('a[href]')
      if (!a || a.dataset.zoom !== undefined || e.defaultPrevented) return
      const url = new URL(a.href)
      if (a.getAttribute('href').startsWith('#')) { e.preventDefault(); if (a.closest('dialog')) a.closest('dialog').close(); d.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth' }); return }
      const m = url.href.startsWith(HOME) && /^(en|ar)\/(?:(about)\/|work\/([^/]+)\/|projects\/([^/]+)\/)?/.exec(url.href.slice(HOME.length))
      e.preventDefault()
      if (m) { S.lang = m[1]; S.view = m[2] ? { kind: 'about' } : m[3] ? { kind: 'section', id: m[3] } : m[4] ? { kind: 'project', id: m[4] } : { kind: 'home' }; tell('walk'); draw({ top: 0 }).then(() => { if (url.hash) doc().getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView() }) }
      else if (a.target === '_blank') open(a.href, '_blank', 'noopener')
    }, true)
    return
  }
  d.head.append(Object.assign(d.createElement('link'), { rel: 'stylesheet', href: HOME + 'app/admin/frame.css' }))
  const live = e => e.target.closest?.('[data-step],[data-pause],.compare input')
  $$('a', d).forEach(a => { a.draggable = false })
  d.addEventListener('pointerdown', e => { const t = !live(e) && e.target.closest?.('[data-t]'); if (t && e.button === 0) t.contentEditable = 'plaintext-only' }, true)
  d.addEventListener('click', e => {
    if (live(e)) return
    e.preventDefault()
    e.stopPropagation()
    const t = e.target.closest('[data-t]'), part = e.target.closest('[data-e]'), print = part?.dataset.print
    if (t) start(t)
    if (part) tell('pick', part.dataset.e + (print && !t ? '.' + print : ''), t?.dataset.t)
  }, true)
  d.addEventListener('dblclick', e => { const card = e.target.closest('[data-work]'); if (card && !e.target.closest('[data-t]')) tell('open', 'projects.' + card.dataset.work) }, true)
  d.addEventListener('pointerover', e => { $('.baz-over', d)?.classList.remove('baz-over'); e.target.closest?.('[data-e]')?.classList.add('baz-over') })
  d.addEventListener('pointerleave', () => $('.baz-over', d)?.classList.remove('baz-over'))
  d.addEventListener('focusin', e => { if (e.target.closest?.('[data-t]')?.isContentEditable) start(e.target.closest('[data-t]')) })
  d.addEventListener('input', e => {
    const t = e.target.closest?.('[data-t]')
    if (!t) return
    const path = t.dataset.t, words = t.textContent.replace(/\s+/g, ' ')
    change('type ' + path + S.lang, () => putWord(path, S.lang, words), 'typed')
    for (const twin of $$(`[data-t="${path}"]`, d)) if (twin !== t) twin.textContent = words
    tell('typed', path, S.lang, words)
  })
  d.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && /^[zys]$/i.test(e.key) && !typing) { e.preventDefault(); tell('key', e) }
    if (typing && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); typing.blur() }
  }, true)
  d.addEventListener('focusout', e => {
    if (e.target !== typing) return
    typing.removeAttribute('contenteditable')
    typing = null
    later(waiting ? 30 : 400)
  })
  let at
  const aim = e => { const part = e.target.closest?.('[data-e]'); if (part !== at) { at?.classList.remove('baz-drop'); at = part; at?.classList.add('baz-drop') } }
  d.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); aim(e) } })
  d.addEventListener('dragleave', e => { if (!e.relatedTarget) { at?.classList.remove('baz-drop'); at = null } })
  d.addEventListener('drop', e => { e.preventDefault(); const part = e.target.closest('[data-e]'); at?.classList.remove('baz-drop'); at = null; if (e.dataTransfer.files.length && part) tell('files', part.dataset.e, [...e.dataTransfer.files]) })
  w.addEventListener('scroll', bar, { passive: true })
  new w.ResizeObserver(bar).observe(d.body)
}
function start(t) {
  if (typing === t) return
  typing?.removeAttribute('contenteditable')
  typing = t
  if (!t.isContentEditable) t.contentEditable = 'plaintext-only'
  t.focus({ preventScroll: true })
}

// ---- the chosen part -----------------------------------------------------------------------------
export const partOf = path => doc() && $(`[data-e="${CSS.escape(path)}"]`, doc())
export function mark() {
  const d = doc()
  if (!d) return
  $$('.baz-on', d).forEach(n => n.classList.remove('baz-on'))
  partOf(S.path)?.classList.add('baz-on')
  bar()
}
export function reveal(path) {
  const n = partOf(path)
  if (!n) { want = path; return }
  const r = n.getBoundingClientRect(), view = frame.contentWindow.innerHeight
  if (r.top < 40 || r.top > view * .6) frame.contentWindow.scrollBy({ top: r.top - view * .22, behavior: 'instant' })
}
// The strip of tools that sits on the chosen part, at its real size.
export function bar() {
  const strip = $('#strip'), n = S.mode === 'edit' && partOf(S.path)
  if (!strip) return
  if (!n || !strip.childElementCount) { strip.hidden = true; return }
  const r = n.getBoundingClientRect(), box = holder.getBoundingClientRect(), stage = holder.firstElementChild.getBoundingClientRect()
  const top = stage.top - box.top + r.top * scale, bottom = stage.top - box.top + r.bottom * scale
  strip.hidden = bottom < 0 || top > box.height
  if (strip.hidden) return
  const wide = strip.offsetWidth, left = stage.left - box.left + (r.left + r.width / 2) * scale - wide / 2
  strip.style.transform = `translate(${Math.min(Math.max(6, left), Math.max(6, box.width - wide - 6))}px, ${Math.min(Math.max(6, top - strip.offsetHeight - 6), box.height - strip.offsetHeight - 6)}px)`
}
// Words typed in a field show on the page at once, before it is drawn again.
export function patch(path, lang) {
  if (lang !== S.lang || !doc()) return
  const words = pairAt(path)[lang] || ''
  for (const n of $$(`[data-t="${CSS.escape(path)}"]`, doc())) if (n !== typing) n.textContent = words
}
on('change', how => { if (how === 'typed') { waiting = true; return } later(how === 'words' ? 900 : 200) })
on('back', () => later(0))
