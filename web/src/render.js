// Every page as a pure function of content/site.json.
// The build, the tests and the admin's live preview all call this file, so a
// page the admin publishes is byte for byte the page the build would write.

export const LANGS = ['en', 'ar']

// Interface words. The admin can override any of them through site.words.
export const WORDS = {
  brand: ['BAZ', 'باز'],
  skip: ['Skip to content', 'انتقل إلى المحتوى'],
  home: ['Home', 'الرئيسية'],
  menu: ['Menu', 'القائمة'],
  close: ['Close', 'إغلاق'],
  sections: ['Sections', 'الأقسام'],
  branches: ['Inside this section', 'فروع القسم'],
  show: ['Show what is inside', 'عرض الفروع'],
  selected: ['Selected works', 'أعمال مختارة'],
  about: ['About', 'نبذة'],
  contact: ['Contact', 'تواصل'],
  language: ['العربية', 'English'],
  admin: ['Admin login', 'دخول الأدمن'],
  open: ['Open section', 'افتح القسم'],
  pause: ['Pause motion', 'إيقاف الحركة'],
  play: ['Play motion', 'تشغيل الحركة'],
  next: ['Next section', 'القسم التالي'],
  after: ['Next project', 'المشروع التالي'],
  before: ['Previous project', 'المشروع السابق'],
  back: ['Back to', 'رجوع إلى'],
  present: ['Present', 'عرض تقديمي'],
  film: ['Play film', 'تشغيل الفيلم'],
  picture: ['Open picture', 'فتح الصورة'],
  zoom: ['Zoom', 'تكبير'],
  forward: ['Next', 'التالي'],
  previous: ['Previous', 'السابق'],
  compare: ['Drag to compare', 'اسحب للمقارنة'],
  sketch: ['Before', 'قبل'],
  final: ['After', 'بعد'],
  copy: ['Copy colour code', 'نسخ كود اللون'],
  copied: ['Copied', 'تم النسخ'],
  soon: ['This service is open. The first project will appear here.', 'الخدمة متاحة، وأول مشروع هيظهر هنا.'],
  ask: ['Ask for one', 'اطلب تصميمك'],
  hello: ['Hi Ahmed, I need this designed:', 'أهلًا أحمد، محتاج تصميم:'],
  years: ['Experience', 'الخبرة'],
  type: ['Type', 'النوع'],
  tools: ['Tools', 'الأدوات'],
  whatsapp: ['WhatsApp', 'واتساب'],
  email: ['Email', 'إيميل'],
  phone: ['Phone', 'موبايل'],
  lost: ['This page is not here.', 'الصفحة دي مش موجودة.'],
  lostline: ['The address may have changed. The four sections hold everything.', 'ممكن العنوان اتغيّر. كل الأعمال جوّه الأربع أقسام.'],
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]))
const attrs = o => Object.entries(o).map(([k, v]) => v === true ? ' ' + k : v === false || v == null ? '' : ` ${k}="${esc(v)}"`).join('')
const round = (n, d = 3) => +n.toFixed(d)

// The sign from the owner's covers: twelve rays around a dot.
const RAYS = Array.from({ length: 12 }, (_, i) => `<rect x="-1.2" y="-12" width="2.4" height="6.7" transform="rotate(${i * 30})"/>`).join('')
const SYMBOLS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="sun" viewBox="-12 -12 24 24"><circle r="2.7"/>${RAYS}</symbol></svg>`
const SUN = '<svg class="sun" aria-hidden="true"><use href="#sun"/></svg>'
const ICONS = {
  prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>', screen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  menu: '<path d="M4 8h16M4 16h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
}
const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`

// Display type is sized from the width of its own words, so one long title and
// one short title both fill the banner and neither can overflow.
const ANTON = { ' ': .234, '&': .52, '+': .355, '-': .311, '.': .229, B: .479, C: .474, E: .412, F: .399, I: .227, J: .466, K: .472, L: .397, M: .746, O: .486, P: .472, R: .477, S: .461, T: .396, U: .474, V: .469, W: .712, X: .484, Y: .446, Z: .41, 1: .331 }
// Changa: alone, first, middle and last form of each letter.
const CHANGA = {}
for (const [letters, ...w] of [['ء', 456], ['اأإآ', 300], ['ؤو', 620], ['بتث', 924, 360, 360, 924], ['ئي', 884, 360, 360, 884], ['ى', 884], ['ة', 642], ['جحخ', 591, 591, 620, 622], ['دذ', 541], ['رز', 341], ['سش', 1387, 1063, 1068, 1392],
  ['صض', 1176, 852, 852, 1176], ['طظ', 850], ['عغ', 589, 599, 726, 726], ['ف', 1024, 673, 673, 1024], ['ق', 945, 673, 673, 945], ['ك', 924, 727, 727, 924], ['لن', 684, 360, 360, 684], ['م', 694, 694, 699, 699], ['ه', 642, 779, 779, 645]])
  for (const ch of letters) CHANGA[ch] = w.map(v => v / 1000)
const LATIN = { ' ': .2, C: .51, E: .52, F: .47, I: .3, J: .39, L: .445, M: .81, T: .49, W: .93, 1: .535, 3: .556, 7: .5, '&': .664, '-': .35, '+': .53, '.': .277, '،': .277 }
const LONER = 'ءاأإآؤودذرزةى'
export function measure(text) {
  if (!/[؀-ۿ]/.test(text)) return [...text.toUpperCase()].reduce((w, ch) => w + (ANTON[ch] ?? .492), 0)
  const letters = [...text].filter(ch => !/[ً-ْ]/.test(ch))
  return letters.reduce((w, ch, i) => {
    const forms = CHANGA[ch]
    if (!forms) return w + (LATIN[ch.toUpperCase()] ?? .62)
    const from = CHANGA[letters[i - 1]] && !LONER.includes(letters[i - 1]), on = CHANGA[letters[i + 1]] && !LONER.includes(ch)
    return w + (forms[from ? on ? 2 : 3 : on ? 1 : 0] ?? forms[0])
  }, 0)
}

// Two display lines of similar length: BRAND / DESIGN.
export function twoLines(text) {
  const words = text.split(' ')
  if (words.length < 2) return [text]
  let best = 1, gap = Infinity
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(measure(words.slice(0, i).join(' ')) - measure(words.slice(i).join(' ')))
    if (d < gap) { gap = d; best = i }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')]
}

// Justified rows: order stays, nothing is cropped, every row ends flush.
export function rows(items, ratio, target = 2.9, most = 5) {
  const n = items.length, cost = Array(n + 1).fill(Infinity), cut = Array(n + 1).fill(0)
  cost[0] = 0
  for (let end = 1; end <= n; end++) for (let start = Math.max(0, end - most); start < end; start++) {
    if (items.slice(start, end).some(i => i.lead) && end - start > 1) continue
    const sum = items.slice(start, end).reduce((a, i) => a + ratio(i), 0)
    const miss = sum < target ? (target / sum - 1) * 1.15 : sum / target - 1
    const c = cost[start] + (items[start].lead ? 0 : miss * miss)
    if (c < cost[end] - 1e-9) { cost[end] = c; cut[end] = start }
  }
  const out = []
  for (let end = n; end > 0; end = cut[end]) out.unshift(items.slice(cut[end], end))
  return out
}

// On phones two upright pictures share a row and a wide one keeps its own.
// An upright waits up to two wide ones for its partner; the grid closes the gap.
function phonePlaces(items, ratio) {
  const place = [], alone = i => ratio(items[i]) >= .92 ? 'full' : 'lone', upright = items.filter(i => ratio(i) < 1.12).length
  // An odd one out leads: the first picture is large and the rest pair up.
  const lead = upright > 1 && upright % 2 ? items.findIndex(i => ratio(i) >= .7 && ratio(i) < 1.12) : -1
  let open = -1
  items.forEach((item, i) => {
    if (ratio(item) >= 1.12 || i === lead) return place.push('full')
    if (open >= 0 && i - open < 4) { place[open] = 'half'; open = -1; return place.push('half') }
    open = i
    place.push(alone(i))
  })
  return place
}

export function pages(s) {
  const out = []
  for (const lang of LANGS) {
    out.push({ path: `${lang}/`, lang, kind: 'home' })
    for (const x of s.sections) if (!x.hidden) out.push({ path: `${lang}/work/${x.id}/`, lang, kind: 'section', id: x.id })
    for (const id in s.projects) if (!s.projects[id].hidden) out.push({ path: `${lang}/projects/${id}/`, lang, kind: 'project', id })
    out.push({ path: `${lang}/about/`, lang, kind: 'about' })
  }
  out.push({ path: '', lang: 'en', kind: 'home', root: true }, { path: '404.html', lang: 'en', kind: 'lost' })
  return out
}

// A project's own place is the first branch that shows it whole.
export function placeOf(s, id) {
  let spare
  for (const section of s.sections) for (const branch of section.branches) for (const item of branch.items) {
    if (item.p !== id) continue
    if (item.at === undefined) return { section, branch }
    spare ??= { section, branch }
  }
  return spare ?? { section: s.sections[0], branch: s.sections[0]?.branches[0] }
}
export function order(s) {
  const seen = new Set()
  for (const section of s.sections) if (!section.hidden) for (const branch of section.branches) for (const item of branch.items)
    if (item.at === undefined && s.projects[item.p] && !s.projects[item.p].hidden) seen.add(item.p)
  for (const id in s.projects) if (!s.projects[id].hidden) seen.add(id)
  return [...seen]
}

// The old one-page site used anchors. Each one still leads to its work, or to the
// nearest place that exists when the owner has hidden or removed that work.
const OLD = Object.entries({
  about: 'about/', contact: '#contact', 'logo-design cat-logo-design': 'work/brand-design/#logo-design work/brand-design/', 'visual-identity cat-visual-identity': 'projects/luvia-skincare-identity/ work/brand-design/#visual-identity work/brand-design/',
  'social-media cat-social-media': 'work/social-media/', 'banners-print cat-banners-print': 'work/social-media/#campaigns work/social-media/', 'character-design cat-art': 'projects/character-design-series/ work/video-3d/',
  ...Object.fromEntries(['plan', 'trend', 'goserv', 'ebdea', 'amira', 'rozan', 'natural-pure'].map(k => ['logo-' + k, `projects/logos/#${k.replace('natural', 'nature')} projects/logos/ work/brand-design/`])),
})
export function oldPlaces(s) {
  const exists = to => {
    const [, kind, id, at] = /^(work|projects)\/([^/]+)\/(?:#(.+))?$/.exec(to) || []
    if (!kind) return true
    if (kind === 'work') { const x = s.sections.find(x => x.id === id && !x.hidden); return x && (!at || x.branches.some(b => b.id === at && !b.hidden)) }
    const p = s.projects[id]
    return p && !p.hidden && (!at || (p.blocks || []).some(b => !b.hidden && (b.id === at || b.images?.some(i => i.id === at))))
  }
  return Object.fromEntries(OLD.flatMap(([keys, choices]) => { const to = choices.split(' ').find(exists) || ''; return keys.split(' ').map(k => [k, to]) }))
}

export function render(s, page, opts = {}) {
  const { lang } = page, rtl = lang === 'ar', other = rtl ? 'en' : 'ar'
  const depth = page.path.endsWith('/') ? page.path.split('/').length - 1 : 0
  const base = new URL(s.site.url)
  const up = page.kind === 'lost' ? base.pathname : '../'.repeat(depth) || './'
  const v = s.v ? '?v=' + s.v : ''
  const w = key => s.words?.[key]?.[lang] || WORDS[key][rtl ? 1 : 0]
  const t = pair => pair?.[lang] || pair?.en || ''
  const h = pair => esc(t(pair))
  // In the admin every part names its place in site.json: data-e for a part with
  // its own panel, data-t for words that can be typed over on the page itself.
  const e = path => opts.edit ? ` data-e="${esc(path)}"` : ''
  const ty = path => opts.edit ? ` data-t="${esc(path)}"` : ''
  const file = name => opts.file?.(name) || up + 'media/' + name
  const link = path => up + path
  const sectionLink = (x, at) => link(`${lang}/work/${x.id}/`) + (at ? '#' + at : '')
  const projectLink = (id, at) => link(`${lang}/projects/${id}/`) + (at ? '#' + at : '')
  const shown = s.sections.filter(x => !x.hidden)

  // ---- pictures and films --------------------------------------------------
  const pic = id => s.images[id]
  const named = (id, width) => file(`${id}-${width}.${pic(id).ext || 'webp'}`)
  const ratio = id => { const i = pic(id); return i ? i.w / i.h : 1 }
  const src = (id, width) => { const i = pic(id); return named(id, i.sizes.find(x => x >= width) || i.sizes.at(-1)) }
  function img(id, { sizes = '100vw', eager = false, cls, alt, more = {} } = {}) {
    const i = pic(id)
    if (!i) return ''
    return `<img${attrs({
      class: cls, src: src(id, 900), srcset: i.sizes.length > 1 ? i.sizes.map(x => `${named(id, x)} ${x}w`).join(', ') : null,
      sizes: i.sizes.length > 1 ? sizes : null, width: i.w, height: i.h, alt: alt ?? t(i.alt), loading: eager ? null : 'lazy', decoding: eager ? null : 'async',
      fetchpriority: eager === 'high' ? 'high' : null, style: i.clear || !i.tone ? null : 'background:' + i.tone, ...more,
    })}>`
  }
  const share = (r, sum, place) => `(min-width: 800px) ${Math.max(12, Math.round(r / Math.max(sum, 1.9) * 92))}vw, ${place === 'full' ? 92 : 46}vw`
  function zoomable(id, sizes, eager) {
    const i = pic(id)
    if (!i) return ''
    return `<a class="pic${i.clear ? ' clear' : ''}" href="${src(id, 9999)}" data-zoom aria-label="${esc(w('picture') + ': ' + t(i.alt))}">${img(id, { sizes, eager })}</a>`
  }
  const time = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
  const embed = f => f.url && (/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(f.url)?.[1] ? 'https://www.youtube-nocookie.com/embed/' + /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(f.url)[1] + '?autoplay=1&rel=0'
    : /vimeo\.com\/(?:video\/)?(\d+)/.exec(f.url) ? 'https://player.vimeo.com/video/' + /vimeo\.com\/(?:video\/)?(\d+)/.exec(f.url)[1] + '?autoplay=1' : null)
  function film(id, sizes, eager, path) {
    const f = s.films[id]
    if (!f) return ''
    return `<div class="film" style="--r:${round(f.w / f.h)}"${e(path)}${f.src ? ` data-film="${esc(file(f.src))}"` : ''}${embed(f) ? ` data-embed="${esc(embed(f))}"` : ''}>
      ${img(f.poster, { sizes, eager, alt: '' })}
      <button type="button" class="play" aria-label="${esc(w('film') + ': ' + t(f.title))}">${icon('play')}${f.len ? `<span>${time(f.len)}</span>` : ''}</button></div>`
  }

  // ---- shared parts ----------------------------------------------------------
  const sign = `<a class="sign" href="${link(lang + '/')}" aria-label="${esc(w('brand') + (rtl ? '، ' : ', ') + w('home'))}">${SUN}<b>${esc(w('brand'))}</b></a>`
  const mirror = page.kind === 'lost' ? `${other}/` : page.root ? 'ar/' : page.path.replace(/^(en|ar)\//, other + '/')
  const langLink = `<a class="lang" lang="${other}" hreflang="${other}" dir="${other === 'ar' ? 'rtl' : 'ltr'}" href="${link(mirror)}">${w('language')}</a>`
  const wa = text => `https://wa.me/${s.site.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`
  const menuButton = `<button type="button" class="menu-button" data-menu aria-haspopup="dialog">${icon('menu')}<span>${esc(w('menu'))}</span></button>`
  const here = page.kind === 'section' ? page.id : page.kind === 'project' ? placeOf(s, page.id).section?.id : null
  const header = `<header class="top">${sign}
    <nav class="tabs" aria-label="${esc(w('sections'))}">${shown.map(x => `<a href="${sectionLink(x)}" data-go="${x.scene}" style="--a:${x.accent}"${x.id === here ? ' aria-current="true"' : ''}>${h(x.title)}</a>`).join('')}</nav>
    <nav class="extra"><a href="${link(lang + '/about/')}"${page.kind === 'about' ? ' aria-current="page"' : ''}>${esc(w('about'))}</a><a href="#contact">${esc(w('contact'))}</a>${langLink}</nav>${menuButton}</header>`
  const menu = `<dialog class="menu" id="menu" aria-label="${esc(w('menu'))}"><div class="menu-top">${sign}<button type="button" class="round" data-close aria-label="${esc(w('close'))}">${icon('close')}</button></div>
    <nav aria-label="${esc(w('sections'))}" style="--w:${round(Math.max(...shown.map(x => measure(t(x.title)))))}">${shown.map(x => `<div class="fold" style="--a:${x.accent}"><a class="big" href="${sectionLink(x)}" data-go="${x.scene}"${x.id === here ? ' aria-current="true"' : ''}>${h(x.title)}</a>
      <button type="button" class="round" aria-expanded="false" aria-controls="in-${x.id}" aria-label="${esc(w('show') + ': ' + t(x.title))}">${icon('down')}</button>
      <ul id="in-${x.id}" hidden>${x.branches.filter(b => !b.hidden).map(b => `<li><a href="${sectionLink(x, b.id)}" data-go="${x.scene}">${h(b.title)}</a></li>`).join('')}</ul></div>`).join('')}</nav>
    <div class="menu-foot"><a href="${link(lang + '/about/')}">${esc(w('about'))}</a><a href="#contact" data-close>${esc(w('contact'))}</a>${langLink}<a class="faint" href="${link('admin/')}" rel="nofollow">${esc(w('admin'))}</a></div></dialog>`
  const footer = `<footer class="foot" id="contact" tabindex="-1"${e('contact')}><h2${ty('contact.title')}>${h(s.contact.title)}</h2><p class="foot-line"${ty('contact.line')}>${h(s.contact.line)}</p>
    <p class="reach"><a class="button" href="${wa()}" target="_blank" rel="noopener"${e('site.whatsapp')}>${esc(w('whatsapp'))}</a><a class="button hollow" href="mailto:${esc(s.site.email)}"${e('site.email')}>${esc(w('email'))}</a></p>
    <div class="foot-row"><ul><li><a href="tel:${esc(s.site.phone.replace(/[^+\d]/g, ''))}"${e('site.phone')}><bdi dir="ltr">${esc(s.site.phone)}</bdi></a></li><li><a href="mailto:${esc(s.site.email)}"><bdi dir="ltr">${esc(s.site.email)}</bdi></a></li>${s.site.links.map((l, i) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"${e('site.links.' + i)}>${esc(l.name)}</a></li>`).join('')}<li${e('site.place')}><span${ty('site.place')}>${h(s.site.place)}</span></li></ul>
    <a class="faint" href="${link('admin/')}" rel="nofollow">${esc(w('admin'))}</a></div></footer>`
  const local = inner => `<div class="local">${inner}${menuButton}</div>`
  const pauseButton = `<button type="button" class="round pause" data-pause aria-pressed="false" data-off="${esc(w('pause'))}" data-on="${esc(w('play'))}" aria-label="${esc(w('pause'))}">${icon('pause')}${icon('play')}</button>`

  // ---- home ---------------------------------------------------------------------
  function home() {
    const prints = s.home.wheel.map((p, k) => ({ ...p, k })).filter(p => pic(p.i) && s.projects[p.p] && !s.projects[p.p].hidden)
      .map(p => ({ s: src(p.i, 480), r: round(ratio(p.i)), h: projectLink(p.p, p.at), t: t(s.projects[p.p].title), ...(opts.edit ? { k: p.k } : {}) }))
    const name = t(s.site.name).split(' '), last = name.slice(1).join(' ')
    return `<main id="main" class="home"><div class="run"><div class="stage" data-prints="${esc(JSON.stringify(prints))}"${e('home.wheel')}>
      <div class="who"><h1><span${e('site.name')}>${esc(name[0])}</span> <span class="oval"${e('site.portrait')}>${img(s.site.portrait, { sizes: '20vw', eager: true, alt: '' })}</span> <span${e('site.name')}>${esc(last)}</span></h1><p${e('site.role')}${ty('site.role')}>${h(s.site.role)}</p></div>
      <div class="sheets">${shown.map((x, i) => { const c = x.cover?.[lang], tall = x.tall?.[lang]
        return `<a class="sheet" href="${sectionLink(x)}" data-go="${x.scene}" style="--a:${x.accent};--d:${x.deep}" aria-label="${h(x.title)}"${e(`sections.${s.sections.indexOf(x)}.cover`)}><picture>${tall && pic(tall) ? `<source media="(max-aspect-ratio: 1/1)" srcset="${pic(tall).sizes.map(z => `${named(tall, z)} ${z}w`).join(', ')}" sizes="82vw" width="${pic(tall).w}" height="${pic(tall).h}">` : ''}${c && pic(c) ? img(c, { sizes: '56vw', eager: i ? true : 'high', alt: '' }) : `<span class="blank">${h(x.title)}</span>`}</picture></a>` }).join('')}</div>
      <ol class="index">${shown.map(x => { const k = s.sections.indexOf(x)
        return `<li style="--a:${x.accent}"${e('sections.' + k)}><button type="button">${h(x.title)}</button><p${ty(`sections.${k}.line`)}>${h(x.line)}</p><a class="button" href="${sectionLink(x)}" data-go="${x.scene}" aria-label="${esc(w('open') + ': ' + t(x.title))}">${esc(w('open'))}</a></li>` }).join('')}</ol>${pauseButton}</div></div></main>`
  }

  // ---- a section ------------------------------------------------------------------
  function card(item, sum, place, path, look) {
    const p = s.projects[item.p], f = item.film && s.films[item.film], id = item.image || p.cover, r = ratio(id)
    const title = item.title || p.title, line = 'line' in item ? item.line : item.at === undefined ? p.line : null
    const named = ty(item.title ? path + '.title' : `projects.${item.p}.title`), said = ty(item.line ? path + '.line' : `projects.${item.p}.line`)
    if (look === 'marks') return `<li><a class="mark" href="${projectLink(item.p, item.at)}" data-work="${esc(item.p)}"${e(path)}>${img(id, { sizes: '(min-width: 800px) 22vw, 46vw' })}<span${named}>${h(title)}</span></a></li>`
    return `<li class="${place}" style="--r:${round(r)}"><a class="card" href="${projectLink(item.p, item.at)}" data-work="${esc(item.p)}"${e(path)}>
      <span class="face"${f?.loop ? ` data-loop="${esc(file(f.loop))}"` : ''}>${img(id, { sizes: share(r, sum, place), alt: '' })}${f ? `<span class="badge">${icon('play')}${f.len ? time(f.len) : ''}</span>` : ''}</span>
      <span class="name"${named}>${h(title)}</span>${line ? ` <span class="line${t(line).length > 32 ? ' long' : ''}"${said}>${h(line)}</span>` : ''}</a></li>`
  }
  const face = item => ratio(item.image || s.projects[item.p].cover)
  function shelf(items, path) {
    const places = phonePlaces(items, face)
    let k = 0
    return `<div class="shelf${items.length === 1 && !items[0].lead ? ' only' : ''}">${rows(items, face, 2.75, 5).map(row => {
      const sum = row.reduce((a, i) => a + face(i), 0)
      return `<ul class="row${sum < 1.9 ? ' short' : ''}" style="--sum:${round(sum)}">${row.map(item => { const place = places[k++]; return card(item, sum, place, `${path}.items.${item.k}`) }).join('')}</ul>`
    }).join('')}</div>`
  }
  function thing(id, cls, sizes, eager) {
    const i = pic(id)
    return i ? img(id, { cls: cls + (i.bleed ? ' bleed' : '') + (i.bleed === 'xy' ? ' low' : ''), sizes, eager, alt: '' }) : ''
  }
  function section() {
    const x = s.sections.find(k => k.id === page.id), k = s.sections.indexOf(x), path = 'sections.' + k
    const branches = x.branches.map((b, i) => ({ b, i })).filter(({ b }) => !b.hidden)
    const lines = twoLines(t(x.title)), following = shown[(shown.indexOf(x) + 1) % shown.length]
    return `<main id="main" class="section" data-scene="${x.scene}">
      <canvas class="living" aria-hidden="true"></canvas>
      <section class="cover" style="--w:${round(Math.max(...lines.map(measure)))}"${e(path)}>
        <div class="cover-text"><p class="tag">${SUN}<span${ty('words.selected')}>${esc(w('selected'))}</span></p>
        <h1${e(path + '.title')}>${lines.map(l => `<span class="mask"><span>${esc(l)}</span></span>`).join(' ')}</h1>
        <p class="sub"${ty(path + '.sub')}>${h(x.sub)}</p><p class="say"${ty(path + '.line')}>${h(x.line)}</p></div>
        <div class="cover-thing${pic(x.object)?.bleed === 'xy' ? ' low' : ''}"${e(path + '.object')}>${thing(x.object, 'thing', '(min-width: 800px) 54vw, 88vw', 'high')}</div>${pauseButton}
      </section>
      ${local(`<nav class="chips" aria-label="${esc(w('branches'))}">${branches.map(({ b }) => `<a href="#${b.id}">${h(b.title)}</a>`).join('')}</nav>`)}
      ${branches.map(({ b, i }) => {
        const at = `${path}.branches.${i}`, title = t(b.title)
        const items = b.items.map((item, n) => ({ ...item, k: n })).filter(item => s.projects[item.p] && !s.projects[item.p].hidden && !item.hidden)
        return `<section class="branch" id="${b.id}" aria-labelledby="h-${b.id}"${e(at)}>
        <div class="banner" style="--w:${round(measure(title))}"><div class="banner-text"><p class="tag">${SUN}<span>${h(x.title)}</span></p><h2 id="h-${b.id}"${ty(at + '.title')}>${esc(title)}</h2><p class="say"${ty(at + '.line')}>${h(b.line)}</p></div>
        <div class="banner-thing"${e(at + '.object')}>${thing(b.object, 'thing', '(min-width: 800px) 44vw, 60vw')}</div></div>
        ${items.length ? b.look === 'marks' ? `<ul class="marks">${items.map(item => card(item, 4, 'half', `${at}.items.${item.k}`, 'marks')).join('')}</ul>` : shelf(items, at)
          : `<p class="soon">${esc(w('soon'))} <a class="button" href="${wa(`${w('hello')} ${title}`)}" target="_blank" rel="noopener">${esc(w('ask'))}</a></p>`}
        </section>` }).join('')}
      <a class="onward" href="${sectionLink(following)}" data-go="${following.scene}" style="--a:${following.accent};--w:${round(measure(t(following.title)))};--r:${round(ratio(following.object))}"><span class="hint">${esc(w('next'))}</span><b>${h(following.title)}</b>${thing(following.object, 'thing', '(min-width: 800px) 40vw, 70vw')}</a></main>`
  }

  // ---- a project ---------------------------------------------------------------------
  function gallery(b, path) {
    const all = b.images.map((p, n) => ({ ...p, n })).filter(p => pic(p.i)), r = p => ratio(p.i), at = p => `${path}.images.${p.n}`
    const cap = p => p.title || p.text ? `<figcaption>${p.title ? `<b${ty(at(p) + '.title')}>${h(p.title)}</b>` : ''}${p.text ? ` <span${ty(at(p) + '.text')}>${h(p.text)}</span>` : ''}</figcaption>` : ''
    if (b.look === 'marks') return `<ul class="marks tell">${all.map(p => `<li${p.id ? ` id="${p.id}"` : ''}><figure${e(at(p))}><a class="mark" href="${src(p.i, 9999)}" data-zoom aria-label="${esc(w('picture') + ': ' + t(pic(p.i).alt))}">${img(p.i, { sizes: '(min-width: 800px) 26vw, 46vw' })}</a>${cap(p)}</figure></li>`).join('')}</ul>`
    if (b.look === 'carousel' || b.look === 'stories') return `<div class="strip ${b.look}"><div class="track" tabindex="0" role="group" aria-label="${h(b.title)}">${all.map(p => `<figure style="--r:${round(r(p))}"${e(at(p))}>${zoomable(p.i, '(min-width: 800px) 28vw, 64vw')}${cap(p)}</figure>`).join('')}</div>
      <div class="strip-go"><button type="button" class="round" data-step="-1" aria-label="${esc(w('previous'))}">${icon('prev')}</button><button type="button" class="round" data-step="1" aria-label="${esc(w('forward'))}">${icon('next')}</button></div></div>`
    const places = phonePlaces(all, r)
    // A long run of film frames: the first one full, the rest in pairs.
    const frames = all.length > 2 && all.every(p => r(p) > 1.9 && !p.title)
    let k = 0
    return `<div class="gallery">${(frames ? [[all[0]], ...rows(all.slice(1), r, r(all[1]) * 2, 3)] : rows(all, r)).map(row => {
      const sum = row.reduce((a, p) => a + r(p), 0)
      return `<div class="row${row.length === 1 ? ' single' : sum < 1.9 ? ' short' : ''}" style="--sum:${round(sum)}">${row.map(p => { const place = places[k++]; return `<figure class="${place}" style="--r:${round(r(p))}"${e(at(p))}>${zoomable(p.i, share(r(p), sum, place))}${cap(p)}</figure>` }).join('')}</div>`
    }).join('')}</div>`
  }
  const swatchInk = hex => { const n = parseInt(hex.slice(1), 16), l = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * l(n >> 16) + .7152 * l(n >> 8 & 255) + .0722 * l(n & 255) > .19 ? '#000' : '#FFF7E8' }
  function block(b, path, k) {
    const head = b.title || b.text ? `<div class="block-head">${b.title ? `<h2${ty(path + '.title')}>${h(b.title)}</h2>` : ''}${b.text ? `<p${ty(path + '.text')}>${h(b.text)}</p>` : ''}</div>` : ''
    const single = b.images?.length && ['text', 'kit'].includes(b.t) ? gallery({ look: 'rows', images: b.images.map(i => ({ i })) }, path) : ''
    let body = ''
    if (b.t === 'text') body = single
    if (b.t === 'gallery') body = gallery(b, path)
    if (b.t === 'steps') {
      const items = b.items.map((i, n) => ({ ...i, n })).filter(i => pic(i.image))
      let first = 1
      body = `<div class="steps">${rows(items, i => ratio(i.image), 3, 4).map(row => {
        const sum = row.reduce((a, i) => a + ratio(i.image), 0), start = first
        first += row.length
        return `<ol class="row${b.plain ? ' plain' : ''}${row.length === 1 ? ' single' : sum < 1.9 ? ' short' : ''}" start="${start}" style="--sum:${round(sum)}">${row.map(i => { const r = ratio(i.image); return `<li class="${r < .95 ? 'up' : ''}" style="--r:${round(r)}"${e(`${path}.items.${i.n}`)}><figure>${zoomable(i.image, share(r, sum, r < .95 ? 'half' : 'full'))}</figure><div><h3${b.plain ? '' : ` data-n="${items.indexOf(i) + 1}"`}${ty(`${path}.items.${i.n}.title`)}>${h(i.title)}</h3><p${ty(`${path}.items.${i.n}.text`)}>${h(i.text)}</p></div></li>` }).join('')}</ol>`
      }).join('')}</div>`
    }
    if (b.t === 'compare' && pic(b.before) && pic(b.after)) {
      const r = ratio(b.after), alike = Math.abs(ratio(b.before) / r - 1) < .025
      body = alike
        ? `<div class="compare" style="--r:${round(r)}"><div class="compare-face">${img(b.after, { sizes: '(min-width: 800px) 60vw, 92vw' })}<div class="compare-top">${img(b.before, { sizes: '(min-width: 800px) 60vw, 92vw' })}</div><span class="tip start">${esc(w('sketch'))}</span><span class="tip end">${esc(w('final'))}</span><input type="range" min="0" max="100" value="50" aria-label="${esc(w('compare'))}"><i class="seam" aria-hidden="true"></i></div></div>`
        : `<div class="gallery"><div class="row" style="--sum:${round(ratio(b.before) + r)}">${[[b.before, 'sketch'], [b.after, 'final']].map(([i, word]) => `<figure class="${ratio(i) < 1.12 && r < 1.12 && ratio(b.before) < 1.12 ? 'half' : 'full'}" style="--r:${round(ratio(i))}">${zoomable(i, share(ratio(i), ratio(b.before) + r, 'half'))}<figcaption>${esc(w(word))}</figcaption></figure>`).join('')}</div></div>`
    }
    if (b.t === 'notes') body = `<ul class="notes">${b.items.map((i, n) => `<li${e(`${path}.items.${n}`)}><h3${ty(`${path}.items.${n}.title`)}>${h(i.title)}</h3><p${ty(`${path}.items.${n}.text`)}>${h(i.text)}</p></li>`).join('')}</ul>`
    if (b.t === 'kit') body = `${b.colors?.length ? `<ul class="swatches">${b.colors.map((c, n) => `<li style="background:${esc(c.hex)};color:${swatchInk(c.hex)}"${e(`${path}.colors.${n}`)}><button type="button" data-hex="${esc(c.hex)}" aria-label="${esc(`${w('copy')} ${c.hex}`)}"><span>${h(c.name)}</span><bdi dir="ltr">${esc(c.hex.toUpperCase())}</bdi></button></li>`).join('')}</ul>` : ''}${b.items?.length ? `<ul class="notes">${b.items.map((i, n) => `<li${e(`${path}.items.${n}`)}><h3${ty(`${path}.items.${n}.title`)}>${h(i.title)}</h3><p${ty(`${path}.items.${n}.text`)}>${h(i.text)}</p></li>`).join('')}</ul>` : ''}${single}`
    if (b.t === 'film') {
      const all = b.films.filter(f => s.films[f]), sum = all.reduce((a, f) => a + s.films[f].w / s.films[f].h, 0)
      body = `<div class="films${all.length > 1 ? ' many' : ''}" style="--sum:${round(sum)}">${all.map(f => `<figure${s.films[f].w > s.films[f].h ? ' class="wide"' : ''} style="--r:${round(s.films[f].w / s.films[f].h)}">${film(f, `(min-width: 800px) ${Math.round(s.films[f].w / s.films[f].h / Math.max(sum, 1.9) * 92)}vw, 92vw`, false, 'films.' + f)}${all.length > 1 ? `<figcaption${ty(`films.${f}.title`)}>${h(s.films[f].title)}</figcaption>` : ''}</figure>`).join('')}</div>`
    }
    const upright = b.t === 'film' && b.films.length === 1 && s.films[b.films[0]]?.w < s.films[b.films[0]]?.h
    return body || head ? `<section class="block is-${b.t}${upright ? ' film-one-up' : ''}"${b.id ? ` id="${b.id}"` : ''} data-k="${k}"${e(path)}>${head}${body}</section>` : ''
  }
  function project() {
    const p = s.projects[page.id], path = 'projects.' + page.id, place = placeOf(s, page.id), list = order(s), at = list.indexOf(page.id)
    const before = list[(at - 1 + list.length) % list.length], after = list[(at + 1) % list.length]
    const hero = p.hero && s.films[p.hero], r = hero ? hero.w / hero.h : ratio(p.cover), side = r < 1.15
    return `<main id="main" class="project${side ? ' side' : ''}" data-id="${esc(page.id)}">
      ${local(`<a class="back" href="${sectionLink(place.section, place.branch?.id)}" aria-label="${esc(w('back') + ' ' + t(place.section.title))}">${icon(rtl ? 'next' : 'prev')}<span>${h(place.section.title)}</span></a>
        <span class="local-go"><button type="button" class="present" data-present>${icon('screen')}<span>${esc(w('present'))}</span></button><a class="round" href="${projectLink(before)}" aria-label="${esc(w('before') + ': ' + t(s.projects[before].title))}">${icon(rtl ? 'next' : 'prev')}</a><a class="round" href="${projectLink(after)}" aria-label="${esc(w('after') + ': ' + t(s.projects[after].title))}">${icon(rtl ? 'prev' : 'next')}</a></span>`)}
      <div class="intro"${e(path)}><div class="intro-text"><h1${ty(path + '.title')}>${h(p.title)}</h1><p class="lead"${ty(path + '.line')}>${h(p.line)}</p>
        <dl class="facts"${e(path + '.facts')}>${p.note ? `<div><dt>${esc(w('type'))}</dt><dd${ty(path + '.note')}>${h(p.note)}</dd></div>` : ''}${(p.facts || []).map((f, n) => `<div><dt${ty(`${path}.facts.${n}.label`)}>${h(f.label)}</dt><dd${ty(`${path}.facts.${n}.value`)}>${h(f.value)}</dd></div>`).join('')}</dl></div>
        <div class="hero" style="--r:${round(r)}" data-hero${e(path + (hero ? '.hero' : '.cover'))}>${hero ? film(p.hero, side ? '(min-width: 800px) 40vw, 92vw' : '92vw', 'high', path + '.hero') : zoomable(p.cover, side ? '(min-width: 800px) 46vw, 92vw' : '92vw', 'high')}</div></div>
      ${(p.blocks || []).map((b, k) => b.hidden ? '' : block(b, `${path}.blocks.${k}`, k)).join('')}
      <a class="onward work" href="${projectLink(after)}" style="--a:${placeOf(s, after).section.accent};--r:${round(ratio(s.projects[after].cover))}" data-work="${esc(after)}"><span class="hint">${esc(w('after'))}</span><b>${h(s.projects[after].title)}</b>${img(s.projects[after].cover, { sizes: '(min-width: 800px) 44vw, 80vw', alt: '' })}</a></main>`
  }

  // ---- about and the lost page ------------------------------------------------------------
  function about() {
    const a = s.about
    return `<main id="main" class="about"${e('about')}><div class="about-top"><div><h1${ty('site.name')}>${h(s.site.name)}</h1><p class="lead"${ty('about.line')}>${h(a.line)}</p><p class="long"${ty('about.text')}>${h(a.text)}</p></div>
      <figure${e('site.portrait')}>${img(s.site.portrait, { sizes: '(min-width: 800px) 40vw, 92vw', eager: 'high' })}</figure></div>
      <section class="block"><div class="block-head"><h2${ty('words.years')}>${esc(w('years'))}</h2></div><ol class="jobs">${a.jobs.map((j, i) => `<li${e('about.jobs.' + i)}><span class="when"${ty(`about.jobs.${i}.years`)}>${h(j.years)}</span><b${ty(`about.jobs.${i}.place`)}>${h(j.place)}</b><span${ty(`about.jobs.${i}.role`)}>${h(j.role)}</span></li>`).join('')}</ol></section>
      <section class="block"><div class="block-head"><h2${ty('words.tools')}>${esc(w('tools'))}</h2></div><ul class="tools" dir="ltr"${e('about.tools')}>${a.tools.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></main>`
  }
  const lost = () => `<main id="main" class="lost">${LANGS.map((l, i) => { const say = key => esc(s.words?.[key]?.[l] || WORDS[key][i]), big = i ? 'p' : 'h1'
    return `<section lang="${l}" dir="${i ? 'rtl' : 'ltr'}"><${big} class="huge">${say('lost')}</${big}><p class="lead">${say('lostline')}</p><ul>${shown.map(x => `<li><a class="button hollow" href="${link(`${l}/work/${x.id}/`)}">${esc(x.title[l] || x.title.en)}</a></li>`).join('')}</ul></section>` }).join('')}</main>`

  // ---- the document ----------------------------------------------------------------------------
  const x = page.kind === 'section' ? s.sections.find(k => k.id === page.id) : page.kind === 'project' ? placeOf(s, page.id).section : null
  const p = page.kind === 'project' ? s.projects[page.id] : null
  const person = t(s.site.name), role = t(s.site.role)
  const title = { home: `${person} | ${role}`, section: `${t(x?.title)} | ${person}`, project: `${t(p?.title)} | ${person}`, about: `${w('about')} | ${person}`, lost: `${w('lost')} | ${person}` }[page.kind]
  const description = { home: t(s.about.line), section: t(x?.line), project: t(p?.line), about: t(s.about.line), lost: w('lostline') }[page.kind]
  const canonical = s.site.url + (page.root ? 'en/' : page.path)
  const cover = page.kind === 'project' ? p.cover : page.kind === 'section' ? x.cover?.[lang] : null
  const shareImage = s.share?.[page.kind === 'section' ? x.id : page.kind === 'project' ? 'p-' + page.id : 'home'] || s.share?.home
  const data = page.kind === 'home' ? { '@context': 'https://schema.org', '@type': 'Person', name: person, jobTitle: role, url: s.site.url, email: s.site.email, sameAs: s.site.links.map(l => l.url) }
    : page.kind === 'project' ? { '@context': 'https://schema.org', '@type': 'CreativeWork', name: t(p.title), description: t(p.line), inLanguage: lang, url: canonical, creator: { '@type': 'Person', name: person, url: s.site.url } } : null
  const body = { home, section, project, about, lost }[page.kind]()
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}" class="no-js"${page.root ? ` data-root="${esc(JSON.stringify(oldPlaces(s)))}"` : ''}${opts.edit ? ' data-editing' : ''}${s.site.effects === 0 || s.site.effects < 1 ? ` data-effects="${+s.site.effects}"` : ''}${x ? ` style="--a:${x.accent};--d:${x.deep}"` : ''}>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; form-action 'none'">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#000000">
${page.kind === 'lost' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">${LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${esc(s.site.url + (page.root ? l + '/' : page.path.replace(/^(en|ar)\//, l + '/')))}">`).join('')}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:locale" content="${rtl ? 'ar_EG' : 'en_US'}">${shareImage ? `<meta property="og:image" content="${esc(s.site.url + 'media/' + shareImage)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ''}<meta name="twitter:card" content="summary_large_image">`}
<link rel="icon" href="${up}app/icon.svg" type="image/svg+xml"><link rel="preload" href="${up}app/fonts/${rtl ? 'changa' : 'anton'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}app/site.css${v}"><script src="${up}app/first.js${v}"></script><script type="module" src="${up}app/site.js${v}"></script>${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body data-kind="${page.kind}" data-words="${esc(JSON.stringify(Object.fromEntries(['close', 'forward', 'previous', 'zoom', 'copied', 'play', 'pause', 'sketch', 'final', 'film'].map(k => [k, w(k)]))))}">${SYMBOLS}<a class="skip" href="#main">${esc(w('skip'))}</a>${header}${body}${footer}${menu}</body></html>`
}

export function sitemap(s) {
  const list = pages(s).filter(p => !p.root && p.kind !== 'lost')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${list.map(p =>
    `<url><loc>${esc(s.site.url + p.path)}</loc>${LANGS.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(s.site.url + p.path.replace(/^(en|ar)\//, l + '/'))}"/>`).join('')}</url>`).join('\n')}\n</urlset>\n`
}

// Everything the site needs besides media and app files, as path -> text.
export function everything(s) {
  const out = {}
  for (const page of pages(s)) out[page.path.endsWith('.html') ? page.path : page.path + 'index.html'] = render(s, page)
  out['sitemap.xml'] = sitemap(s)
  return out
}
