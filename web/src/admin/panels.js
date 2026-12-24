// The fields of every part of the site. A path such as sections.1.branches.0
// finds its panel, and the panel reads and writes that place in the content.
import { WORDS } from '../render.js'
import { coversOf } from '../cover.js'
import { LIMIT, frame as frameOf, openFilm, slug } from './media.js'
import { S, addFilm, addPictures, blank, change, copy, drop, fileUrl, filmHome, get, heroOf, insert, makeDrawn, move, nameOf, pairAt, project, put, putWord, say, spotsOf, tell, thumb, usage } from './state.js'
import { $, $$, ask, button, count, el, files, grip, icon, kb, sheet, sortable, toast, tool } from './ui.js'
import { patch } from './frame.js'

const LOOKS = { rows: 'صفوف', carousel: 'كاروسيل', stories: 'ستوري', marks: 'شعارات' }
export const BLOCKS = {
  text: ['فقرة', () => ({ t: 'text', title: blank('الفكرة', 'The idea'), text: blank() })], gallery: ['صور', () => ({ t: 'gallery', title: blank('التصميمات', 'The designs'), look: 'rows', images: [] })],
  carousel: ['كاروسيل', () => ({ t: 'gallery', title: blank('الكاروسيل', 'The carousel'), look: 'carousel', images: [] })], stories: ['ستوري', () => ({ t: 'gallery', title: blank('الستوري', 'The stories'), look: 'stories', images: [] })],
  steps: ['خطوات', () => ({ t: 'steps', title: blank('من الاسكتش للنهائي', 'From sketch to final'), items: [] })], compare: ['قبل وبعد', () => ({ t: 'compare', title: blank('قبل وبعد', 'Before and after') })],
  notes: ['الإخراج الفني', () => ({ t: 'notes', title: blank('الإخراج الفني', 'Art direction'), items: [{ title: blank('أول نقطة', 'First point'), text: blank() }] })],
  kit: ['ديزاين كيت', () => ({ t: 'kit', title: blank('الديزاين كيت', 'Design kit'), colors: [{ name: blank('الأساسي', 'Main'), hex: '#111111' }] })], film: ['فيلم', () => ({ t: 'film', title: blank('الفيلم النهائي', 'Final film'), films: [] })],
}
export const kindOf = b => b.t === 'gallery' ? LOOKS[b.look || 'rows'] === 'صفوف' ? 'صور' : LOOKS[b.look] : BLOCKS[b.t][0]
const SCENES = { curves: 'خطوط البيزير', dots: 'نقط الطباعة', sparks: 'شرارة النار', chips: 'ورق بيتطاير' }

// ---- fields ------------------------------------------------------------------------------------
const grow = n => { n.style.height = 'auto'; n.style.height = n.scrollHeight + 2 + 'px' }
export function words(path, label, { long, hint, inherit } = {}) {
  const now = pairAt(path)
  return el('fieldset', { class: 'pair' }, el('legend', {}, label), ['ar', 'en'].map(lang => {
    const input = el(long ? 'textarea' : 'input', {
      dir: lang === 'ar' ? 'rtl' : 'ltr', lang, value: now[lang] || '', 'data-path': path, 'data-lang': lang, 'aria-label': `${label}، ${lang === 'ar' ? 'عربي' : 'إنجليزي'}`, placeholder: inherit?.[lang] || '', rows: long ? 2 : null, autocomplete: 'off',
      oninput: e => { if (long) grow(input); change('type ' + path + lang, () => { if (inherit && !input.value && !(get(path)?.[lang === 'ar' ? 'en' : 'ar'])) put(path, undefined); else putWord(path, lang, input.value) }, 'words'); patch(path, lang) },
    })
    if (long) requestAnimationFrame(() => grow(input))
    return el('label', { class: 'lang' }, el('span', { 'aria-hidden': 'true' }, lang === 'ar' ? 'ع' : 'EN'), input)
  }), hint && el('p', { class: 'hint' }, hint))
}
function line(path, label, { hint, type = 'text', dir = 'ltr', check, empty } = {}) {
  const bad = el('p', { class: 'hint bad', hidden: true }), input = el('input', { type, dir, value: get(path) ?? '', 'data-path': path, 'aria-label': label, autocomplete: 'off', spellcheck: 'false', oninput: () => {
    const wrong = check?.(input.value)
    bad.hidden = !wrong
    bad.textContent = wrong || ''
    change('type ' + path, () => put(path, input.value.trim() || (empty ? undefined : '')), 'words')
  } })
  return el('label', { class: 'field' }, el('span', {}, label), input, bad, hint && el('p', { class: 'hint' }, hint))
}
const isUrl = v => /^https?:\/\/[^\s]+\.[^\s]+$/.test(v) ? '' : 'اللينك لازم يبدأ بـ https://'
export const rules = { url: isUrl, email: v => /^\S+@\S+\.\S+$/.test(v) ? '' : 'الإيميل ده ناقص حاجة.', hex: v => /^#[0-9a-f]{6}$/i.test(v) ? '' : 'اللون بيتكتب كده: #AF77FF', phone: v => v.replace(/\D/g, '').length > 7 ? '' : 'الرقم قصير.', digits: v => /^\d{8,15}$/.test(v) ? '' : 'أرقام بس، بكود الدولة ومن غير +. مثال: 201000000000' }
function flag(path, label, { invert, hint } = {}) {
  const input = el('input', { type: 'checkbox', checked: !!get(path) !== !!invert, onchange: () => change('flag ' + path, () => put(path, input.checked !== !!invert ? true : undefined)) })
  return el('label', { class: 'flag' }, input, el('span', {}, label, hint && el('small', {}, hint)))
}
function choice(path, label, options, { empty, then } = {}) {
  const now = get(path) ?? '', input = el('select', { 'aria-label': label, onchange: () => { change('choose ' + path, () => { put(path, input.value === '' ? undefined : input.value); then?.(input.value) }); tell('panel') } }, empty !== undefined && el('option', { value: '' }, empty), Object.entries(options).map(([v, t]) => el('option', { value: v, selected: v === now }, t)))
  return el('label', { class: 'field' }, el('span', {}, label), input)
}
function hue(path, label) {
  const swatch = el('input', { type: 'color', value: get(path) || '#000000', 'aria-label': label, oninput: () => { code.value = swatch.value.toUpperCase(); change('hue ' + path, () => put(path, code.value)) } })
  const code = el('input', { dir: 'ltr', value: get(path) || '', 'aria-label': `${label}، الكود`, maxlength: 7, spellcheck: 'false', oninput: () => { if (!rules.hex(code.value)) { swatch.value = code.value; change('hue ' + path, () => put(path, code.value.toUpperCase())) } } })
  return el('div', { class: 'field hue' }, el('span', {}, label), el('div', {}, swatch, code))
}
const note = text => el('p', { class: 'hint' }, text)
const part = (title, ...kids) => el('section', { class: 'part' }, title && el('h3', {}, title), ...kids)

// ---- pictures ------------------------------------------------------------------------------------------
const altOf = title => ({ ar: say(title), en: title?.en || say(title) })
export async function choosePictures({ multiple, alt, covers } = {}) {
  const seen = usage()
  return sheet(multiple ? 'اختار صور' : 'اختار صورة', close => {
    const picked = new Set(), grid = el('div', { class: 'grid scroll' }), find = el('input', { type: 'search', placeholder: 'دوّر باسم المشروع', 'aria-label': 'دوّر في الصور', oninput: () => fill() })
    const take = async list => { const ids = await addPictures(list.filter(f => /^image\//.test(f.type) || /\.(svg|heic|avif)$/i.test(f.name)), altOf(alt)); if (ids.length) close(ids) }
    const go = button('تمام', () => close([...picked]), { class: 'btn main', hidden: true })
    function fill() {
      const q = find.value.trim().toLowerCase(), rows = Object.entries(S.site.images).filter(([id]) => covers || !id.startsWith('drawn-')).filter(([id, i]) => !q || id.includes(q) || say(i.alt).toLowerCase().includes(q) || (i.alt?.en || '').toLowerCase().includes(q) || seen.get(id)?.some(u => u.text.toLowerCase().includes(q))).reverse()
      grid.replaceChildren(...rows.map(([id, i]) => el('button', { type: 'button', class: 'cell' + (i.clear ? ' clear' : ''), 'aria-label': say(i.alt) || id, 'aria-pressed': multiple ? 'false' : null, onclick: e => {
        if (!multiple) return close([id])
        picked.has(id) ? picked.delete(id) : picked.add(id)
        e.currentTarget.setAttribute('aria-pressed', picked.has(id))
        go.hidden = !picked.size
        go.textContent = `ضيف ${count(picked.size, 'صورة واحدة', 'صورتين', 'صور', 'صورة')}`
      } }, el('img', { src: thumb(id), alt: '', loading: 'lazy' }))))
      if (!rows.length) grid.append(note('مفيش صورة بالاسم ده.'))
    }
    fill()
    const drops = el('button', { type: 'button', class: 'drop', onclick: () => files('image/*,.svg', multiple, take), ondragover: e => { e.preventDefault(); drops.classList.add('on') }, ondragleave: () => drops.classList.remove('on'), ondrop: e => { e.preventDefault(); take([...e.dataTransfer.files]) } }, icon('plus'), el('b', {}, multiple ? 'ارفع صور جديدة' : 'ارفع صورة جديدة'), el('small', {}, 'أو اسحبها هنا. بتتصغّر لوحدها من غير ما شكلها يتغيّر.'))
    return [drops, el('div', { class: 'find' }, find, go), grid]
  }, { wide: true })
}
function pictureField(path, label, { clearable, alt, hint, then, inherit } = {}) {
  const id = get(path), i = S.site.images[id], lent = !i && S.site.images[inherit], set = ids => { if (ids?.[0]) { change('picture ' + path, () => { put(path, ids[0]); then?.(ids[0]) }); tell('panel') } }
  const box = el('div', { class: 'picture', 'data-path': path, tabindex: '-1', ondragover: e => { e.preventDefault(); box.classList.add('on') }, ondragleave: () => box.classList.remove('on'), ondrop: async e => { e.preventDefault(); e.stopPropagation(); box.classList.remove('on'); set(await addPictures([...e.dataTransfer.files].slice(0, 1), altOf(alt))) } },
    i || lent ? el('img', { class: (i || lent).clear ? 'clear' : '', src: thumb(i ? id : inherit, 900), alt: say((i || lent).alt) }) : el('span', { class: 'none' }, 'مفيش صورة'),
    el('div', { class: 'acts' }, button(i ? 'غيّر الصورة' : lent ? 'حط صورة تانية' : 'حط صورة', async () => set(await choosePictures({ alt })), { icon: 'swap' }), i && button('وصفها', () => tell('open', 'images.' + id)), clearable && i && button(inherit ? 'رجّع غلاف المشروع' : 'شيلها', () => { change('picture ' + path, () => put(path, undefined)); tell('panel') })),
    i && el('small', { dir: 'ltr' }, `${i.w} × ${i.h}`))
  return el('div', { class: 'field' }, el('span', {}, label), box, hint && note(hint))
}

// ---- lists ------------------------------------------------------------------------------------------------
// rows: name and thumbnail, opens its own panel. tiles: pictures side by side.
function list(path, label, { row, add, tiles, hide, twin, empty = 'لسه فاضية.' }) {
  const items = get(path) || [], box = el(tiles ? 'ul' : 'ol', { class: 'rows' + (tiles ? ' tiles' : ''), 'data-list': path }, items.map((item, i) => {
    const { title, note: small, image, dot } = row(item, i), off = item?.hidden
    return el('li', { 'data-i': i, class: (off ? 'off ' : '') + (S.path === `${path}.${i}` ? 'now' : '') }, grip(title), el('button', { type: 'button', class: 'into', 'aria-label': tiles ? title : null, onclick: () => tell('open', `${path}.${i}`) }, dot && el('i', { class: 'dot', style: `background:${dot}` }), image !== undefined && (image ? el('img', { src: thumb(image), alt: '', loading: 'lazy' }) : el('span', { class: 'none' })), !tiles && el('span', { class: 'what' }, title, small && el('small', {}, small))),
      hide && tool(off ? 'shut' : 'eye', off ? `إظهار ${title}` : `إخفاء ${title}`, () => { change('hide ' + path, () => put(`${path}.${i}.hidden`, off ? undefined : true)); tell('panel') }),
      twin && tool('copy', `نسخة من ${title}`, () => { insert(path, i + 1, copy(item)); tell('panel') }),
      tool('bin', `شيل ${title}`, () => remove(path, i, title)))
  }))
  sortable(box, (a, b) => { move(path, a, b); tell('panel') })
  return part(label, items.length ? box : note(empty), add && el('div', { class: 'acts' }, add))
}
export function remove(path, i, title) {
  drop(path, i)
  if (S.path.startsWith(`${path}.`)) S.path = path.replace(/\.(items|images|colors|blocks|branches|wheel|jobs|facts|links|films)$/, '')
  tell('panel')
  toast(`اتشال: ${title}`, { label: 'رجّعه', act: () => tell('undo') })
}
// Short rows whose fields are edited in place.
function inline(path, label, fields, fresh, more = 'ضيف') {
  const box = el('ol', { class: 'rows open', 'data-list': path }, (get(path) || []).map((item, i) => el('li', { 'data-i': i }, grip(label), el('div', { class: 'into' }, fields(`${path}.${i}`, item)), tool('bin', 'شيل السطر ده', () => { drop(path, i); tell('panel') }))))
  sortable(box, (a, b) => { move(path, a, b); tell('panel') })
  return part(label, box, el('div', { class: 'acts' }, button(more, () => { insert(path, (get(path) || []).length, fresh()); tell('panel') }, { icon: 'plus' })))
}
const danger = (label, title, text, yes) => part(null, button(label, async () => { if (await ask(title, text, 'أيوه، امسح', { bad: true })) yes() }, { icon: 'bin', class: 'btn quiet' }))
const freeId = (wish, taken) => { let id = wish, n = 2; while (taken(id)) id = `${wish}-${n++}`; return id }

// ---- panels ----------------------------------------------------------------------------------------------------
const PANELS = []
const panel = (pattern, title, body) => PANELS.push([new RegExp(`^${pattern.replaceAll('.', '\\.').replaceAll('#', '(\\d+)').replaceAll('*', '([^.]+)')}$`), title, body])
// The longest beginning of a path that has a panel; what is left is the field.
export function panelFor(path) {
  path = path.replace(/^site\.(email|phone|whatsapp|links|place).*/, 'contact').replace(/^site\.(name|role|portrait).*/, 'about').replace(/^home\.wheel$/, 'home')
  for (let p = path; p; p = p.slice(0, p.lastIndexOf('.'))) {
    for (const [pattern, title, body] of PANELS) { const m = pattern.exec(p); if (m && (!/\.\d+$/.test(p) || get(p) !== undefined) && (!/^(projects|films|images)\../.test(p) || get(p.split('.').slice(0, 2).join('.')))) return { path: p, title: title(...m.slice(1)), body: () => body(p, ...m.slice(1)) } }
    if (!p.includes('.')) break
  }
  return panelFor('home')
}

panel('home', () => 'الرئيسية', () => {
  const seen = usage(), owner = id => seen.get(id)?.find(u => u.path.startsWith('projects.'))?.path.split('.')[1]
  return [
    list('home.wheel', 'الصور اللي بتلف في الخلفية', { tiles: true, row: w => ({ title: nameOf(w.p), image: w.i }), add: button('ضيف صور', async () => {
      for (const id of await choosePictures({ multiple: true }) || []) insert('home.wheel', S.site.home.wheel.length, { p: owner(id) || Object.keys(S.site.projects)[0], i: id })
      tell('panel')
    }, { icon: 'plus' }) }),
    note('اختار أقوى الشغل، وألوان ماشية مع بعض. من 10 لـ 16 صورة أحسن عدد. كل صورة بتفتح مشروعها.'),
    part('أغلفة الأقسام', el('div', { class: 'acts' }, S.site.sections.map((s, k) => button(say(s.title), () => tell('open', `sections.${k}.cover`))))),
    words('site.role', 'السطر تحت اسمك'),
  ]
})
panel('home.wheel.#', () => 'صورة في الخلفية', path => [pictureField(path + '.i', 'الصورة'), choice(path + '.p', 'بتفتح مشروع', Object.fromEntries(Object.keys(S.site.projects).map(id => [id, nameOf(id)])))])

panel('sections', () => 'الأقسام', () => [list('sections', 'ترتيب الأقسام', { hide: true, row: s => ({ title: say(s.title), note: count(s.branches.length, 'فرع واحد', 'فرعين', 'فروع', 'فرع'), dot: s.accent }), add: button('قسم جديد', () => {
  const id = freeId('section', x => S.site.sections.some(s => s.id === x)), k = S.site.sections.length
  insert('sections', k, { id, accent: '#FFC531', deep: '#8A5A00', scene: 'dots', title: blank('قسم جديد', 'New section'), sub: blank('', ''), line: blank('', ''), object: S.site.sections[0]?.object, branches: [] })
  tell('open', `sections.${k}`)
}, { icon: 'plus' }) }), note('التصميم معمول على أربع أقسام. لو زوّدتهم، بصّ على الرئيسية بعدها.')])

const SHAPES = [['cover', 'ar', 'عربي، عريض'], ['cover', 'en', 'إنجليزي، عريض'], ['tall', 'ar', 'عربي، موبايل'], ['tall', 'en', 'إنجليزي، موبايل']]
export async function loadPicture(id) { const img = new Image(); img.src = thumb(id, 9999); await img.decode(); return img }
export async function redraw(k, only) {
  const section = S.site.sections[k], out = []
  for (const c of await coversOf(S.site, section, loadPicture, only || [['wide', 'en'], ['wide', 'ar'], ['tall', 'en'], ['tall', 'ar']])) {
    const mark = Math.random().toString(16).slice(2, 9), id = `drawn-${section.id}-${c.shape}-${c.lang}-${mark}`, ext = c.files[0][1].type === 'image/webp' ? null : 'png'
    await makeDrawn(c.files.map(([w, blob]) => [`${id}-${w}.${ext || 'webp'}`, blob]))
    out.push([c.shape === 'wide' ? 'cover' : 'tall', c.lang, id, { w: c.w, h: c.h, alt: copy(section.title), sizes: c.files.map(f => f[0]), tone: '#000000', ...(ext ? { ext } : {}) }])
  }
  return out
}
panel('sections.#', k => say(S.site.sections[k].title), (path, k) => {
  const s = get(path)
  return [
    words(path + '.title', 'اسم القسم'), words(path + '.sub', 'السطر الملوّن'), words(path + '.line', 'الوصف', { long: true }),
    pictureField(path + '.object', 'المجسم اللي في دخلة القسم', { alt: s.title, hint: 'صورة مقصوصة بخلفية شفافة (PNG) بتبان أحسن.' }),
    el('div', { class: 'two' }, hue(path + '.accent', 'اللون الفاتح'), hue(path + '.deep', 'اللون الغامق')), choice(path + '.scene', 'الخلفية المتحركة والدخلة', SCENES),
    el('div', { 'data-path': path + '.cover', tabindex: '-1' }, part('الأغلفة على الرئيسية', el('ul', { class: 'covers' }, SHAPES.map(([key, lang, name]) => el('li', {}, get(`${path}.${key}.${lang}`) ? el('img', { src: thumb(get(`${path}.${key}.${lang}`)), alt: '' }) : el('span', { class: 'none' }), button(name, async () => { const ids = await choosePictures({ alt: s.title, covers: true }); if (ids?.[0]) { change('cover', () => put(`${path}.${key}.${lang}`, ids[0])); tell('panel') } }, { icon: 'swap', class: 'btn small' })))),
      el('div', { class: 'acts' }, button('ارسمهم من جديد', async e => {
        e.currentTarget.disabled = true
        const drawn = await redraw(+k)
        change('covers ' + k, () => { for (const [key, lang, id, record] of drawn) { S.site.images[id] = record; put(`${path}.${key}.${lang}`, id) } })
        tell('panel')
        toast('الأغلفة اترسمت من الاسم والمجسم واللون.')
      }, { icon: 'edit' })), note('العريض مقاسه 1920 × 1080، والموبايل 1080 × 1350.'))),
    list(path + '.branches', 'الفروع', { hide: true, row: b => ({ title: say(b.title), note: b.items.length ? count(b.items.length, 'شغل واحد', 'شغلين', 'أشغال', 'شغل') : 'لسه فاضي' }), add: button('فرع جديد', () => {
      const id = freeId('branch', x => s.branches.some(b => b.id === x))
      insert(path + '.branches', s.branches.length, { id, title: blank('فرع جديد', 'New branch'), line: blank(), object: s.object, items: [] })
      tell('open', `${path}.branches.${s.branches.length - 1}`)
    }, { icon: 'plus' }) }),
    part(null, flag(path + '.hidden', 'القسم ظاهر على الموقع', { invert: true })),
    danger('امسح القسم', 'تمسح القسم ده؟', 'هيتشال من الموقع بكل فروعه. المشاريع نفسها بتفضل موجودة في صفحة المشاريع هنا.', () => { drop('sections', +k); tell('open', 'sections') }),
  ]
})
const places = id => { const p = project(id); return Object.fromEntries([...p.blocks.filter(b => b.id).map(b => [b.id, say(b.title)]), ...p.blocks.flatMap(b => (b.images || []).filter(i => i.id).map(i => [i.id, say(i.title) || i.id]))]) }
panel('sections.#.branches.#', (k, i) => say(S.site.sections[k].branches[i].title), (path, k, i) => {
  const b = get(path), here = S.site.sections[k]
  return [
    words(path + '.title', 'اسم الفرع'), words(path + '.line', 'السطر تحته'),
    pictureField(path + '.object', 'صورة البانر', { alt: b.title, hint: 'صورة مقصوصة بخلفية شفافة (PNG).' }),
    list(path + '.items', 'الأعمال', { tiles: true, row: t => ({ title: say(t.title) || nameOf(t.p), image: t.image || project(t.p)?.cover }), empty: 'الفرع ده بيظهر كخدمة متاحة لحد ما تضيف أول شغل.', add: [button('ضيف مشروع', async () => {
      const id = await chooseProject()
      if (!id) return
      insert(path + '.items', b.items.length, { p: id })
      tell('panel')
    }, { icon: 'plus' }), button('مشروع جديد', () => newProject(path))] }),
    choice(path + '.look', 'شكل العرض', { marks: 'مربعات شعارات' }, { empty: 'كروت بالصورة والاسم' }),
    el('label', { class: 'field' }, el('span', {}, 'جوه قسم'), el('select', { 'aria-label': 'القسم', onchange: e => {
      const to = +e.target.value
      change('carry ' + path, s => { const [one] = s.sections[k].branches.splice(i, 1); one.id = freeId(one.id, x => s.sections[to].branches.some(o => o.id === x)); s.sections[to].branches.push(one) })
      tell('open', `sections.${to}.branches.${S.site.sections[to].branches.length - 1}`)
    } }, S.site.sections.map((s, n) => el('option', { value: n, selected: s === here }, say(s.title))))),
    part(null, flag(path + '.hidden', 'الفرع ظاهر على الموقع', { invert: true })),
    danger('امسح الفرع', 'تمسح الفرع ده؟', 'هيتشال من القسم. المشاريع اللي جواه بتفضل موجودة.', () => { drop(`sections.${k}.branches`, +i); tell('open', `sections.${k}`) }),
  ]
})
panel('sections.#.branches.#.items.#', (k, i, n) => { const t = S.site.sections[k].branches[i].items[n]; return say(t.title) || nameOf(t.p) }, path => {
  const t = get(path), p = project(t.p), spots = p ? places(t.p) : {}
  return [
    el('div', { class: 'acts' }, button('افتح المشروع نفسه', () => tell('open', 'projects.' + t.p), { class: 'btn main' })),
    choice(path + '.p', 'المشروع', Object.fromEntries(Object.keys(S.site.projects).map(id => [id, nameOf(id)])), { then: () => put(path + '.at', undefined) }),
    choice(path + '.at', 'بيفتح على', spots, { empty: 'أول المشروع' }),
    pictureField(path + '.image', t.image ? 'صورة الكارت' : 'صورة الكارت: غلاف المشروع', { clearable: true, alt: p?.title, inherit: p?.cover }),
    words(path + '.title', 'اسم الكارت', { inherit: p?.title }), words(path + '.line', 'السطر تحته', { inherit: t.at === undefined ? p?.line : null }),
    choice(path + '.film', 'فيلم بيتحرك على الكارت', Object.fromEntries(Object.entries(S.site.films).map(([key, f]) => [key, say(f.title) + (filmHome(key) ? `، ${nameOf(filmHome(key))}` : '')])), { empty: 'من غير فيلم' }),
    flag(path + '.lead', 'كبير، ولوحده في الصف'),
  ]
})

// ---- projects
async function chooseProject() {
  return sheet('اختار مشروع', close => { const box = el('div', { class: 'grid big scroll' }), fill = q => box.replaceChildren(...Object.entries(S.site.projects).filter(([id, p]) => !q || id.includes(q) || say(p.title).toLowerCase().includes(q) || (p.title.en || '').toLowerCase().includes(q)).map(([id, p]) => el('button', { type: 'button', class: 'cell', onclick: () => close(id) }, el('img', { src: thumb(heroOf(p)), alt: '', loading: 'lazy' }), el('span', {}, say(p.title))))); fill(''); return [el('input', { type: 'search', placeholder: 'دوّر باسم المشروع', 'aria-label': 'دوّر في المشاريع', oninput: e => fill(e.target.value.trim().toLowerCase()) }), box] }, { wide: true })
}
export async function newProject(at) {
  let pics = []
  const made = await sheet('مشروع جديد', close => {
    const ar = el('input', { placeholder: 'مثال: هوية مطعم', 'aria-label': 'الاسم بالعربي' }), en = el('input', { dir: 'ltr', placeholder: 'Restaurant identity', 'aria-label': 'الاسم بالإنجليزي' })
    const where = el('select', { 'aria-label': 'الفرع' }, S.site.sections.map((s, k) => el('optgroup', { label: say(s.title) }, s.branches.map((b, i) => el('option', { value: `sections.${k}.branches.${i}`, selected: at === `sections.${k}.branches.${i}` }, say(b.title))))))
    const shots = el('ul', { class: 'rows tiles' }), bad = el('p', { class: 'hint bad', role: 'alert' })
    const show = () => shots.replaceChildren(...pics.map((id, n) => el('li', {}, el('span', { class: 'into' }, el('img', { src: thumb(id), alt: '' })), tool('bin', 'شيل الصورة', () => { pics.splice(n, 1); show() }))))
    return [el('label', { class: 'field' }, el('span', {}, 'الاسم بالعربي'), ar), el('label', { class: 'field' }, el('span', {}, 'الاسم بالإنجليزي'), en), el('label', { class: 'field' }, el('span', {}, 'مكانه'), where),
      el('div', { class: 'field' }, el('span', {}, 'الصور، وأولها هو الغلاف'), shots, el('div', { class: 'acts' }, button('ضيف صور', async () => { pics.push(...await choosePictures({ multiple: true, alt: blank(ar.value, en.value) }) || []); show() }, { icon: 'plus' }))), bad,
      el('div', { class: 'acts' }, button('اعمل المشروع', () => { if (!ar.value.trim() && !en.value.trim()) { bad.textContent = 'اكتب اسم المشروع الأول.'; ar.focus(); return } if (!pics.length) { bad.textContent = 'ضيف صورة واحدة على الأقل، دي هتبقى الغلاف.'; return } close({ ar: ar.value.trim(), en: en.value.trim(), where: where.value }) }, { class: 'btn main' }))]
  })
  if (!made) return
  const title = blank(made.ar || made.en, made.en || made.ar), id = freeId(slug(made.en, 'project'), x => project(x)), [cover, ...rest] = pics
  change('new project ' + id, s => {
    s.projects[id] = { title, line: blank(), cover, facts: [], blocks: rest.length ? [{ t: 'gallery', title: blank('التصميمات', 'The designs'), look: 'rows', images: rest.map(i => ({ i })) }] : [] }
    if (made.where) get(made.where).items.push({ p: id })
  })
  tell('open', 'projects.' + id)
  toast('المشروع اتعمل. اكتب وصفه، وضيف باقي أجزائه.')
}
panel('projects', () => 'المشاريع', () => {
  const box = el('ol', { class: 'rows' }), fill = q => box.replaceChildren(...Object.entries(S.site.projects).filter(([id, p]) => !q || id.includes(q) || say(p.title).toLowerCase().includes(q) || (p.title.en || '').toLowerCase().includes(q)).map(([id, p]) => el('li', { class: p.hidden ? 'off' : '' }, el('button', { type: 'button', class: 'into', onclick: () => tell('open', 'projects.' + id) }, el('img', { src: thumb(heroOf(p)), alt: '', loading: 'lazy' }), el('span', { class: 'what' }, say(p.title), el('small', {}, spotsOf(id).find(s => s)?.text || 'مش جوه أي فرع'))), tool(p.hidden ? 'shut' : 'eye', p.hidden ? `إظهار ${say(p.title)}` : `إخفاء ${say(p.title)}`, () => { change('hide ' + id, () => put(`projects.${id}.hidden`, p.hidden ? undefined : true)); tell('panel') }))))
  fill('')
  return [el('div', { class: 'acts' }, button('مشروع جديد', () => newProject(), { icon: 'plus', class: 'btn main' })), el('input', { type: 'search', placeholder: 'دوّر باسم المشروع', 'aria-label': 'دوّر في المشاريع', oninput: e => fill(e.target.value.trim().toLowerCase()) }), box, note('ترتيب المشاريع على الموقع ماشي بترتيبها جوه الفروع.')]
})
export async function addBlock(slugName, at) {
  const kind = await sheet('تضيف إيه؟', close => el('div', { class: 'kinds' }, Object.entries(BLOCKS).map(([k, [name]]) => button(name, () => close(k)))))
  if (!kind) return
  const path = `projects.${slugName}.blocks`, block = BLOCKS[kind][1](), alt = project(slugName).title
  if (block.t === 'gallery') { const ids = await choosePictures({ multiple: true, alt }); if (!ids?.length) return; block.images = ids.map(i => ({ i })) }
  if (block.t === 'steps') { const ids = await choosePictures({ multiple: true, alt }); if (!ids?.length) return; block.items = ids.map((image, n) => ({ title: blank(`خطوة ${n + 1}`, `Step ${n + 1}`), text: blank(), image })) }
  if (block.t === 'film') { const key = await chooseFilm(alt); if (!key) return; block.films = [key] }
  insert(path, at, block)
  tell('open', `${path}.${at}`)
}
panel('projects.*', id => nameOf(id), (path, id) => {
  const p = get(path), spots = spotsOf(id)
  return [
    words(path + '.title', 'اسم المشروع'), words(path + '.line', 'السطر تحته', { long: true }), pictureField(path + '.cover', 'الغلاف', { alt: p.title }),
    choice(path + '.hero', 'فيلم مكان الغلاف في أول الصفحة', Object.fromEntries(Object.entries(S.site.films).map(([key, f]) => [key, say(f.title) + (filmHome(key) ? `، ${nameOf(filmHome(key))}` : '')])), { empty: 'من غير فيلم' }),
    inline(path + '.facts', 'بيانات المشروع', at => [words(at + '.label', 'الخانة'), words(at + '.value', 'المكتوب')], () => ({ label: blank('العميل', 'Client'), value: blank() }), 'ضيف خانة'), words(path + '.note', 'نوع المشروع (لو تصوري أو شخصي)'),
    list(path + '.blocks', 'أجزاء الصفحة', { hide: true, twin: true, row: b => ({ title: say(b.title) || kindOf(b), note: kindOf(b), image: b.images?.[0]?.i || b.images?.[0] || b.items?.find(i => i.image)?.image || b.after || S.site.films[b.films?.[0]]?.poster }), add: button('ضيف جزء', () => addBlock(id, p.blocks.length), { icon: 'plus' }) }),
    part('بيظهر في', spots.length ? el('ul', { class: 'links' }, spots.map(s => el('li', {}, button(s.text, () => tell('open', s.path), { class: 'btn small' })))) : note('مش جوه أي فرع، فمحدش هيوصله غير باللينك.'), el('div', { class: 'acts' }, el('select', { 'aria-label': 'ضيفه لفرع', onchange: e => { if (!e.target.value) return; insert(e.target.value + '.items', get(e.target.value).items.length, { p: id }); tell('panel') } }, el('option', { value: '' }, 'ضيفه لفرع…'), S.site.sections.map((s, k) => el('optgroup', { label: say(s.title) }, s.branches.map((b, i) => el('option', { value: `sections.${k}.branches.${i}` }, say(b.title)))))))),
    part(null, flag(path + '.hidden', 'المشروع ظاهر على الموقع', { invert: true, hint: 'المخفي بيتشال من الصفحات، بس بياناته وصوره بتفضل في ملفات الموقع العامة. الشغل السري متحطوش هنا.' })),
    el('div', { class: 'acts' }, button('اعمل نسخة منه', () => { const to = freeId(id, x => project(x)); change('twin ' + id, s => { s.projects[to] = { ...copy(p), title: blank(`${p.title.ar || ''} 2`.trim(), `${p.title.en || ''} 2`.trim()) } }); tell('open', 'projects.' + to) }, { icon: 'copy' })),
    danger('امسح المشروع', `تمسح «${say(p.title)}»؟`, 'هيتشال من كل الأقسام ومن خلفية الرئيسية. تقدر ترجّعه من «النسخ السابقة» بعد النشر، أو بزرار التراجع قبله.', () => {
      change('delete ' + id, s => { delete s.projects[id]; for (const x of s.sections) for (const b of x.branches) b.items = b.items.filter(t => t.p !== id); s.home.wheel = s.home.wheel.filter(w => w.p !== id) })
      tell('open', 'projects')
      toast('المشروع اتمسح.', { label: 'رجّعه', act: () => tell('undo') })
    }),
  ]
})
const plusPictures = (path, alt) => button('ضيف صور', async () => { const ids = await choosePictures({ multiple: true, alt }), flat = ['text', 'kit'].includes(get(path).t); if (ids?.length) { change('add pictures ' + path + Date.now(), () => { const b = get(path); (b.images ??= []).push(...ids.map(i => flat ? i : { i })) }); tell('panel') } }, { icon: 'plus' })
panel('projects.*.blocks.#', (id, k) => say(project(id).blocks[k].title) || kindOf(project(id).blocks[k]), (path, id) => {
  const b = get(path), alt = project(id).title, pics = label => list(path + '.images', label, { tiles: true, row: i => ({ title: say(i.title) || say(S.site.images[i.i || i]?.alt), image: i.i || i }), add: plusPictures(path, alt) })
  const points = (label, more) => list(path + '.items', label, { twin: true, row: i => ({ title: say(i.title) || 'من غير اسم', note: say(i.text), ...(i.image ? { image: i.image } : {}) }), add: button(more, async () => {
    const one = { title: blank(), text: blank() }
    if (b.t === 'steps') { const ids = await choosePictures({ alt }); if (!ids?.length) return; one.image = ids[0] }
    insert(path + '.items', b.items?.length || 0, one)
    tell('open', `${path}.items.${get(path).items.length - 1}`)
  }, { icon: 'plus' }) })
  return [
    el('p', { class: 'kind' }, kindOf(b)), words(path + '.title', 'العنوان'), words(path + '.text', 'الكلام', { long: true }),
    b.t === 'gallery' && [choice(path + '.look', 'شكل العرض', LOOKS), pics('الصور')], b.t === 'text' && pics('صورة مع الكلام'),
    b.t === 'steps' && [points('الخطوات', 'ضيف خطوة'), flag(path + '.plain', 'مرقّمة', { invert: true })], b.t === 'notes' && points('النقط', 'ضيف نقطة'),
    b.t === 'compare' && [pictureField(path + '.before', 'قبل', { alt }), pictureField(path + '.after', 'بعد', { alt }), note('لو الصورتين نفس المقاس، بيبقى فيه خط يتسحب بينهم. لو مختلفين، بيظهروا جنب بعض.')],
    b.t === 'kit' && [list(path + '.colors', 'الألوان', { twin: true, row: c => ({ title: say(c.name) || c.hex, note: c.hex, dot: c.hex }), add: button('ضيف لون', () => { insert(path + '.colors', b.colors?.length || 0, { name: blank('لون', 'Colour'), hex: '#888888' }); tell('open', `${path}.colors.${get(path).colors.length - 1}`) }, { icon: 'plus' }) }), points('الخطوط والقواعد', 'ضيف قاعدة'), pics('صور الكيت')],
    b.t === 'film' && list(path + '.films', 'الأفلام', { row: f => ({ title: say(S.site.films[f]?.title), image: S.site.films[f]?.poster, note: S.site.films[f]?.size ? `${S.site.films[f].size} ميجا` : S.site.films[f]?.url ? 'من لينك' : '' }), add: button('ضيف فيلم', async () => { const key = await chooseFilm(alt); if (key) { insert(path + '.films', b.films.length, key); tell('panel') } }, { icon: 'plus' }) }),
    part(null, flag(path + '.hidden', 'الجزء ده ظاهر', { invert: true })),
  ]
})
panel('projects.*.blocks.#.images.#', () => 'صورة', (path, id) => {
  const one = get(path), flat = typeof one === 'string', at = flat ? path : path + '.i', key = flat ? one : one.i
  return [pictureField(at, 'الصورة', { alt: project(id).title }), !flat && [words(path + '.title', 'عنوانها'), words(path + '.text', 'الكلام تحتها', { long: true }), flag(path + '.lead', 'كبيرة، ولوحدها في الصف')], words(`images.${key}.alt`, 'وصفها للي مش شايف الصورة ولجوجل')]
})
panel('projects.*.blocks.#.items.#', (id, k, n) => say(project(id).blocks[k].items[n].title) || 'نقطة', (path, id) => [words(path + '.title', 'العنوان'), words(path + '.text', 'الكلام', { long: true }), get(path).image && pictureField(path + '.image', 'الصورة', { alt: project(id).title })])
panel('projects.*.blocks.#.colors.#', (id, k, n) => say(project(id).blocks[k].colors[n].name) || 'لون', path => [hue(path + '.hex', 'اللون'), words(path + '.name', 'اسمه')])
panel('projects.*.blocks.#.films.#', (id, k, n) => say(S.site.films[project(id).blocks[k].films[n]]?.title), path => filmPanel('films.' + get(path), get(path)))

// ---- films
async function chooseFilm(alt) {
  return sheet('اختار فيلم', close => {
    const link = el('input', { dir: 'ltr', type: 'url', placeholder: 'https://youtu.be/…', 'aria-label': 'لينك يوتيوب أو فيميو' }), shape = el('select', { 'aria-label': 'شكل الفيلم' }, el('option', { value: '16:9' }, 'بالعرض 16:9'), el('option', { value: '9:16' }, 'بالطول 9:16'), el('option', { value: '1:1' }, 'مربع')), bad = el('p', { class: 'hint bad', role: 'alert' })
    return [
      el('button', { type: 'button', class: 'drop', onclick: () => files('video/mp4,video/webm,video/quicktime', false, async ([f]) => { const key = await addFilm(f, altOf(alt)); if (key) close(key) }) }, icon('film'), el('b', {}, 'ارفع فيديو'), el('small', {}, `MP4 بترميز H.264، وأصغر من ${LIMIT} ميجا.`)),
      el('div', { class: 'field' }, el('span', {}, 'أو لينك من يوتيوب أو فيميو، للأفلام الطويلة'), link, shape, bad, el('div', { class: 'acts' }, button('ضيف اللينك', async () => {
        if (!/(youtu\.be\/|youtube\.com\/|vimeo\.com\/)/.test(link.value)) { bad.textContent = 'اللينك لازم يكون من يوتيوب أو فيميو.'; return }
        const [w, h] = shape.value.split(':').map(Number), ids = await choosePictures({ alt })
        if (!ids?.[0]) { bad.textContent = 'اختار صورة للفيلم قبل ما يشتغل.'; return }
        const key = freeId('film-' + slug(link.value.split('/').at(-1), 'link'), x => S.site.films[x])
        change('film link', s => { s.films[key] = { url: link.value.trim(), w: w * 120, h: h * 120, poster: ids[0], title: altOf(alt) } })
        close(key)
      }))),
      el('div', { class: 'grid big scroll' }, Object.entries(S.site.films).map(([key, f]) => el('button', { type: 'button', class: 'cell', onclick: () => close(key) }, el('img', { src: thumb(f.poster), alt: '', loading: 'lazy' }), el('span', {}, say(f.title))))),
    ]
  }, { wide: true })
}
function filmPanel(path, key) {
  const f = get(path), box = el('div', { class: 'cut' })
  if (f.src) box.append(button('خد غلاف من الفيديو نفسه', async e => {
    e.currentTarget.disabled = true
    const v = await openFilm(fileUrl(f.src)).catch(() => null)
    if (!v) return toast('الفيديو مش بيتفتح هنا.', { bad: true })
    const at = el('input', { type: 'range', min: 0, max: v.duration, step: .04, value: 0, 'aria-label': 'اللقطة', oninput: () => { v.currentTime = +at.value } })
    v.controls = false
    box.replaceChildren(v, at, el('div', { class: 'acts' }, button('استخدم اللقطة دي', async () => { const [id] = await addPictures([new File([await frameOf(v, +at.value)], key + '-cover.png', { type: 'image/png' })], f.title); if (id) { change('poster ' + key, () => put(path + '.poster', id)); tell('panel') } }, { class: 'btn main' })))
  }, { icon: 'film' }))
  return [
    words(path + '.title', 'اسم الفيلم'), pictureField(path + '.poster', 'الغلاف قبل ما يشتغل', { alt: f.title }), box,
    f.url !== undefined ? line(path + '.url', 'لينك يوتيوب أو فيميو', { check: rules.url }) : note(`${f.size} ميجا، ${f.w} × ${f.h}`),
    el('div', { class: 'acts' }, button('غيّر الفيديو', () => files('video/mp4,video/webm,video/quicktime', false, async ([file]) => { const to = await addFilm(file, f.title); if (to && to !== key) { change('swap film ' + key, s => { s.films[to].title = f.title; for (const p of Object.values(s.projects)) { if (p.hero === key) p.hero = to; for (const b of p.blocks) if (b.films) b.films = b.films.map(x => x === key ? to : x) } for (const x of s.sections) for (const b of x.branches) for (const t of b.items) if (t.film === key) t.film = to }); tell('open', 'films.' + to) } }), { icon: 'swap' })),
  ]
}
panel('films.*', key => say(S.site.films[key].title), filmPanel)

// ---- pictures and the library
panel('images.*', () => 'صورة', (path, id) => {
  const i = get(path), used = usage().get(id) || []
  return [el('div', { class: 'picture' }, el('img', { class: i.clear ? 'clear' : '', src: thumb(id, 900), alt: '' }), el('small', { dir: 'ltr' }, `${i.w} × ${i.h}`)), words(path + '.alt', 'وصفها للي مش شايف الصورة ولجوجل', { hint: 'جملة قصيرة تقول إيه اللي باين فيها.' }),
    part('مستخدمة في', used.length ? el('ul', { class: 'links' }, [...new Map(used.map(u => [u.path, u])).values()].map(u => el('li', {}, button(u.text, () => tell('open', u.path), { class: 'btn small' })))) : note('مش مستخدمة في أي مكان.')),
    el('div', { class: 'acts' }, button('غيّرها في كل مكان', async () => { const [to] = await choosePictures({ alt: i.alt }) || []; if (!to || to === id) return; change('swap ' + id, s => { const walk = o => { for (const k in o) { if (o[k] === id) o[k] = to; else if (o[k] && typeof o[k] === 'object') walk(o[k]) } }; for (const k of ['site', 'home', 'sections', 'projects', 'films']) walk(s[k]) }); tell('open', 'images.' + to); toast(`اتغيّرت في ${count(used.length, 'مكان واحد', 'مكانين', 'أماكن', 'مكان')}.`) }, { icon: 'swap' }), !used.length && button('شيلها من المكتبة', () => { change('forget ' + id, s => { delete s.images[id] }); tell('open', 'library') }, { icon: 'bin' }))]
})
panel('library', () => 'الصور والأفلام', () => {
  const seen = usage(), grid = el('div', { class: 'grid' }), all = Object.entries(S.site.images).filter(([id]) => !id.startsWith('drawn-')).reverse(), show = { all: 'الكل', fresh: 'جديدة ولسه متنشرتش', spare: 'مش مستخدمة', film: 'الأفلام' }
  function fill(kind) {
    if (kind === 'film') return grid.replaceChildren(...Object.entries(S.site.films).map(([key, f]) => el('button', { type: 'button', class: 'cell', onclick: () => tell('open', 'films.' + key) }, el('img', { src: thumb(f.poster), alt: '', loading: 'lazy' }), el('span', {}, `${say(f.title)}${f.size ? `، ${f.size} ميجا` : ''}`))))
    const rows = all.filter(([id, i]) => kind === 'fresh' ? S.media.has(`${id}-${i.sizes[0]}.${i.ext || 'webp'}`) : kind === 'spare' ? !seen.has(id) : true)
    grid.replaceChildren(...rows.map(([id, i]) => el('button', { type: 'button', class: 'cell' + (i.clear ? ' clear' : ''), 'aria-label': say(i.alt) || id, onclick: () => tell('open', 'images.' + id) }, el('img', { src: thumb(id), alt: '', loading: 'lazy' }))))
    if (!rows.length) grid.append(note('مفيش هنا حاجة.'))
  }
  fill('all')
  return [el('div', { class: 'acts' }, button('ارفع صور', () => files('image/*,.svg', true, async list => { await addPictures(list); tell('panel') }), { icon: 'plus', class: 'btn main' })), el('select', { 'aria-label': 'اعرض', onchange: e => fill(e.target.value) }, Object.entries(show).map(([v, t]) => el('option', { value: v }, t))), grid]
})

// ---- about, contact, words, colours
panel('about', () => 'نبذة عنك', () => [words('site.name', 'اسمك'), words('site.role', 'شغلتك'), pictureField('site.portrait', 'صورتك', { alt: S.site.site.name }), words('about.line', 'الجملة الكبيرة', { long: true }), words('about.text', 'الكلام', { long: true }),
  inline('about.jobs', 'الخبرة', at => [words(at + '.years', 'المدة'), words(at + '.place', 'المكان'), words(at + '.role', 'الدور')], () => ({ years: blank(), place: blank(), role: blank() }), 'ضيف شغلانة'), inline('about.tools', 'الأدوات', at => line(at, 'الأداة'), () => 'Figma', 'ضيف أداة')])
panel('contact', () => 'التواصل', () => [words('contact.title', 'الجملة الكبيرة'), words('contact.line', 'السطر تحتها', { long: true }), line('site.whatsapp', 'رقم الواتساب', { check: rules.digits, type: 'tel' }), line('site.phone', 'رقم الموبايل زي ما يتقري', { check: rules.phone, type: 'tel' }), line('site.email', 'الإيميل', { check: rules.email, type: 'email' }), words('site.place', 'المكان'),
  inline('site.links', 'اللينكات', at => [line(at + '.name', 'الاسم'), line(at + '.url', 'اللينك', { check: rules.url, type: 'url' })], () => ({ name: 'Instagram', url: 'https://www.instagram.com/' }), 'ضيف لينك')])
const GROUPS = { 'الأزرار والعناوين': ['brand', 'home', 'menu', 'about', 'contact', 'open', 'selected', 'next', 'after', 'present', 'years', 'tools', 'type', 'soon', 'ask', 'hello', 'whatsapp', 'email', 'sketch', 'final', 'admin', 'language'], 'صفحة الخطأ': ['lost', 'lostline'] }
panel('words', () => 'كلمات الواجهة', () => {
  const rest = Object.keys(WORDS).filter(k => !Object.values(GROUPS).flat().includes(k))
  return [note('أي خانة تفضّيها بترجع لكلامها الأصلي.'), ...Object.entries({ ...GROUPS, 'بيتقروا بس لقارئ الشاشة': rest }).map(([title, keys]) => part(title, keys.map(k => words('words.' + k, say({ ar: WORDS[k][1], en: WORDS[k][0] })))))]
})
panel('look', () => 'الألوان والحركة', () => {
  const now = S.site.site.effects ?? 1, out = el('output', {}, Math.round(now * 100) + '%'), range = el('input', { type: 'range', min: 0, max: 1, step: .1, value: now, 'aria-label': 'قوة الخلفيات', oninput: () => { out.textContent = Math.round(range.value * 100) + '%'; change('effects', () => put('site.effects', +range.value)) } })
  return [part('قوة الخلفيات المتحركة', el('div', { class: 'range' }, range, out), note('لو عايز الخلفيات أهدى قلّلها. على صفر بتقف وبتفضل مرسومة.')), ...S.site.sections.map((s, k) => {
    const box = part(say(s.title), el('div', { class: 'two' }, hue(`sections.${k}.accent`, 'الفاتح'), hue(`sections.${k}.deep`, 'الغامق')), choice(`sections.${k}.scene`, 'الخلفية والدخلة', SCENES))
    // The page beside it shows the section whose colours are in hand.
    box.addEventListener('focusin', () => tell('see', { kind: 'section', id: s.id }))
    return box
  })]
})
export const allPanels = panel
export { note, part, kb, $$ }
