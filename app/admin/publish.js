// From the draft to the live site: what changed, what is still missing, one
// commit with only the changed files, and the way back to any earlier version.
import { LANGS, everything } from '../render.js'
import { blobOf, coversOf, drawHome, drawWork, ready } from '../cover.js'
import { shaOf } from './github.js'
import * as store from './store.js'
import { HOME, S, change, fileUrl, makeDrawn, put, say, tell } from './state.js'
import { loadPicture, note, part, redraw, rules } from './panels.js'
import { ask, button, count, el, kb, sheet, toast } from './ui.js'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// The draft against the live site, in the owner's words.
export function changesOf(before, now) {
  const out = [], add = (text, path) => out.push({ text, path })
  if (!before) return out
  for (const [id, p] of Object.entries(now.projects)) { const old = before.projects[id]; if (!old) add(`مشروع جديد: ${say(p.title)}`, 'projects.' + id); else if (!same(old, p)) add(`${say(p.title)}: ${!!old.hidden !== !!p.hidden ? p.hidden ? 'اتخفى' : 'ظهر' : 'اتعدّل'}`, 'projects.' + id) }
  for (const [id, p] of Object.entries(before.projects)) if (!now.projects[id]) add(`اتمسح: ${say(p.title)}`, 'projects')
  now.sections.forEach((s, k) => { const old = before.sections.find(o => o.id === s.id); if (!old) add(`قسم جديد: ${say(s.title)}`, 'sections.' + k); else if (!same(old, s)) add(`قسم ${say(s.title)}: اتعدّل`, 'sections.' + k) })
  for (const s of before.sections) if (!now.sections.some(n => n.id === s.id)) add(`قسم اتمسح: ${say(s.title)}`, 'sections')
  if (!same(before.sections.map(s => s.id), now.sections.map(s => s.id)) && before.sections.length === now.sections.length) add('ترتيب الأقسام اتغيّر', 'sections')
  for (const [key, text, path] of [['home', 'خلفية الرئيسية اتغيّرت', 'home'], ['about', 'صفحة نبذة اتعدّلت', 'about'], ['contact', 'كلام التواصل اتعدّل', 'contact'], ['words', 'كلمات الواجهة اتعدّلت', 'words'], ['site', 'بياناتك أو إعدادات الموقع اتعدّلت', 'contact']]) if (!same(before[key], now[key])) add(text, path)
  const films = Object.keys(now.films).filter(k => !same(before.films[k], now.films[k])), pics = Object.keys(now.images).filter(k => before.images[k] && !same(before.images[k], now.images[k]))
  for (const k of films) if (before.films[k]) add(`فيلم ${say(now.films[k].title)}: اتعدّل`, 'films.' + k)
  if (pics.length) add(`وصف ${count(pics.length, 'صورة واحدة', 'صورتين', 'صور', 'صورة')} اتعدّل`, 'library')
  return out
}
// Anything that would look broken on the site stops a publish and says where it is.
export function problemsOf(s) {
  const out = [], add = (text, path) => out.push({ text, path }), has = pair => pair?.ar?.trim() || pair?.en?.trim(), pic = id => s.images[id]
  s.sections.forEach((x, k) => {
    const at = 'sections.' + k
    if (!has(x.title)) add('فيه قسم من غير اسم', at)
    if (!pic(x.object)) add(`قسم ${say(x.title)} من غير مجسم`, at)
    for (const c of ['accent', 'deep']) if (rules.hex(x[c] || '')) add(`لون قسم ${say(x.title)} مكتوب غلط`, at)
    x.branches.forEach((b, i) => {
      if (!has(b.title)) add(`فيه فرع من غير اسم جوه ${say(x.title)}`, `${at}.branches.${i}`)
      b.items.forEach((t, n) => { if (!s.projects[t.p]) add(`كارت بيفتح مشروع اتمسح، جوه ${say(b.title)}`, `${at}.branches.${i}.items.${n}`) })
    })
  })
  for (const [id, p] of Object.entries(s.projects)) {
    if (!has(p.title)) add('فيه مشروع من غير اسم', 'projects.' + id)
    if (!pic(p.cover)) add(`${say(p.title) || id}: من غير غلاف`, 'projects.' + id)
  }
  if (!has(s.site.name)) add('اسمك فاضي', 'about')
  if (rules.email(s.site.email || '')) add('الإيميل مكتوب غلط', 'contact')
  if (rules.digits(s.site.whatsapp || '')) add('رقم الواتساب مكتوب غلط', 'contact')
  s.site.links.forEach(l => { if (!l.name || rules.url(l.url || '')) add(`لينك ${l.name || ''} مكتوب غلط`, 'contact') })
  for (const [key, f] of Object.entries(s.films)) if (f.url !== undefined && rules.url(f.url)) add(`لينك فيلم ${say(f.title)} مكتوب غلط`, 'films.' + key)
  return out
}

// Covers and share pictures that no longer match their words or pictures.
async function drawMissing(before, now) {
  await ready()
  const face = x => JSON.stringify([x?.title, x?.sub, x?.object, x?.accent]), tag = s => JSON.stringify(s.words?.selected)
  now.share ??= {}
  const jpg = async (key, canvas) => { const blob = await blobOf(canvas, 'image/jpeg', .82), name = `share-${key}-${(await shaOf(blob)).slice(0, 7)}.jpg`; await makeDrawn([[name, blob]]); now.share[key] = name }
  for (const [k, x] of now.sections.entries()) {
    if (!now.images[x.object]) continue
    const old = before?.sections.find(o => o.id === x.id), stale = face(old) !== face(x) || tag(before) !== tag(now)
    const need = [['wide', 'cover'], ['tall', 'tall']].flatMap(([shape, key]) => LANGS.filter(l => { const id = x[key]?.[l]; return !now.images[id] || (stale && id.startsWith('drawn-') && old?.[key]?.[l] === id) }).map(l => [shape, l]))
    if (need.length) for (const [key, lang, id, record] of await redraw(k, need)) { now.images[id] = record; put(`sections.${k}.${key}.${lang}`, id) }
    if (stale || !now.share[x.id]) for (const c of await coversOf(now, x, loadPicture, [['share', 'en']])) { const blob = c.files[0][1], name = `share-${x.id}-${(await shaOf(blob)).slice(0, 7)}.jpg`; await makeDrawn([[name, blob]]); now.share[x.id] = name }
  }
  for (const [id, p] of Object.entries(now.projects)) if (now.images[p.cover] && (!now.share['p-' + id] || before?.projects[id]?.cover !== p.cover)) await jpg('p-' + id, drawWork(await loadPicture(p.cover)))
  if (!now.share.home || !same([before?.site.name, before?.site.role, before?.sections.map(x => x.object)], [now.site.name, now.site.role, now.sections.map(x => x.object)])) await jpg('home', drawHome({ name: now.site.name.en || now.site.name.ar, role: now.site.role.en || now.site.role.ar, things: await Promise.all(now.sections.filter(x => now.images[x.object]).slice(0, 4).map(x => loadPicture(x.object))) }))
  for (const key of Object.keys(now.share)) if (key.startsWith('p-') && !now.projects[key.slice(2)]) delete now.share[key]
  // Covers that were drawn again leave no record behind.
  const used = new Set(now.sections.flatMap(x => [x.cover, x.tall].flatMap(c => Object.values(c || {}))))
  for (const id of Object.keys(now.images)) if (id.startsWith('drawn-') && !used.has(id)) delete now.images[id]
}
const mediaOf = s => new Set([...Object.entries(s.images).flatMap(([id, i]) => i.sizes.map(w => `${id}-${w}.${i.ext || 'webp'}`)), ...Object.values(s.films).flatMap(f => [f.src, f.loop]), ...Object.values(s.share || {})].filter(Boolean))
export const newMedia = () => [...mediaOf(S.site)].filter(n => S.media.has(n) && !S.sent.has(n))

export async function readLive() {
  const base = await S.repo.head(), files = await S.repo.files(base.tree)
  if (!files.has('content/site.json')) throw Error('الموقع الجديد لسه متنشرش على المستودع ده، فمفيش محتوى يتعدّل.')
  return { base, files, from: files.get('content/site.json'), site: JSON.parse(await S.repo.read('content/site.json', base.commit)) }
}
export function take(live) {
  Object.assign(S, { base: live.base, from: live.from, published: live.site, sent: new Set([...live.files.keys()].filter(p => p.startsWith('media/')).map(p => p.slice(6))) })
  if (S.site) S.site.v = live.site.v
}
const when = iso => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))

export async function openPublish() {
  const changes = changesOf(S.published, S.site), wrong = problemsOf(S.site), heavy = newMedia(), size = heavy.reduce((n, m) => n + S.media.get(m).size, 0)
  if (!changes.length && !heavy.length) return toast('مفيش تعديلات جديدة. الموقع زي ما هو عندك هنا.')
  return sheet('انشر على الموقع', close => {
    const row = c => el('li', {}, button(c.text, () => { close(); tell('open', c.path) }, { class: 'btn small' }))
    if (wrong.length) return [el('p', { class: 'say' }, 'فيه حاجات لازم تتظبط قبل النشر:'), el('ul', { class: 'links bad' }, wrong.map(row))]
    const track = el('progress', { max: 1, value: 0, hidden: true, 'aria-label': 'النشر' }), now = el('p', { class: 'say', role: 'status' }), go = button('انشر دلوقتي', run, { class: 'btn main' }), acts = el('div', { class: 'acts' }, go, button('لسه', () => close()))
    async function run() {
      go.disabled = true
      acts.hidden = true
      track.hidden = false
      try {
        const done = await publish(p => { track.value = p }, t => { now.textContent = t })
        track.hidden = true
        if (!done) { acts.hidden = false; go.disabled = false; now.textContent = ''; return }
        now.textContent = S.local ? 'اتنشر على النسخة التجريبية.' : 'اتسجّل. الموقع بيتحدّث خلال دقيقة أو اتنين…'
        acts.replaceChildren(el('a', { class: 'btn main', href: HOME + S.lang + '/', target: '_blank', rel: 'noopener' }, 'افتح الموقع'), button('تمام', () => close()))
        acts.hidden = false
        if (!S.local) seen(done).then(ok => { now.textContent = ok ? 'التعديلات بقت ظاهرة على الموقع.' : 'اتسجّل على جيت هاب، ولسه مظهرش على الموقع. بصّ عليه بعد كام دقيقة.' })
      } catch (e) { track.hidden = true; acts.hidden = false; go.disabled = false; now.textContent = e.kind || e.message ? e.message : 'حصلت مشكلة. تعديلاتك محفوظة، جرّب تاني.' }
    }
    return [el('ul', { class: 'links scroll' }, changes.map(row)), heavy.length ? note(`معاهم ${count(heavy.length, 'ملف جديد واحد', 'ملفين جداد', 'ملفات جديدة', 'ملف جديد')}، ${kb(size)}.`) : null, S.local && note('دي نسخة تجريبية على جهازك. الموقع المنشور مش هيتغيّر.'), track, now, acts]
  })
}
async function publish(progress, tellStep) {
  tellStep('بشيّك على آخر نسخة…')
  let live = await readLive()
  if (live.from !== S.from) {
    const mine = await ask('الموقع اتعدّل من مكان تاني', 'فيه نسخة اتنشرت من جهاز تاني بعد ما فتحت اللوحة. لو نشرت دلوقتي، نسختك هتبقى هي الموجودة والتانية هتفضل في «النسخ السابقة».', 'انشر نسختي', { no: 'لأ، استنى' })
    if (!mine) return
    live = await readLive()
  }
  S.site.v = live.site.v
  tellStep('برسم الأغلفة وصور المشاركة…')
  await drawMissing(live.site, S.site)
  S.site.stamp = new Date().toISOString()
  tellStep('بجهّز الصفحات…')
  const files = new Map(), pages = everything(S.site)
  pages['content/site.json'] = JSON.stringify(S.site, null, 1)
  for (const [path, text] of Object.entries(pages)) if (await shaOf(text) !== live.files.get(path)) files.set(path, text)
  for (const path of live.files.keys()) if (/^(en|ar)\/.*index\.html$/.test(path) && !(path in pages)) files.set(path, null)
  for (const name of mediaOf(S.site)) if (!live.files.has('media/' + name)) { const blob = S.media.get(name); if (!blob) throw Error(`الملف ${name} مش موجود على الجهاز ده ولا على الموقع. ارفعه تاني.`); files.set('media/' + name, blob) }
  tellStep(`برفع ${count(files.size, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')}…`)
  const lines = changesOf(live.site, S.site).map(c => c.text), message = `Site: ${lines.length === 1 ? lines[0] : `${lines.length} changes`} (admin)\n\n${lines.join('\n')}`
  let base
  try { base = await S.repo.publish(live.base, files, message, progress) } catch (e) { if (e.kind === 'moved') throw Error('حد نشر في نفس اللحظة. دوس «انشر دلوقتي» تاني.'); throw e }
  const text = pages['content/site.json']
  Object.assign(S, { base, from: await shaOf(text), published: JSON.parse(text) })
  for (const name of mediaOf(S.site)) S.sent.add(name)
  await store.clear()
  tell('published')
  return S.site.stamp
}
// GitHub needs a minute to serve a new commit; look until the page shows it.
async function seen(stamp) {
  for (let i = 0; i < 24; i++) {
    await new Promise(r => setTimeout(r, 8000))
    try { if ((await (await fetch(`${HOME}content/site.json?at=${Date.now()}`, { cache: 'no-store' })).json()).stamp === stamp) return true } catch { /* try again */ }
  }
  return false
}

export async function openVersions(box) {
  box.replaceChildren(note('بجيب النسخ…'))
  try {
    const list = await S.repo.history('content/site.json')
    const load = async v => {
      if (!await ask('ترجع للنسخة دي؟', 'هتتفتح هنا كتعديل على اللي عندك. الموقع نفسه مش هيتغيّر غير لما تنشر.', 'افتحها')) return
      const old = JSON.parse(await S.repo.read('content/site.json', v.sha))
      change('version ' + v.sha, () => { S.site = { ...old, v: S.published.v } })
      tell('open', 'home')
      toast(`فتحت نسخة ${when(v.at)}. بصّ عليها وبعدين انشرها.`)
    }
    box.replaceChildren(el('ol', { class: 'versions' }, list.map((v, i) => el('li', {}, el('b', {}, when(v.at)), el('small', {}, i ? v.message.replace(/^Site: | \(admin\)$/g, '') : 'اللي على الموقع دلوقتي'), i ? button('افتحها', () => load(v), { class: 'btn small' }) : null))))
  } catch (e) { box.replaceChildren(note(e.message)) }
}
export const versionsPanel = () => {
  const box = el('div')
  openVersions(box)
  const save = () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(S.site, null, 1)], { type: 'application/json' })), download: `baz-site-${new Date().toISOString().slice(0, 10)}.json` }); a.click() }
  return [note('كل نشر بيتسجّل هنا، وتقدر ترجع لأي نسخة.'), box, part('نسخة على جهازك', el('div', { class: 'acts' }, button('نزّل كل الكلام والترتيب', save)), note('الملف فيه الكلام والترتيب. الصور والأفلام نفسها على جيت هاب.'))]
}
export { fileUrl }
