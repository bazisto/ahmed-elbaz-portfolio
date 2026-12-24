// Small parts every screen of the admin is made of.
export const $ = (q, from = document) => from.querySelector(q), $$ = (q, from = document) => [...from.querySelectorAll(q)]
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v)
    else if (k === 'class') n.className = v
    else if (['value', 'checked', 'disabled', 'selected', 'srcdoc', 'multiple', 'open'].includes(k)) n[k] = v
    else n.setAttribute(k, v === true ? '' : v)
  }
  n.append(...kids.flat(9).filter(x => x != null && x !== false && x !== ''))
  return n
}
const PATHS = {
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shut: '<path d="M3 3l18 18M10 5.300A9.700 9.700 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.700M6.500 6.600A17 17 0 0 0 2 12s4 7 10 7a9.700 9.700 0 0 0 4-.900"/>', copy: '<path d="M8 8h12v12H8zM16 8V4H4v12h4"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', plus: '<path d="M12 5v14M5 12h14"/>', grip: '<path d="M9 6h.010M15 6h.010M9 12h.010M15 12h.010M9 18h.010M15 18h.010" stroke-width="3"/>',
  undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>', redo: '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M9 5l7 7-7 7"/>',
  desk: '<path d="M3 5h18v11H3zM8 20h8"/>', tablet: '<path d="M6 3h12v18H6z"/>', phone: '<path d="M8 3h8v18H8z"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  edit: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', film: '<path d="M8 5l11 7-11 7z"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', fold: '<path d="M6 9l6 6 6-6"/>', swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
}
export function icon(name) {
  const t = document.createElement('template')
  t.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name]}</svg>`
  return t.content.firstChild
}
export const button = (label, onclick, props = {}) => el('button', { type: 'button', class: 'btn', onclick, ...props }, props.icon && icon(props.icon), label)
export const tool = (name, label, onclick, props = {}) => el('button', { type: 'button', class: 'tool', 'aria-label': label, title: label, onclick, ...props }, icon(name))
export const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' كيلو'
export const count = (n, one, two, few, many = one) => n === 1 ? one : n === 2 ? two : `${n} ${n < 11 ? few : many}`

export function toast(text, { act, label, long, bad } = {}) {
  $('.toast')?.remove()
  const t = el('div', { class: 'toast' + (bad ? ' bad' : ''), role: bad ? 'alert' : 'status' }, el('span', {}, text), act && button(label, () => { t.remove(); act() }), tool('close', 'إغلاق', () => t.remove()))
  ;($$('dialog[open]').at(-1) || document.body).append(t)
  if (!long) setTimeout(() => t.remove(), bad ? 9000 : 4200)
  return t
}

// A dialog that resolves when it closes.
export function sheet(title, content, { wide } = {}) {
  let end
  const done = new Promise(r => { end = r }), box = el('dialog', { class: 'sheet' + (wide ? ' wide' : ''), 'aria-label': title })
  const close = value => { box.returned = value; box.close() }
  box.append(el('div', { class: 'sheet-top' }, el('h2', {}, title), tool('close', 'إغلاق', () => close())), el('div', { class: 'sheet-in' }, content(close)))
  box.addEventListener('close', () => { const t = $('.toast', box); if (t) document.body.append(t); box.remove(); end(box.returned) })
  box.addEventListener('pointerdown', e => { if (e.target === box) close() })
  document.body.append(box)
  box.showModal()
  return done
}
export const ask = (title, text, yes, { no = 'رجوع', bad } = {}) => sheet(title, close => [el('p', { class: 'say' }, text), el('div', { class: 'acts' }, button(yes, () => close(true), { class: 'btn main' + (bad ? ' bad' : '') }), button(no, () => close(false)))])

// Drag by the handle, with a finger or a mouse; arrow keys do the same.
export function sortable(box, move) {
  const kids = () => [...box.children].filter(n => n.dataset.i !== undefined)
  box.addEventListener('pointerdown', e => {
    const grip = e.target.closest('.grip')
    if (!grip || e.button || grip.closest('.rows') !== box) return
    e.preventDefault()
    const row = grip.closest('[data-i]'), from = kids().indexOf(row)
    row.classList.add('drag')
    const over = m => {
      let near = null, best = Infinity
      for (const n of kids()) { const r = n.getBoundingClientRect(), d = Math.hypot(m.clientX - r.left - r.width / 2, m.clientY - r.top - r.height / 2); if (d < best) { best = d; near = n } }
      if (near && near !== row) { const list = kids(); near[list.indexOf(near) > list.indexOf(row) ? 'after' : 'before'](row) }
      const scroller = box.closest('.scroll')
      if (scroller) { const r = scroller.getBoundingClientRect(); if (m.clientY < r.top + 50) scroller.scrollBy(0, -14); if (m.clientY > r.bottom - 50) scroller.scrollBy(0, 14) }
    }
    const stop = () => {
      removeEventListener('pointermove', over)
      row.classList.remove('drag')
      const to = kids().indexOf(row)
      if (to !== from) move(from, to)
    }
    addEventListener('pointermove', over)
    addEventListener('pointerup', stop, { once: true })
    addEventListener('pointercancel', stop, { once: true })
  })
  box.addEventListener('keydown', e => {
    const grip = e.target.closest('.grip'), step = { ArrowUp: -1, ArrowRight: -1, ArrowDown: 1, ArrowLeft: 1 }[e.key]
    if (!grip || !step || grip.closest('.rows') !== box) return
    e.preventDefault()
    const from = kids().indexOf(grip.closest('[data-i]')), to = from + step
    if (to >= 0 && to < kids().length) { move(from, to); requestAnimationFrame(() => $$('.grip', $(`.rows[data-list="${box.dataset.list}"]`) || box)[to]?.focus()) }
  })
}
export const grip = label => el('button', { type: 'button', class: 'grip', 'aria-label': `${label}: اسحب للترتيب، أو استخدم الأسهم`, title: 'اسحب للترتيب' }, icon('grip'))
export function files(accept, multiple, then) {
  const input = el('input', { type: 'file', accept, multiple, onchange: () => { if (input.files.length) then([...input.files]) } })
  input.click()
}
